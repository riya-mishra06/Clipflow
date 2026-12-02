import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Template } from '@/models/Template';
import { ExportRecord } from '@/models/ExportRecord';
import { Asset } from '@/models/Asset';
import { Project } from '@/models/Project';
import { Workspace } from '@/models/Workspace';
import {
  assertWorkspaceAccess,
  isValidAuthenticatedUserId,
  ownerIdFilter,
} from './_helpers';

export const dynamic = 'force-dynamic';

const CreateTemplateSchema = z.object({
  mode: z.enum(['template', 'preset']).default('template'),
  name: z.string().trim().min(2).max(150),
  category: z.string().trim().default('Video Templates'),
  contentType: z.string().trim().default('Short-Form Video'),
  purpose: z.string().trim().default('Reusable Content Structure'),
  description: z.string().trim().max(2000).optional().default(''),
  tags: z.array(z.string()).optional().default([]),
  workspaceId: z.string().optional(),
  targetPlatform: z.string().trim().default('Instagram Reels'),
  defaultDurationSec: z.number().min(1).max(3600).default(30),
  aspectRatio: z.string().trim().default('9:16'),
  isDraft: z.boolean().optional().default(false),
  sourceProjectId: z.string().optional(),
  sourceOutputId: z.string().optional(),
  scenes: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        role: z.string().default('Main Content'),
        durationSec: z.number().min(0.5).default(5),
        promptOrScript: z.string().optional().default(''),
        notes: z.string().optional().default(''),
      })
    )
    .optional()
    .default([]),
  placeholders: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        expectedAssetType: z.string().default('video'),
        required: z.boolean().default(true),
        defaultAssetId: z.string().optional(),
        instructions: z.string().optional().default(''),
      })
    )
    .optional()
    .default([]),
  visualConfig: z.record(z.string(), z.unknown()).optional().default({}),
  audioConfig: z.record(z.string(), z.unknown()).optional().default({}),
  exportConfig: z.record(z.string(), z.unknown()).optional().default({}),
  presetConfig: z.record(z.string(), z.unknown()).optional(),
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
    const wsScope =
      workspaceId && workspaceId !== 'all'
        ? {
            $or: [
              { workspaceId },
              { sharedWorkspaceIds: workspaceId },
              { workspaceId: { $exists: false } },
              { workspaceId: null },
              { workspaceId: '' },
            ],
          }
        : {};

    const [templates, presets, exportsList, assets, workspaces, projects] = await Promise.all([
      Template.find({ ownerId: ownerFilter, ...wsScope }).sort({ updatedAt: -1 }).limit(100).lean(),
      Asset.find({
        ownerId: ownerFilter,
        deletedAt: null,
        ...wsScope,
        $or: [{ assetType: 'template' }, { 'technicalMetadata.renderStatus': 'preset' }],
      })
        .sort({ updatedAt: -1 })
        .limit(80)
        .lean(),
      ExportRecord.find({
        ownerId: ownerFilter,
        ...(workspaceId && workspaceId !== 'all' ? { workspaceId } : {}),
      })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      Asset.find({
        ownerId: ownerFilter,
        deletedAt: null,
        ...wsScope,
      })
        .select('_id name kind assetType category purpose mimeType sizeBytes durationMs objectKey technicalMetadata workspaceId')
        .sort({ updatedAt: -1 })
        .limit(120)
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
        .select('_id title projectType platform aspectRatio script outputs linkedAssetIds workspaceId')
        .sort({ updatedAt: -1 })
        .limit(80)
        .lean(),
    ]);

    const activeExports = exportsList.filter((e) =>
      ['queued', 'preparing', 'processing', 'validating'].includes(e.status)
    ).length;
    const completedExports = exportsList.filter((e) => e.status === 'completed').length;
    const failedExports = exportsList.filter((e) => e.status === 'failed').length;

    return NextResponse.json({
      data: {
        templates,
        presets,
        exports: exportsList,
        assets,
        workspaces,
        projects,
      },
      stats: {
        totalTemplates: templates.length,
        savedPresets: presets.length,
        activeExports,
        completedExports,
        failedExports,
      },
    });
  } catch (err: any) {
    console.error('Templates GET error:', err);
    return NextResponse.json({ error: 'Failed to load Templates & Exports' }, { status: 500 });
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
    const parsed = CreateTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid template data' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const wsCheck = await assertWorkspaceAccess(user.userId, data.workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    if (data.mode === 'preset') {
      const cfg = data.presetConfig || {
        category: data.category,
        exportConfig: data.exportConfig,
        visualConfig: data.visualConfig,
        audioConfig: data.audioConfig,
      };
      const serialized = JSON.stringify(cfg);
      const presetAsset = await Asset.create({
        ownerId: user.userId,
        workspaceId: data.workspaceId && data.workspaceId !== 'all' ? data.workspaceId : undefined,
        name: data.name,
        kind: 'text',
        category: 'other',
        assetType: 'template',
        purpose: data.purpose || data.category,
        sourceType: 'manual_upload',
        description: data.description || `${data.category} preset`,
        folder: 'Presets',
        mimeType: 'application/json',
        sizeBytes: Buffer.byteLength(serialized, 'utf8'),
        textContent: serialized,
        configJson: cfg,
        tags: [...data.tags, 'preset', data.category],
        technicalMetadata: {
          fileFormat: 'JSON',
          renderStatus: 'preset',
        },
        usageRights: { status: 'self_owned' },
        status: 'ready',
        deletedAt: null,
        expireAt: null,
      });
      return NextResponse.json({ data: presetAsset }, { status: 201 });
    }

    // If creating from an existing project, enrich scenes if none provided
    let scenes = data.scenes;
    if (
      scenes.length === 0 &&
      data.sourceProjectId &&
      mongoose.Types.ObjectId.isValid(data.sourceProjectId)
    ) {
      const proj = await Project.findOne({
        _id: data.sourceProjectId,
        ownerId: ownerIdFilter(user.userId),
      }).lean();
      if (proj) {
        scenes = [
          {
            id: 'scene-1',
            title: 'Opening Hook',
            role: 'Opening Hook',
            durationSec: 4,
            promptOrScript: proj.researchNotes || proj.additionalInstructions || '',
            notes: `Imported from ${proj.title}`,
          },
          {
            id: 'scene-2',
            title: 'Main Content',
            role: 'Main Content',
            durationSec: 20,
            promptOrScript: '',
            notes: '',
          },
          {
            id: 'scene-3',
            title: 'Call to Action',
            role: 'Call to Action',
            durationSec: 6,
            promptOrScript: '',
            notes: '',
          },
        ];
      }
    }

    const template = await Template.create({
      ownerId: user.userId,
      workspaceId: data.workspaceId && data.workspaceId !== 'all' ? data.workspaceId : undefined,
      name: data.name,
      category: data.category,
      contentType: data.contentType,
      purpose: data.purpose,
      description: data.description,
      tags: data.tags,
      targetPlatform: data.targetPlatform,
      defaultDurationSec: data.defaultDurationSec,
      aspectRatio: data.aspectRatio,
      scenes,
      placeholders: data.placeholders,
      visualConfig: data.visualConfig,
      audioConfig: data.audioConfig,
      exportConfig: data.exportConfig,
      sourceProjectId: data.sourceProjectId,
      sourceOutputId: data.sourceOutputId,
      isDraft: data.isDraft,
      version: 1,
      configVersion: '1.0',
      usageCount: 0,
      isSystemTemplate: false,
    });

    return NextResponse.json({ data: template }, { status: 201 });
  } catch (err: any) {
    console.error('Create template error:', err);
    return NextResponse.json({ error: 'Failed to create template' }, { status: 500 });
  }
}
