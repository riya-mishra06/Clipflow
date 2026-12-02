import fsp from 'fs/promises';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Asset } from '@/models/Asset';
import { resolveAssetAbsolutePath } from '@/lib/storage';
import {
  applyVideoEffects,
  concatVideos,
  generateThumbnail,
  renderVideoTransition,
  reverseVideo,
  transformVideoAdvanced,
  videoToGif,
} from '@/lib/mediaProcessor';
import {
  acquireRenderSlot,
  assertWorkspaceAccess,
  createTempMediaPath,
  isValidAuthenticatedUserId,
  ownerIdFilter,
  releaseRenderSlot,
  saveRenderedMediaAsAsset,
} from '../_helpers';

export const dynamic = 'force-dynamic';

const VideoOpSchema = z.object({
  operation: z.enum(['transform', 'effects', 'transition', 'gif', 'reverse', 'merge', 'frame']),
  sourceAssetId: z.string().min(1),
  secondAssetId: z.string().optional(),
  name: z.string().trim().min(2).max(150),
  purpose: z.string().trim().min(1).max(80).default('Social Media Content'),
  format: z.enum(['mp4', 'webm', 'mov', 'gif', 'jpg']).default('mp4'),
  workspaceId: z.string().optional(),
  projectId: z.string().optional(),
  outputId: z.string().optional(),
  // Transform params
  startSec: z.number().min(0).optional(),
  durationSec: z.number().positive().max(600).optional(),
  crop: z
    .object({
      width: z.number().positive(),
      height: z.number().positive(),
      x: z.number().min(0),
      y: z.number().min(0),
    })
    .nullable()
    .optional(),
  resize: z
    .object({
      width: z.number().positive(),
      height: z.number().positive(),
    })
    .nullable()
    .optional(),
  speed: z.number().min(0.25).max(4).optional(),
  rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
  flipH: z.boolean().optional(),
  flipV: z.boolean().optional(),
  removeAudio: z.boolean().optional(),
  fps: z.number().min(5).max(60).optional(),
  crf: z.number().min(15).max(40).optional(),
  // Effects params
  brightness: z.number().min(-0.5).max(0.5).optional(),
  contrast: z.number().min(0.5).max(2).optional(),
  saturation: z.number().min(0).max(3).optional(),
  gamma: z.number().min(0.5).max(2.5).optional(),
  hue: z.number().min(-180).max(180).optional(),
  blur: z.number().min(0).max(10).optional(),
  sharpen: z.boolean().optional(),
  vignette: z.boolean().optional(),
  grayscale: z.boolean().optional(),
  sepia: z.boolean().optional(),
  filmGrain: z.boolean().optional(),
  pixelate: z.boolean().optional(),
  mirror: z.boolean().optional(),
  // Transition params
  transitionType: z
    .enum([
      'fade',
      'wipeleft',
      'wiperight',
      'wipeup',
      'wipedown',
      'slideleft',
      'slideright',
      'circleopen',
      'radial',
      'dissolve',
    ])
    .optional()
    .default('fade'),
  transitionDurationSec: z.number().min(0.25).max(3).optional().default(0.8),
  // GIF / Frame params
  gifWidth: z.number().min(120).max(720).optional().default(480),
  frameTimestampSec: z.number().min(0).optional().default(1),
});

