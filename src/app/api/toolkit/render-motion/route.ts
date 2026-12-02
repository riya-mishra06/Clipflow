import fsp from 'fs/promises';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Asset } from '@/models/Asset';
import { resolveAssetAbsolutePath } from '@/lib/storage';
import { renderMotionTextOverlay } from '@/lib/mediaProcessor';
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

const RenderMotionSchema = z.object({
  name: z.string().trim().min(2).max(150),
  purpose: z.string().trim().min(1).max(80).default('Opening Hook'),
  text: z.string().trim().min(1).max(120),
  width: z.number().min(240).max(1920).default(1080),
  height: z.number().min(240).max(1920).default(1920),
  durationSec: z.number().min(1).max(30).default(3),
  fps: z.number().min(12).max(60).default(30),
  bgColor: z.string().default('#0c0e13'),
  textColor: z.string().default('#ffffff'),
  fontSize: z.number().min(18).max(140).default(64),
  animation: z.enum(['none', 'fade', 'slide_up', 'pop']).default('fade'),
  format: z.enum(['mp4', 'webm', 'gif']).default('mp4'),
  transparent: z.boolean().default(false),
  sourceVideoId: z.string().optional(),
  workspaceId: z.string().optional(),
  projectId: z.string().optional(),
  outputId: z.string().optional(),
  configJson: z.record(z.string(), z.unknown()).optional(),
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
    const parsed = RenderMotionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid motion render parameters' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.transparent && data.format === 'mp4') {
      return NextResponse.json(
        { error: 'Standard H.264 MP4 does not support alpha transparency. Select WebM (alpha) instead.' },
        { status: 400 }
      );
    }

    const wsCheck = await assertWorkspaceAccess(user.userId, data.workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    let sourceVideoPath: string | undefined;
    if (data.sourceVideoId && mongoose.Types.ObjectId.isValid(data.sourceVideoId)) {
      const src = await Asset.findOne({
        _id: data.sourceVideoId,
        ownerId: ownerIdFilter(user.userId),
        deletedAt: null,
      }).lean();
      if (!src || !src.objectKey) {
        return NextResponse.json({ error: 'Source video not found' }, { status: 404 });
      }
      sourceVideoPath = resolveAssetAbsolutePath(src.objectKey);
    }

    if (!acquireRenderSlot()) {
      return NextResponse.json(
        { error: 'Another rendering job is active. Please retry shortly.' },
        { status: 429 }
      );
    }
    slotAcquired = true;

    tempOut = await createTempMediaPath(data.format);
    await renderMotionTextOverlay({
      outputPath: tempOut,
      text: data.text,
      width: data.width,
      height: data.height,
      durationSec: data.durationSec,
      fps: data.fps,
      bgColor: data.bgColor,
      textColor: data.textColor,
      fontSize: data.fontSize,
      animation: data.animation,
      format: data.format,
      transparent: data.transparent && data.format === 'webm',
      sourceVideoPath,
      signal: req.signal,
    });

    const created = await saveRenderedMediaAsAsset({
      userId: user.userId,
      tempFilePath: tempOut,
      name: data.name,
      format: data.format,
      assetType: 'motion',
      purpose: data.purpose,
      description: `Rendered ${data.animation} motion graphic (${data.width}x${data.height})`,
      workspaceId: data.workspaceId,
      projectId: data.projectId,
      outputId: data.outputId,
      sourceAssetId: data.sourceVideoId,
      hasAlpha: data.transparent && data.format === 'webm',
      configJson: data.configJson || {
        text: data.text,
        width: data.width,
        height: data.height,
        durationSec: data.durationSec,
        bgColor: data.bgColor,
        textColor: data.textColor,
        fontSize: data.fontSize,
        animation: data.animation,
      },
      tags: ['motion-render', data.animation, data.format],
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: any) {
    console.error('Render motion error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to render motion graphic' },
      { status: 500 }
    );
  } finally {
    if (slotAcquired) releaseRenderSlot();
    if (tempOut) await fsp.unlink(/*turbopackIgnore: true*/ tempOut).catch(() => {});
  }
}
