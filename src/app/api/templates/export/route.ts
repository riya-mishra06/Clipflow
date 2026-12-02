import crypto from 'crypto';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { ExportRecord } from '@/models/ExportRecord';
import { mediaStorage } from '@/lib/storage';
import {
  assertWorkspaceAccess,
  executeExportJob,
  isValidAuthenticatedUserId,
  ownerIdFilter,
} from '../_helpers';

export const dynamic = 'force-dynamic';

const ExportItemSchema = z.object({
  name: z.string().trim().min(2).max(150),
  purpose: z.string().trim().optional().default('Final Export'),
  sourceAssetId: z.string().min(1),
  projectId: z.string().optional(),
  outputId: z.string().optional(),
  outputTitle: z.string().optional(),
  templateId: z.string().optional(),
  templateVersion: z.number().optional(),
  presetId: z.string().optional(),
  targetPlatform: z.string().default('Instagram Reels'),
  format: z.enum(['mp4', 'webm', 'mov', 'mp3', 'wav', 'aac', 'm4a', 'ogg', 'srt', 'vtt', 'txt', 'json']).default('mp4'),
  exportConfig: z
    .object({
      resolution: z.string().optional(),
      aspectRatio: z.string().optional(),
      fps: z.number().min(12).max(60).optional(),
      crf: z.number().min(15).max(40).optional(),
      removeAudio: z.boolean().optional(),
      transparent: z.boolean().optional(),
      startSec: z.number().min(0).optional(),
      durationSec: z.number().positive().max(600).optional(),
    })
    .optional()
    .default({}),
});

const CreateExportSchema = z.object({
  workspaceId: z.string().optional(),
  items: z.array(ExportItemSchema).min(1).max(10),
});

const PatchExportSchema = z.object({
  action: z.enum(['retry', 'cancel', 'delete_record']),
  exportId: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreateExportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid export configuration' },
        { status: 400 }
      );
    }

    const { workspaceId, items } = parsed.data;
    const wsCheck = await assertWorkspaceAccess(user.userId, workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    // Check disk space before queueing exports
    try {
      const disk = await mediaStorage.getDiskStatus();
      if (disk.freeBytes < 256 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'Insufficient disk space available for export rendering.' },
          { status: 507 }
        );
      }
    } catch {
      // ignore if statfs unsupported
    }

    // Validate transparency compatibility upfront
    for (const item of items) {
      if (item.exportConfig?.transparent && item.format === 'mp4') {
        return NextResponse.json(
          { error: `Item "${item.name}": MP4 does not support transparency. Use WebM instead.` },
          { status: 400 }
        );
      }
    }

    const batchId = items.length > 1 ? `batch-${crypto.randomUUID().slice(0, 8)}` : undefined;
    const results = [];

    for (const item of items) {
      const record = await ExportRecord.create({
        ownerId: user.userId,
        workspaceId: workspaceId && workspaceId !== 'all' ? workspaceId : undefined,
        name: item.name,
        purpose: item.purpose,
        projectId: item.projectId,
        outputId: item.outputId,
        outputTitle: item.outputTitle,
        sourceAssetId: item.sourceAssetId,
        templateId: item.templateId,
        templateVersion: item.templateVersion,
        presetId: item.presetId,
        batchId,
        targetPlatform: item.targetPlatform,
        format: item.format,
        exportConfig: item.exportConfig || {},
        status: 'queued',
      });

      const finished = await executeExportJob(record, user.userId);
      results.push(finished);
    }

    return NextResponse.json({ data: results, batchId }, { status: 201 });
  } catch (err: any) {
    console.error('Export POST error:', err);
    return NextResponse.json({ error: 'Failed to execute export' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = PatchExportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid export action' }, { status: 400 });
    }

    const { action, exportId } = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(exportId)) {
      return NextResponse.json({ error: 'Export record not found' }, { status: 404 });
    }

    const record = await ExportRecord.findOne({
      _id: exportId,
      ownerId: ownerIdFilter(user.userId),
    });
    if (!record) {
      return NextResponse.json({ error: 'Export record not found' }, { status: 404 });
    }

    if (action === 'delete_record') {
      // Removes only the export history entry, preserving the underlying Asset
      await ExportRecord.deleteOne({ _id: record._id });
      return NextResponse.json({ success: true });
    }

    if (action === 'cancel') {
      if (['queued', 'preparing', 'processing'].includes(record.status)) {
        record.status = 'cancelled';
        record.completedAt = new Date();
        await record.save();
      }
      return NextResponse.json({ data: record });
    }

    if (action === 'retry') {
      record.status = 'queued';
      record.error = undefined;
      await record.save();
      const finished = await executeExportJob(record, user.userId);
      return NextResponse.json({ data: finished });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (err: any) {
    console.error('Export PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update export job' }, { status: 500 });
  }
}
