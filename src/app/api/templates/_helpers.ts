import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { Readable } from 'stream';
import { Workspace } from '@/models/Workspace';
import { Asset } from '@/models/Asset';
import { Project } from '@/models/Project';
import { IExportRecord } from '@/models/ExportRecord';
import {
  extractAudioToFormat,
  probeMedia,
  transformVideoAdvanced,
  VideoExportFormat,
  AudioExportFormat,
} from '@/lib/mediaProcessor';
import { getTempRoot, mediaStorage, resolveAssetAbsolutePath } from '@/lib/storage';

let activeExportJobs = 0;
const MAX_CONCURRENT_EXPORT_JOBS = 2;

export function acquireExportSlot(): boolean {
  if (activeExportJobs >= MAX_CONCURRENT_EXPORT_JOBS) return false;
  activeExportJobs += 1;
  return true;
}

export function releaseExportSlot(): void {
  activeExportJobs = Math.max(0, activeExportJobs - 1);
}

export function isValidAuthenticatedUserId(userId: string): boolean {
  if (!userId) return false;
  if (mongoose.Types.ObjectId.isValid(userId)) return true;
  if (process.env.NODE_ENV === 'development' && userId === 'dev-local-user') {
    return true;
  }
  return false;
}

export function ownerIdFilter(userId: string) {
  if (mongoose.Types.ObjectId.isValid(userId)) {
    return { $in: [userId, new mongoose.Types.ObjectId(userId)] };
  }
  return userId;
}

export async function assertWorkspaceAccess(
  userId: string,
  workspaceId?: string | null
): Promise<{ valid: boolean; workspaceName?: string }> {
  if (!workspaceId || workspaceId === 'all') {
    return { valid: true };
  }
  if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
    return { valid: false };
  }
  const ws = await Workspace.findOne({
    _id: workspaceId,
    ownerId: ownerIdFilter(userId),
  })
    .select('_id name')
    .lean();
  if (!ws) return { valid: false };
  return { valid: true, workspaceName: ws.name };
}

export function parseResolution(res?: string): { width: number; height: number } | null {
  if (!res) return null;
  const m = res.match(/^(\d{3,4})x(\d{3,4})$/i);
  if (!m) return null;
  return {
    width: Math.min(3840, Math.max(240, Number(m[1]))),
    height: Math.min(3840, Math.max(240, Number(m[2]))),
  };
}

