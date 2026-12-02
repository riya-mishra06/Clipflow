import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Asset } from '@/models/Asset';
import { Project } from '@/models/Project';
import { Workspace } from '@/models/Workspace';
import { Job } from '@/models/Job';
import { isGeminiConfigured } from '@/lib/ai/providers/geminiProvider';
import {
  assertWorkspaceAccess,
  isValidAuthenticatedUserId,
  ownerIdFilter,
} from './_helpers';

export const dynamic = 'force-dynamic';

const SaveMotionConfigSchema = z.object({
  name: z.string().trim().min(2).max(150),
  mode: z.enum(['draft', 'preset']),
  assetType: z.enum(['motion', 'template']).default('motion'),
  purpose: z.string().trim().min(1).max(80).default('Opening Hook'),
  description: z.string().trim().max(1000).optional().default(''),
  workspaceId: z.string().optional(),
  projectId: z.string().optional(),
  configJson: z.record(z.string(), z.unknown()),
  tags: z.array(z.string()).optional().default([]),
});

export async function GET(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId');
    const wsCheck = await assertWorkspaceAccess(user.userId, workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const scopeFilter: Record<string, any> = {
      ownerId: ownerFilter,
      deletedAt: null,
    };

    if (workspaceId && workspaceId !== 'all') {
      scopeFilter.$or = [
        { workspaceId },
        { sharedWorkspaceIds: workspaceId },
        { workspaceId: { $exists: false } },
        { workspaceId: null },
        { workspaceId: '' },
      ];
    }

    const isObjId = mongoose.Types.ObjectId.isValid(user.userId);

    const [creations, videoAssets, imageAssets, workspaces, projects, activeRenderingJobs] =
      await Promise.all([
        Asset.find({
          ...scopeFilter,
          $and: [
            {
              $or: [
                { folder: 'Motion Studio' },
                { assetType: { $in: ['motion', 'template'] } },
                { tags: 'toolkit' },
              ],
            },
          ],
        })
          .sort({ updatedAt: -1 })
          .limit(100)
          .lean(),
        Asset.find({
          ...scopeFilter,
          $and: [{ $or: [{ assetType: 'video' }, { category: 'video' }] }],
          objectKey: { $exists: true, $ne: null },
        })
          .select('_id name durationMs mimeType sizeBytes objectKey technicalMetadata workspaceId')
          .sort({ updatedAt: -1 })
          .limit(60)
          .lean(),
        Asset.find({
          ...scopeFilter,
          $and: [{ $or: [{ assetType: 'image' }, { assetType: 'brand' }, { category: 'image' }] }],
          objectKey: { $exists: true, $ne: null },
        })
          .select('_id name mimeType sizeBytes objectKey technicalMetadata workspaceId')
          .sort({ updatedAt: -1 })
          .limit(60)
          .lean(),
        Workspace.find({ ownerId: ownerFilter, status: 'active' })
          .select('_id name type accentColor')
          .sort({ updatedAt: -1 })
          .lean(),
        Project.find({
          ownerId: ownerFilter,
          status: { $ne: 'archived' },
          ...(workspaceId && workspaceId !== 'all'
            ? {
                $or: [
                  { workspaceId },
                  { workspaceId: { $exists: false } },
                  { workspaceId: null },
                  { workspaceId: '' },
                ],
              }
            : {}),
        })
          .select('_id title outputs workspaceId')
          .sort({ updatedAt: -1 })
          .limit(60)
          .lean(),
        isObjId
          ? Job.countDocuments({
              userId: new mongoose.Types.ObjectId(user.userId),
              type: { $in: ['VIDEO_TRIM', 'VIDEO_SPLIT', 'VIDEO_CONCAT', 'SMART_CROP', 'THUMBNAIL_GENERATION', 'CLIP_PIPELINE'] },
              status: { $in: ['QUEUED', 'PROCESSING'] },
            })
          : Promise.resolve(0),
      ]);

    const savedPresets = creations.filter((c) => c.technicalMetadata?.renderStatus === 'preset' || c.assetType === 'template').length;
    const mediaTransformations = creations.filter((c) => Boolean(c.objectKey)).length;

    return NextResponse.json({
      data: {
        creations,
        videoAssets,
        imageAssets,
        workspaces,
        projects,
      },
      stats: {
        totalMotionAssets: creations.length,
        savedPresets,
        mediaTransformations,
        activeRenderingJobs,
      },
      capabilities: {
        ffmpegAvailable: true,
        geminiConfigured: isGeminiConfigured(),
      },
    });
  } catch (err: any) {
    console.error('Toolkit GET error:', err);
    return NextResponse.json({ error: 'Failed to load Motion & Toolkit' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = SaveMotionConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid motion configuration' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const wsCheck = await assertWorkspaceAccess(user.userId, data.workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    const attachedProjectIds =
      data.projectId && mongoose.Types.ObjectId.isValid(data.projectId)
        ? [new mongoose.Types.ObjectId(data.projectId)]
        : [];

    const serialized = JSON.stringify(data.configJson);
    const created = await Asset.create({
      ownerId: user.userId,
      workspaceId: data.workspaceId && data.workspaceId !== 'all' ? data.workspaceId : undefined,
      name: data.name,
      kind: 'text',
      category: 'other',
      assetType: data.mode === 'preset' ? 'template' : data.assetType,
      purpose: data.purpose,
      sourceType: 'manual_upload',
      description: data.description || `Editable ${data.mode} configuration`,
      folder: 'Motion Studio',
      mimeType: 'application/json',
      sizeBytes: Buffer.byteLength(serialized, 'utf8'),
      textContent: serialized,
      configJson: data.configJson,
      tags: [...data.tags, 'toolkit', data.mode],
      attachedProjectIds,
      technicalMetadata: {
        fileFormat: 'JSON',
        renderStatus: data.mode,
      },
      usageRights: { status: 'self_owned' },
      status: 'ready',
      deletedAt: null,
      expireAt: null,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: any) {
    console.error('Save motion config error:', err);
    return NextResponse.json({ error: 'Failed to save configuration' }, { status: 500 });
  }
}
