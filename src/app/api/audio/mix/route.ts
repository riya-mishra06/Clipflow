import fsp from 'fs/promises';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Asset } from '@/models/Asset';
import { resolveAssetAbsolutePath } from '@/lib/storage';
import { AudioExportFormat, mixAudioTracks } from '@/lib/mediaProcessor';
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

const MixSchema = z.object({
  name: z.string().trim().min(2).max(150),
  format: z.enum(['mp3', 'wav', 'aac', 'm4a', 'ogg']).default('mp3'),
  purpose: z.string().trim().min(1).max(80).default('Main Narration'),
  duckBackground: z.boolean().optional().default(true),
  normalize: z.boolean().optional().default(true),
  bitrateKbps: z.number().min(64).max(320).optional().default(192),
  workspaceId: z.string().optional(),
  projectId: z.string().optional(),
  outputId: z.string().optional(),
  tracks: z
    .array(
      z.object({
        assetId: z.string().min(1),
        volume: z.number().min(0).max(3).default(1),
        delayMs: z.number().min(0).max(3600000).optional().default(0),
        isVoiceover: z.boolean().optional().default(false),
      })
    )
    .min(1)
    .max(8),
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
    const parsed = MixSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid mix request' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const wsCheck = await assertWorkspaceAccess(user.userId, data.workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const resolvedTracks: Array<{
      inputPath: string;
      volume: number;
      delayMs: number;
      isVoiceover: boolean;
    }> = [];

    for (const tr of data.tracks) {
      if (!mongoose.Types.ObjectId.isValid(tr.assetId)) {
        return NextResponse.json({ error: 'Invalid track assetId' }, { status: 400 });
      }
      const asset = await Asset.findOne({
        _id: tr.assetId,
        ownerId: ownerFilter,
        deletedAt: null,
      }).lean();
      if (!asset || !asset.objectKey) {
        return NextResponse.json({ error: `Track asset ${tr.assetId} not found or has no local media` }, { status: 404 });
      }
      resolvedTracks.push({
        inputPath: resolveAssetAbsolutePath(asset.objectKey),
        volume: tr.volume,
        delayMs: tr.delayMs,
        isVoiceover: tr.isVoiceover,
      });
    }

    if (!acquireAudioJobSlot()) {
      return NextResponse.json(
        { error: 'Another audio processing job is running. Please retry shortly.' },
        { status: 429 }
      );
    }
    slotAcquired = true;

    tempOut = await createTempAudioPath(data.format);
    await mixAudioTracks({
      tracks: resolvedTracks,
      outputPath: tempOut,
      format: data.format as AudioExportFormat,
      duckBackground: data.duckBackground,
      normalize: data.normalize,
      bitrateKbps: data.bitrateKbps,
      signal: req.signal,
    });

    const created = await saveProcessedAudioAsAsset({
      userId: user.userId,
      tempFilePath: tempOut,
      name: data.name,
      format: data.format,
      purpose: data.purpose,
      description: `Mixed from ${data.tracks.length} track(s) in Audio Studio`,
      workspaceId: data.workspaceId,
      projectId: data.projectId,
      outputId: data.outputId,
      sourceType: 'project_output',
      tags: ['audio-mix', data.format],
      usageRightsStatus: 'self_owned',
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: any) {
    console.error('Audio mix error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to render audio mix' },
      { status: 500 }
    );
  } finally {
    if (slotAcquired) releaseAudioJobSlot();
    if (tempOut) await fsp.unlink(/*turbopackIgnore: true*/ tempOut).catch(() => {});
  }
}
