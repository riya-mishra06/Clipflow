import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { Readable } from 'stream';
import { Workspace } from '@/models/Workspace';
import { Asset, AssetType, IAsset } from '@/models/Asset';
import { Project } from '@/models/Project';
import { probeMedia } from '@/lib/mediaProcessor';
import { getTempRoot, mediaStorage } from '@/lib/storage';

let activeRenderJobs = 0;
const MAX_CONCURRENT_RENDER_JOBS = 2;

export function acquireRenderSlot(): boolean {
  if (activeRenderJobs >= MAX_CONCURRENT_RENDER_JOBS) return false;
  activeRenderJobs += 1;
  return true;
}

export function releaseRenderSlot(): void {
  activeRenderJobs = Math.max(0, activeRenderJobs - 1);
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

export async function createTempMediaPath(ext: string): Promise<string> {
  const tempRoot = getTempRoot();
  await fsp.mkdir(/*turbopackIgnore: true*/ tempRoot, { recursive: true });
  return path.join(/*turbopackIgnore: true*/ tempRoot, `toolkit-${crypto.randomUUID()}.${ext}`);
}

export function getMimeForFormat(format: string): string {
  switch (format.toLowerCase()) {
    case 'mp4':
      return 'video/mp4';
    case 'webm':
      return 'video/webm';
    case 'mov':
      return 'video/quicktime';
    case 'gif':
      return 'image/gif';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    default:
      return 'application/octet-stream';
  }
}

export async function saveRenderedMediaAsAsset(params: {
  userId: string;
  tempFilePath: string;
  name: string;
  format: string;
  assetType: AssetType;
  purpose: string;
  description?: string;
  workspaceId?: string;
  projectId?: string;
  outputId?: string;
  sourceAssetId?: string;
  hasAlpha?: boolean;
  configJson?: Record<string, unknown> | null;
  tags?: string[];
}): Promise<IAsset> {
  const mimeType = getMimeForFormat(params.format);
  const st = await fsp.stat(/*turbopackIgnore: true*/ params.tempFilePath);
  const probe = await probeMedia(params.tempFilePath).catch(() => null);

  const nodeStream = fs.createReadStream(/*turbopackIgnore: true*/ params.tempFilePath);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
  const safeFilename = `${params.name.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 48) || 'motion'}.${params.format}`;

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
      ? [{ projectId: params.projectId, outputId: params.outputId, confirmedAt: new Date() }]
      : [];

  const category =
    params.assetType === 'image' || params.assetType === 'brand'
      ? 'image'
      : 'video';

  const asset = await Asset.create({
    ownerId: params.userId,
    workspaceId: params.workspaceId && params.workspaceId !== 'all' ? params.workspaceId : undefined,
    name: params.name,
    kind: 'upload',
    category,
    assetType: params.assetType,
    purpose: params.purpose,
    sourceType: 'project_output',
    description: params.description || '',
    folder: 'Motion Studio',
    mimeType,
    sizeBytes: saved.sizeBytes,
    durationMs: probe?.durationSec ? Math.round(probe.durationSec * 1000) : undefined,
    objectKey: saved.objectKey,
    sha256: saved.sha256,
    configJson: params.configJson || null,
    tags: [...(params.tags || []), 'toolkit'],
    attachedProjectIds,
    confirmedOutputRefs,
    usageCount: confirmedOutputRefs.length,
    technicalMetadata: {
      originalFilename: safeFilename,
      fileFormat: params.format.toUpperCase(),
      width: probe?.width || undefined,
      height: probe?.height || undefined,
      resolution: probe?.width && probe?.height ? `${probe.width}x${probe.height}` : undefined,
      aspectRatio: probe?.aspectRatio || undefined,
      frameRate: probe?.fps || undefined,
      codec: probe?.videoCodec || undefined,
      hasAlpha: Boolean(params.hasAlpha),
      renderStatus: 'rendered',
      sourceAssetId: params.sourceAssetId,
    },
    usageRights: { status: 'self_owned' },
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