export async function executeExportJob(record: IExportRecord, userId: string): Promise<IExportRecord> {
  let tempOut: string | null = null;
  let slotAcquired = false;

  try {
    if (!acquireExportSlot()) {
      record.status = 'failed';
      record.error = 'Export concurrency limit reached. Click Retry shortly.';
      await record.save();
      return record;
    }
    slotAcquired = true;

    record.status = 'preparing';
    record.startedAt = new Date();
    record.error = undefined;
    await record.save();

    const ownerFilter = ownerIdFilter(userId);
    const fmt = (record.format || 'mp4').toLowerCase();

    if (!record.sourceAssetId || !mongoose.Types.ObjectId.isValid(record.sourceAssetId)) {
      throw new Error('A valid source asset is required for export.');
    }

    const sourceAsset = await Asset.findOne({
      _id: record.sourceAssetId,
      ownerId: ownerFilter,
      deletedAt: null,
    }).lean();

    if (!sourceAsset) {
      throw new Error('Authorized source asset not found.');
    }

    // Handle text / subtitle / JSON exports without FFmpeg
    if (['txt', 'srt', 'vtt', 'json'].includes(fmt)) {
      record.status = 'processing';
      await record.save();

      const textBody =
        fmt === 'json'
          ? JSON.stringify(sourceAsset.configJson || { name: sourceAsset.name, text: sourceAsset.textContent }, null, 2)
          : sourceAsset.textContent || sourceAsset.description || sourceAsset.name;

      const mime =
        fmt === 'srt'
          ? 'application/x-subrip'
          : fmt === 'vtt'
          ? 'text/vtt'
          : fmt === 'json'
          ? 'application/json'
          : 'text/plain';

      const created = await Asset.create({
        ownerId: userId,
        workspaceId: record.workspaceId || sourceAsset.workspaceId,
        name: record.name,
        kind: 'text',
        category: fmt === 'srt' || fmt === 'vtt' ? 'transcript' : 'document',
        assetType: fmt === 'srt' || fmt === 'vtt' ? 'subtitle' : 'text',
        purpose: record.purpose || 'Final Output',
        sourceType: 'project_output',
        description: `Exported ${fmt.toUpperCase()} for ${record.targetPlatform}`,
        folder: 'Exports',
        mimeType: mime,
        sizeBytes: Buffer.byteLength(textBody, 'utf8'),
        textContent: textBody,
        tags: ['export', fmt, record.targetPlatform],
        attachedProjectIds:
          record.projectId && mongoose.Types.ObjectId.isValid(record.projectId)
            ? [new mongoose.Types.ObjectId(record.projectId)]
            : [],
        technicalMetadata: {
          fileFormat: fmt.toUpperCase(),
          sourceAssetId: String(sourceAsset._id),
          renderStatus: 'rendered',
        },
        usageRights: sourceAsset.usageRights || { status: 'self_owned' },
        status: 'ready',
        deletedAt: null,
        expireAt: null,
      });

      record.status = 'completed';
      record.completedAt = new Date();
      record.generatedAssetId = String(created._id);
      record.technicalMetadata = {
        sizeBytes: created.sizeBytes,
      };
      await record.save();
      return record;
    }

    if (!sourceAsset.objectKey) {
      throw new Error('Source asset has no stored local media file to render.');
    }

    const inputPath = resolveAssetAbsolutePath(sourceAsset.objectKey);
    const tempRoot = getTempRoot();
    await fsp.mkdir(/*turbopackIgnore: true*/ tempRoot, { recursive: true });
    tempOut = path.join(/*turbopackIgnore: true*/ tempRoot, `export-${crypto.randomUUID()}.${fmt}`);

    record.status = 'processing';
    await record.save();

    if (['mp4', 'webm', 'mov'].includes(fmt)) {
      const resize = parseResolution(record.exportConfig?.resolution);
      await transformVideoAdvanced({
        inputPath,
        outputPath: tempOut,
        format: fmt as VideoExportFormat,
        resize,
        fps: record.exportConfig?.fps,
        crf: record.exportConfig?.crf ?? 23,
        removeAudio: Boolean(record.exportConfig?.removeAudio),
        startSec: record.exportConfig?.startSec,
        durationSec: record.exportConfig?.durationSec,
      });
    } else if (['mp3', 'wav', 'aac', 'm4a', 'ogg'].includes(fmt)) {
      await extractAudioToFormat({
        inputPath,
        outputPath: tempOut,
        format: fmt as AudioExportFormat,
        startSec: record.exportConfig?.startSec,
        durationSec: record.exportConfig?.durationSec,
      });
    } else {
      throw new Error(`Unsupported export format: ${fmt}`);
    }

    // Post-export FFprobe verification
    record.status = 'validating';
    await record.save();

    const st = await fsp.stat(/*turbopackIgnore: true*/ tempOut);
    if (st.size <= 0) {
      throw new Error('Rendered output file is empty.');
    }
    const probe = await probeMedia(tempOut);

    const mime =
      fmt === 'mp4'
        ? 'video/mp4'
        : fmt === 'webm'
        ? 'video/webm'
        : fmt === 'mov'
        ? 'video/quicktime'
        : fmt === 'wav'
        ? 'audio/wav'
        : fmt === 'aac'
        ? 'audio/aac'
        : fmt === 'm4a'
        ? 'audio/mp4'
        : fmt === 'ogg'
        ? 'audio/ogg'
        : 'audio/mpeg';

    const nodeStream = fs.createReadStream(/*turbopackIgnore: true*/ tempOut);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
    const safeFilename = `${record.name.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 48) || 'export'}.${fmt}`;

    const saved = await mediaStorage.saveFromStream(userId, safeFilename, mime, webStream, st.size);

    const isAudio = ['mp3', 'wav', 'aac', 'm4a', 'ogg'].includes(fmt);
    const attachedProjectIds =
      record.projectId && mongoose.Types.ObjectId.isValid(record.projectId)
        ? [new mongoose.Types.ObjectId(record.projectId)]
        : [];
    const confirmedOutputRefs =
      record.projectId && record.outputId
        ? [
            {
              projectId: record.projectId,
              outputId: record.outputId,
              outputTitle: record.outputTitle || record.outputId,
              confirmedAt: new Date(),
            },
          ]
        : [];

    const createdAsset = await Asset.create({
      ownerId: userId,
      workspaceId: record.workspaceId || sourceAsset.workspaceId,
      name: record.name,
      kind: 'upload',
      category: isAudio ? 'audio' : 'video',
      assetType: isAudio ? 'audio' : 'video',
      purpose: record.purpose || 'Final Output',
      sourceType: 'project_output',
      description: `Exported for ${record.targetPlatform} (${fmt.toUpperCase()})`,
      folder: 'Exports',
      mimeType: mime,
      sizeBytes: saved.sizeBytes,
      durationMs: probe.durationSec ? Math.round(probe.durationSec * 1000) : undefined,
      objectKey: saved.objectKey,
      sha256: saved.sha256,
      tags: ['export', fmt, record.targetPlatform],
      attachedProjectIds,
      confirmedOutputRefs,
      usageCount: confirmedOutputRefs.length,
      technicalMetadata: {
        originalFilename: safeFilename,
        fileFormat: fmt.toUpperCase(),
        width: probe.width || undefined,
        height: probe.height || undefined,
        resolution: probe.width && probe.height ? `${probe.width}x${probe.height}` : undefined,
        aspectRatio: probe.aspectRatio || undefined,
        frameRate: probe.fps || undefined,
        codec: probe.videoCodec || probe.audioCodec || undefined,
        renderStatus: 'rendered',
        sourceAssetId: String(sourceAsset._id),
      },
      usageRights: sourceAsset.usageRights || { status: 'self_owned' },
      status: 'ready',
      deletedAt: null,
      expireAt: null,
    });

    if (attachedProjectIds.length > 0) {
      await Project.updateMany(
        { _id: { $in: attachedProjectIds }, ownerId: ownerFilter },
        { $addToSet: { linkedAssetIds: String(createdAsset._id) } }
      );
    }

    record.status = 'completed';
    record.completedAt = new Date();
    record.generatedAssetId = String(createdAsset._id);
    record.technicalMetadata = {
      width: probe.width || undefined,
      height: probe.height || undefined,
      resolution: probe.width && probe.height ? `${probe.width}x${probe.height}` : undefined,
      durationSec: probe.durationSec || undefined,
      sizeBytes: saved.sizeBytes,
      videoCodec: probe.videoCodec || undefined,
      audioCodec: probe.audioCodec || undefined,
    };
    await record.save();
    return record;
  } catch (err: any) {
    record.status = 'failed';
    record.error = err?.message || 'Export processing failed';
    record.completedAt = new Date();
    await record.save();
    return record;
  } finally {
    if (slotAcquired) releaseExportSlot();
    if (tempOut) await fsp.unlink(/*turbopackIgnore: true*/ tempOut).catch(() => {});
  }
}
