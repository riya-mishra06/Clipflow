import fsp from 'fs/promises';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Asset } from '@/models/Asset';
import { resolveAssetAbsolutePath } from '@/lib/storage';
import { AudioExportFormat, processAudioTransform } from '@/lib/mediaProcessor';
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

const TransformSchema = z.object({
  sourceAssetId: z.string().min(1),
  name: z.string().trim().min(2).max(150),
  format: z.enum(['mp3', 'wav', 'aac', 'm4a', 'ogg']).default('mp3'),
  purpose: z.string().trim().min(1).max(80).default('Reusable Resource'),
  startSec: z.number().min(0).optional(),
  durationSec: z.number().positive().max(3600).optional(),
  volume: z.number().min(0).max(3).optional().default(1),
  fadeInSec: z.number().min(0).max(15).optional().default(0),
  fadeOutSec: z.number().min(0).max(15).optional().default(0),
  speed: z.number().min(0.5).max(2).optional().default(1),
  noiseReduction: z.boolean().optional().default(false),
  normalize: z.boolean().optional().default(false),
  silenceRemoval: z.boolean().optional().default(false),
  compression: z.boolean().optional().default(false),
  echoReduction: z.boolean().optional().default(false),
  eqPreset: z.enum(['none', 'voice_clarity', 'warm', 'bright']).optional().default('none'),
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
    const parsed = TransformSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid transform request' },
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
      return NextResponse.json({ error: 'Authorized source audio file not found' }, { status: 404 });
    }

    if (!acquireAudioJobSlot()) {
      return NextResponse.json(
        { error: 'Another audio processing job is running. Please retry shortly.' },
        { status: 429 }
      );
    }
    slotAcquired = true;

    const inputPath = resolveAssetAbsolutePath(sourceAsset.objectKey);
    tempOut = await createTempAudioPath(data.format);
    const totalDurationSec = sourceAsset.durationMs ? sourceAsset.durationMs / 1000 : undefined;

    await processAudioTransform({
      inputPath,
      outputPath: tempOut,
      format: data.format as AudioExportFormat,
      startSec: data.startSec,
      durationSec: data.durationSec,
      volume: data.volume,
      fadeInSec: data.fadeInSec,
      fadeOutSec: data.fadeOutSec,
      totalDurationSec,
      speed: data.speed,
      noiseReduction: data.noiseReduction,
      normalize: data.normalize,
      silenceRemoval: data.silenceRemoval,
      compression: data.compression,
      echoReduction: data.echoReduction,
      eqPreset: data.eqPreset,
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
      description: `Processed from "${sourceAsset.name}" (original preserved)`,
      workspaceId: data.workspaceId || sourceAsset.workspaceId,
      projectId: data.projectId,
      outputId: data.outputId,
      sourceAssetId: String(sourceAsset._id),
      sourceType: 'manual_upload',
      tags: ['edited-audio', data.format],
      usageRightsStatus: sourceAsset.usageRights?.status || 'self_owned',
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: any) {
    console.error('Audio transform error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to process audio' },
      { status: 500 }
    );
  } finally {
    if (slotAcquired) releaseAudioJobSlot();
    if (tempOut) await fsp.unlink(/*turbopackIgnore: true*/ tempOut).catch(() => {});
  }
}
