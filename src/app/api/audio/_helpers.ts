import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { Readable } from 'stream';
import { Workspace } from '@/models/Workspace';
import { Asset, IAsset } from '@/models/Asset';
import { Project } from '@/models/Project';
import { AudioExportFormat, probeMedia } from '@/lib/mediaProcessor';
import { getTempRoot, mediaStorage } from '@/lib/storage';

let activeAudioJobs = 0;
const MAX_CONCURRENT_AUDIO_JOBS = 2;

export function acquireAudioJobSlot(): boolean {
  if (activeAudioJobs >= MAX_CONCURRENT_AUDIO_JOBS) return false;
  activeAudioJobs += 1;
  return true;
}

export function releaseAudioJobSlot(): void {
  activeAudioJobs = Math.max(0, activeAudioJobs - 1);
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

export function getAudioMime(format: AudioExportFormat): string {
  switch (format) {
    case 'wav':
      return 'audio/wav';
    case 'aac':
      return 'audio/aac';
    case 'm4a':
      return 'audio/mp4';
    case 'ogg':
      return 'audio/ogg';
    case 'mp3':
    default:
      return 'audio/mpeg';
  }
}

export async function createTempAudioPath(ext: string): Promise<string> {
  const tempRoot = getTempRoot();
  await fsp.mkdir(/*turbopackIgnore: true*/ tempRoot, { recursive: true });
  return path.join(/*turbopackIgnore: true*/ tempRoot, `audio-${crypto.randomUUID()}.${ext}`);
}

export async function saveProcessedAudioAsAsset(params: {
  userId: string;
  tempFilePath: string;
  name: string;
  format: AudioExportFormat;
  purpose: string;
  description?: string;
  workspaceId?: string;
  projectId?: string;
  outputId?: string;
  outputTitle?: string;
  sourceAssetId?: string;
  sourceType: 'manual_upload' | 'project_output' | 'ai_generation' | 'other';
  tags?: string[];
  language?: string;
  usageRightsStatus?: 'self_owned' | 'licensed' | 'royalty_free' | 'permission_granted' | 'reference_only' | 'unknown';
}): Promise<IAsset> {
  const mimeType = getAudioMime(params.format);
  const st = await fsp.stat(/*turbopackIgnore: true*/ params.tempFilePath);
  const probe = await probeMedia(params.tempFilePath).catch(() => null);

  const nodeStream = fs.createReadStream(/*turbopackIgnore: true*/ params.tempFilePath);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
  const safeFilename = `${params.name.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 48) || 'audio'}.${params.format}`;

  const saved = await mediaStorage.saveFromStream(
    params.userId,
    safeFilename,
    mimeType,
    webStream,
    st.size
  );

  const attachedProjectIds =
    params.projectId && mongoose.Types.ObjectId.isValid(params.projectId)
      ? [new mongoose.Types.ObjectId(params.projectId)]
      : [];

  const confirmedOutputRefs =
    params.projectId && params.outputId
      ? [
          {
            projectId: params.projectId,
            outputId: params.outputId,
            outputTitle: params.outputTitle || params.outputId,
            confirmedAt: new Date(),
          },
        ]
      : [];

  const asset = await Asset.create({
    ownerId: params.userId,
    workspaceId: params.workspaceId && params.workspaceId !== 'all' ? params.workspaceId : undefined,
    name: params.name,
    kind: 'upload',
    category: 'audio',
    assetType: 'audio',
    purpose: params.purpose || 'Reusable Resource',
    sourceType: params.sourceType,
    description: params.description || '',
    folder: 'Audio Studio',
    mimeType,
    sizeBytes: saved.sizeBytes,
    durationMs: probe?.durationSec ? Math.round(probe.durationSec * 1000) : undefined,
    objectKey: saved.objectKey,
    sha256: saved.sha256,
    tags: params.tags || [],
    attachedProjectIds,
    confirmedOutputRefs,
    usageCount: confirmedOutputRefs.length,
    technicalMetadata: {
      originalFilename: safeFilename,
      fileFormat: params.format.toUpperCase(),
      audioFormat: probe?.audioCodec || params.format.toUpperCase(),
      sourceAssetId: params.sourceAssetId,
      language: params.language,
    },
    usageRights: {
      status: params.usageRightsStatus || 'self_owned',
    },
    status: 'ready',
    deletedAt: null,
    expireAt: null,
  });

  if (attachedProjectIds.length > 0) {
    await Project.updateMany(
      { _id: { $in: attachedProjectIds }, ownerId: ownerIdFilter(params.userId) },
      { $addToSet: { linkedAssetIds: String(asset._id) } }
    );
  }

  return asset;
}
