import fsp from 'fs/promises';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Asset } from '@/models/Asset';
import { resolveAssetAbsolutePath } from '@/lib/storage';
import { AudioExportFormat, extractAudioToFormat } from '@/lib/mediaProcessor';
import {
  acquireAudioJobSlot,
  assertWorkspaceAccess,
  createTempAudioPath,
  isValidAuthenticatedUserId,
  ownerIdFilter,
  releaseAudioJobSlot,
  saveProcessedAudioAsAsset,
} from '../_helpers';

export const dynamic = 'force-dynamic';

const ExtractSchema = z.object({
  sourceAssetId: z.string().min(1),
  name: z.string().trim().min(2).max(150),
  format: z.enum(['mp3', 'wav', 'aac', 'm4a', 'ogg']).default('mp3'),
  purpose: z.string().trim().min(1).max(80).default('Reusable Resource'),
  startSec: z.number().min(0).optional(),
  durationSec: z.number().positive().max(3600).optional(),
  bitrateKbps: z.number().min(64).max(320).optional().default(192),
  sampleRate: z.number().optional().default(44100),
  workspaceId: z.string().optional(),
  projectId: z.string().optional(),
  outputId: z.string().optional(),
});

export async function POST(req: Request) {
  let tempOut: string | null = null;
  let slotAcquired = false;

  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = ExtractSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid extraction request' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(data.sourceAssetId)) {
      return NextResponse.json({ error: 'Invalid sourceAssetId' }, { status: 400 });
    }

    const wsCheck = await assertWorkspaceAccess(user.userId, data.workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    const sourceAsset = await Asset.findOne({
      _id: data.sourceAssetId,
      ownerId: ownerIdFilter(user.userId),
      deletedAt: null,
    }).lean();

    if (!sourceAsset || !sourceAsset.objectKey) {
      return NextResponse.json({ error: 'Authorized source video file not found' }, { status: 404 });
    }

    if (!acquireAudioJobSlot()) {
      return NextResponse.json(
        { error: 'Another heavy audio processing job is running. Please retry in a moment.' },
        { status: 429 }
      );
    }
    slotAcquired = true;

    const inputPath = resolveAssetAbsolutePath(sourceAsset.objectKey);
    tempOut = await createTempAudioPath(data.format);

    await extractAudioToFormat({
      inputPath,
      outputPath: tempOut,
      format: data.format as AudioExportFormat,
      startSec: data.startSec,
      durationSec: data.durationSec,
      bitrateKbps: data.bitrateKbps,
      sampleRate: data.sampleRate,
      signal: req.signal,
    });

    const created = await saveProcessedAudioAsAsset({
      userId: user.userId,
      tempFilePath: tempOut,
      name: data.name,
      format: data.format,
      purpose: data.purpose,
      description: `Extracted audio from "${sourceAsset.name}"`,
      workspaceId: data.workspaceId || sourceAsset.workspaceId,
      projectId: data.projectId,
      outputId: data.outputId,
      sourceAssetId: String(sourceAsset._id),
      sourceType: 'project_output',
      tags: ['extracted-audio', data.format],
      usageRightsStatus: sourceAsset.usageRights?.status || 'self_owned',
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: any) {
    console.error('Audio extract error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to extract audio from video' },
      { status: 500 }
    );
  } finally {
    if (slotAcquired) releaseAudioJobSlot();
    if (tempOut) await fsp.unlink(/*turbopackIgnore: true*/ tempOut).catch(() => {});
  }
}
