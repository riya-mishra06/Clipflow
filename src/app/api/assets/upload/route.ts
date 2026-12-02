import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Asset } from '@/models/Asset';
import { Project } from '@/models/Project';
import { getCurrentUser } from '@/lib/auth';
import {
  InsufficientStorageError,
  mediaStorage,
  validateUploadMetadata,
} from '@/lib/storage';
import {
  assertWorkspaceAccess,
  inferAssetTypes,
  isValidAuthenticatedUserId,
  ownerIdFilter,
} from '../_helpers';

export const dynamic = 'force-dynamic';

function inferMimeFromExtension(filename: string, rawMime: string): string {
  const clean = (rawMime || '').toLowerCase().split(';')[0].trim();
  if (clean && clean !== 'application/octet-stream') return clean;
  const ext = filename.toLowerCase().split('.').pop() || '';
  const map: Record<string, string> = {
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    webm: 'video/webm',
    mkv: 'video/x-matroska',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    aac: 'audio/aac',
    m4a: 'audio/mp4',
    ogg: 'audio/ogg',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    svg: 'image/svg+xml',
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    csv: 'text/csv',
    txt: 'text/plain',
    md: 'text/plain',
    json: 'application/json',
    lottie: 'application/lottie+json',
    srt: 'application/x-subrip',
    vtt: 'text/vtt',
    ass: 'text/x-ass',
    ssa: 'text/x-ssa',
    zip: 'application/zip',
  };
  return map[ext] || clean || 'application/octet-stream';
}

export async function POST(req: Request) {
  let savedObjectKey: string | null = null;
  try {
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required to upload files' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Please select a file to upload' }, { status: 400 });
    }

    const workspaceId = String(formData.get('workspaceId') || '').trim();
    await connectDB();
    const wsCheck = await assertWorkspaceAccess(user.userId, workspaceId || undefined);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    const mimeType = inferMimeFromExtension(file.name || '', file.type || '');
    try {
      validateUploadMetadata(mimeType, file.size);
    } catch (valErr: any) {
      return NextResponse.json({ error: valErr.message || 'Invalid file' }, { status: 400 });
    }

    const rawName = String(formData.get('name') || file.name || '').trim();
    const name = rawName.slice(0, 150);
    if (name.length < 2) {
      return NextResponse.json({ error: 'Asset name must be at least 2 characters' }, { status: 400 });
    }

    const requestedType = String(formData.get('assetType') || formData.get('category') || '').trim();
    const inferred = inferAssetTypes(mimeType, file.name || '', requestedType || undefined);
    const purpose = String(formData.get('purpose') || 'Reusable Resource').trim().slice(0, 80);
    const description = String(formData.get('description') || '').trim().slice(0, 2000);
    const folder = String(formData.get('folder') || 'General').trim().slice(0, 80) || 'General';
    const projectId = String(formData.get('projectId') || '').trim();
    const projectTitle = String(formData.get('projectTitle') || '').trim();
    const allowDuplicate = String(formData.get('allowDuplicate') || '') === 'true';
    const usageRightsStatus = String(formData.get('usageRightsStatus') || 'self_owned').trim();

    let tags: string[] = [];
    const rawTags = formData.get('tags');
    if (typeof rawTags === 'string' && rawTags.trim()) {
      try {
        const parsed = JSON.parse(rawTags);
        if (Array.isArray(parsed)) tags = parsed.map(String).slice(0, 16);
      } catch {
        tags = rawTags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 16);
      }
    }

    let saved: { objectKey: string; sizeBytes: number; sha256: string };
    try {
      saved = await mediaStorage.saveFromStream(
        user.userId,
        file.name,
        mimeType,
        file.stream(),
        file.size
      );
      savedObjectKey = saved.objectKey;
    } catch (storageErr: any) {
      if (storageErr instanceof InsufficientStorageError) {
        return NextResponse.json({ error: storageErr.message }, { status: 507 });
      }
      return NextResponse.json(
        { error: storageErr.message || 'Invalid uploaded media file' },
        { status: 400 }
      );
    }

    // Scoped SHA-256 duplicate check (strictly within user's own workspace/vault)
    if (!allowDuplicate && saved.sha256) {
      const dupQuery: Record<string, any> = {
        ownerId: ownerIdFilter(user.userId),
        sha256: saved.sha256,
        deletedAt: null,
      };
      if (workspaceId && workspaceId !== 'all') {
        dupQuery.workspaceId = workspaceId;
      }
      const existing = await Asset.findOne(dupQuery).select('_id name').lean();
      if (existing) {
        await mediaStorage.delete(saved.objectKey).catch(() => {});
        savedObjectKey = null;
        return NextResponse.json(
          {
            error: `Duplicate file detected: "${existing.name}" already exists in this workspace.`,
            duplicateAssetId: String(existing._id),
            duplicateAssetName: existing.name,
          },
          { status: 409 }
        );
      }
    }

    const attachedProjectIds =
      projectId && mongoose.Types.ObjectId.isValid(projectId)
        ? [new mongoose.Types.ObjectId(projectId)]
        : [];

    const ext = (file.name.split('.').pop() || '').toUpperCase();
    const widthVal = Number(formData.get('width') || 0);
    const heightVal = Number(formData.get('height') || 0);
    const durationMsVal = Number(formData.get('durationMs') || 0);

    const asset = await Asset.create({
      ownerId: user.userId,
      workspaceId: workspaceId && workspaceId !== 'all' ? workspaceId : undefined,
      name,
      kind: 'upload',
      category: inferred.category,
      assetType: inferred.assetType,
      purpose,
      sourceType: 'manual_upload',
      description,
      folder,
      mimeType,
      sizeBytes: saved.sizeBytes,
      durationMs: durationMsVal > 0 ? durationMsVal : undefined,
      objectKey: saved.objectKey,
      sha256: saved.sha256,
      tags,
      projectTitle: projectTitle || undefined,
      attachedProjectIds,
      technicalMetadata: {
        originalFilename: file.name,
        fileFormat: ext || mimeType.split('/')[1]?.toUpperCase() || undefined,
        width: widthVal > 0 ? widthVal : undefined,
        height: heightVal > 0 ? heightVal : undefined,
        resolution: widthVal > 0 && heightVal > 0 ? `${widthVal}x${heightVal}` : undefined,
      },
      usageRights: {
        status: ['self_owned', 'licensed', 'royalty_free', 'permission_granted', 'reference_only', 'unknown'].includes(
          usageRightsStatus
        )
          ? (usageRightsStatus as any)
          : 'self_owned',
      },
      status: 'ready',
      deletedAt: null,
      expireAt: null,
    });

    if (attachedProjectIds.length > 0) {
      await Project.updateMany(
        { _id: { $in: attachedProjectIds }, ownerId: ownerIdFilter(user.userId) },
        { $addToSet: { linkedAssetIds: String(asset._id) } }
      );
    }

    savedObjectKey = null;
    return NextResponse.json({ data: asset }, { status: 201 });
  } catch (err: any) {
    if (savedObjectKey) {
      await mediaStorage.delete(savedObjectKey).catch(() => {});
    }
    console.error('Upload asset error:', err);
    return NextResponse.json(
      { error: 'Failed to store uploaded media file' },
      { status: 500 }
    );
  }
}