export async function POST(req: Request) {
  let tempOut: string | null = null;
  let tempList: string | null = null;
  let slotAcquired = false;

  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = VideoOpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid video operation' },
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

    const ownerFilter = ownerIdFilter(user.userId);
    const sourceAsset = await Asset.findOne({
      _id: data.sourceAssetId,
      ownerId: ownerFilter,
      deletedAt: null,
    }).lean();

    if (!sourceAsset || !sourceAsset.objectKey) {
      return NextResponse.json({ error: 'Authorized source video not found' }, { status: 404 });
    }

    let secondAsset: any = null;
    if (data.operation === 'transition' || data.operation === 'merge') {
      if (!data.secondAssetId || !mongoose.Types.ObjectId.isValid(data.secondAssetId)) {
        return NextResponse.json({ error: 'Second video asset is required' }, { status: 400 });
      }
      secondAsset = await Asset.findOne({
        _id: data.secondAssetId,
        ownerId: ownerFilter,
        deletedAt: null,
      }).lean();
      if (!secondAsset || !secondAsset.objectKey) {
        return NextResponse.json({ error: 'Second video asset not found' }, { status: 404 });
      }
    }

    if (!acquireRenderSlot()) {
      return NextResponse.json(
        { error: 'Another heavy rendering job is running. Please retry shortly.' },
        { status: 429 }
      );
    }
    slotAcquired = true;

    const inputPath = resolveAssetAbsolutePath(sourceAsset.objectKey);
    const outFormat =
      data.operation === 'gif'
        ? 'gif'
        : data.operation === 'frame'
        ? 'jpg'
        : data.format === 'gif' || data.format === 'jpg'
        ? 'mp4'
        : data.format;

    tempOut = await createTempMediaPath(outFormat);

    if (data.operation === 'transform') {
      await transformVideoAdvanced({
        inputPath,
        outputPath: tempOut,
        format: outFormat as 'mp4' | 'webm' | 'mov',
        startSec: data.startSec,
        durationSec: data.durationSec,
        crop: data.crop,
        resize: data.resize,
        speed: data.speed,
        rotation: data.rotation,
        flipH: data.flipH,
        flipV: data.flipV,
        removeAudio: data.removeAudio,
        fps: data.fps,
        crf: data.crf,
        signal: req.signal,
      });
    } else if (data.operation === 'effects') {
      await applyVideoEffects({
        inputPath,
        outputPath: tempOut,
        format: outFormat as 'mp4' | 'webm' | 'mov',
        brightness: data.brightness,
        contrast: data.contrast,
        saturation: data.saturation,
        gamma: data.gamma,
        hue: data.hue,
        blur: data.blur,
        sharpen: data.sharpen,
        vignette: data.vignette,
        grayscale: data.grayscale,
        sepia: data.sepia,
        filmGrain: data.filmGrain,
        pixelate: data.pixelate,
        mirror: data.mirror,
        signal: req.signal,
      });
    } else if (data.operation === 'transition') {
      await renderVideoTransition({
        clipAPath: inputPath,
        clipBPath: resolveAssetAbsolutePath(secondAsset.objectKey),
        outputPath: tempOut,
        transition: data.transitionType,
        durationSec: data.transitionDurationSec,
        signal: req.signal,
      });
    } else if (data.operation === 'merge') {
      tempList = await createTempMediaPath('txt');
      await concatVideos(
        [inputPath, resolveAssetAbsolutePath(secondAsset.objectKey)],
        tempOut,
        tempList,
        req.signal
      );
    } else if (data.operation === 'gif') {
      await videoToGif({
        inputPath,
        outputPath: tempOut,
        startSec: data.startSec,
        durationSec: data.durationSec,
        width: data.gifWidth,
        fps: data.fps || 12,
        signal: req.signal,
      });
    } else if (data.operation === 'reverse') {
      await reverseVideo({
        inputPath,
        outputPath: tempOut,
        format: outFormat as 'mp4' | 'webm' | 'mov',
        signal: req.signal,
      });
    } else if (data.operation === 'frame') {
      await generateThumbnail(inputPath, tempOut, data.frameTimestampSec, req.signal);
    }

    const assetType =
      outFormat === 'gif' ? 'motion' : outFormat === 'jpg' ? 'image' : 'video';

    const created = await saveRenderedMediaAsAsset({
      userId: user.userId,
      tempFilePath: tempOut,
      name: data.name,
      format: outFormat,
      assetType,
      purpose: data.purpose,
      description: `Toolkit ${data.operation} output from "${sourceAsset.name}"`,
      workspaceId: data.workspaceId || sourceAsset.workspaceId,
      projectId: data.projectId,
      outputId: data.outputId,
      sourceAssetId: String(sourceAsset._id),
      hasAlpha: false,
      tags: [data.operation, outFormat],
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: any) {
    console.error('Toolkit video processing error:', err);
    return NextResponse.json(
      { error: err?.message || 'Video processing failed' },
      { status: 500 }
    );
  } finally {
    if (slotAcquired) releaseRenderSlot();
    if (tempOut) await fsp.unlink(/*turbopackIgnore: true*/ tempOut).catch(() => {});
    if (tempList) await fsp.unlink(/*turbopackIgnore: true*/ tempList).catch(() => {});
  }
}
