import { NextResponse } from 'next/server';
import { z } from 'zod';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Asset } from '@/models/Asset';
import { Project } from '@/models/Project';
import { getCurrentUser } from '@/lib/auth';
import { escapeRegex, validateExternalFeedUrl } from '@/lib/security';
import { MAX_UPLOAD_BYTES, getConfiguredQuotaBytes, mediaStorage } from '@/lib/storage';
import {
  assertWorkspaceAccess,
  inferAssetTypes,
  isValidAuthenticatedUserId,
  ownerIdFilter,
} from './_helpers';

export const dynamic = 'force-dynamic';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const CreateAssetSchema = z.object({
  name: z.string().trim().min(2, { message: 'Asset name must be at least 2 characters' }).max(150),
  kind: z.enum(['upload', 'link', 'text', 'generated', 'project_output']).default('link'),
  assetType: z
    .enum([
      'video',
      'image',
      'audio',
      'external_link',
      'document',
      'text',
      'subtitle',
      'brand',
      'motion',
      'template',
      'other',
    ])
    .optional(),
  category: z.enum(['video', 'audio', 'image', 'document', 'transcript', 'other']).optional(),
  purpose: z.string().trim().min(1).max(80).default('Reusable Resource'),
  sourceType: z
    .enum([
      'manual_upload',
      'external_url',
      'cloud_import',
      'ai_generation',
      'project_output',
      'campaign_resource',
      'affiliate_product',
      'reference_library',
      'other',
    ])
    .optional(),
  description: z.string().trim().max(2000).optional().default(''),
  folder: z.string().trim().max(80).optional().default('General'),
  workspaceId: z.string().trim().optional(),
  sharedWorkspaceIds: z.array(z.string().trim()).optional().default([]),
  mimeType: z.string().optional(),
  sizeBytes: z.number().min(0).optional().default(0),
  externalUrl: z.string().trim().optional(),
  textContent: z.string().max(100000).optional(),
  tags: z.array(z.string()).default([]),
  projectId: z.string().optional(),
  projectTitle: z.string().optional(),
  attachedProjectIds: z.array(z.string()).optional(),
  linkedCampaignIds: z.array(z.string()).optional(),
  linkedProductIds: z.array(z.string()).optional(),
  linkedReferenceIds: z.array(z.string()).optional(),
  sourceJobId: z.string().optional(),
  sourceProjectId: z.string().optional(),
  sourceOutputId: z.string().optional(),
  technicalMetadata: z
    .object({
      platform: z.string().optional(),
      thumbnailUrl: z.string().optional(),
      fileFormat: z.string().optional(),
      resolution: z.string().optional(),
      aspectRatio: z.string().optional(),
    })
    .optional(),
  usageRights: z
    .object({
      status: z
        .enum(['self_owned', 'licensed', 'royalty_free', 'permission_granted', 'reference_only', 'unknown'])
        .default('unknown'),
      originalCreator: z.string().optional(),
      sourceUrl: z.string().optional(),
      licenseInfo: z.string().optional(),
      attributionRequired: z.boolean().optional(),
      restrictions: z.string().optional(),
      expiresAt: z.string().nullable().optional(),
    })
    .optional(),
});

const BulkActionSchema = z.object({
  action: z.enum(['tag', 'move_folder', 'archive', 'unarchive', 'trash', 'restore', 'permanent_delete']),
  assetIds: z.array(z.string()).min(1).max(100),
  tags: z.array(z.string()).optional(),
  folder: z.string().trim().min(1).max(80).optional(),
  workspaceId: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required', data: [] }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId');
    const wsCheck = await assertWorkspaceAccess(user.userId, workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access', data: [] }, { status: 403 });
    }

    const collection = searchParams.get('collection') || 'all';
    const isTrash = searchParams.get('trash') === 'true' || collection === 'trash';
    const assetType = searchParams.get('assetType');
    const category = searchParams.get('category');
    const purpose = searchParams.get('purpose');
    const sourceType = searchParams.get('sourceType');
    const projectId = searchParams.get('projectId');
    const campaignId = searchParams.get('campaignId');
    const productId = searchParams.get('productId');
    const usageRights = searchParams.get('usageRights');
    const usageStatus = searchParams.get('usageStatus');
    const folder = searchParams.get('folder');
    const favoritesOnly = searchParams.get('favorites') === 'true';
    const search = searchParams.get('search');
    const sortBy = searchParams.get('sort') || 'newest';
    const dateRange = searchParams.get('dateRange');

    const ownerFilter = ownerIdFilter(user.userId);
    const baseScope: Record<string, any> = {
      ownerId: ownerFilter,
      deletedAt: isTrash ? { $ne: null } : null,
    };

    if (workspaceId && workspaceId !== 'all') {
      if (collection === 'shared') {
        baseScope.sharedWorkspaceIds = workspaceId;
      } else {
        baseScope.$and = [
          {
            $or: [
              { workspaceId },
              { sharedWorkspaceIds: workspaceId },
              { workspaceId: { $exists: false } },
              { workspaceId: null },
              { workspaceId: '' },
            ],
          },
        ];
      }
    }

    const filter: Record<string, any> = { ...baseScope };
    const andClauses: Record<string, any>[] = [...(baseScope.$and || [])];

    // Collection presets
    if (collection === 'uploads') filter.kind = 'upload';
    else if (collection === 'links') filter.kind = 'link';
    else if (collection === 'ai_generated') {
      andClauses.push({ $or: [{ kind: 'generated' }, { sourceType: 'ai_generation' }] });
    } else if (collection === 'project_assets') {
      filter.attachedProjectIds = { $exists: true, $not: { $size: 0 } };
    } else if (collection === 'campaign_assets') {
      filter.linkedCampaignIds = { $exists: true, $not: { $size: 0 } };
    } else if (collection === 'product_assets') {
      filter.linkedProductIds = { $exists: true, $not: { $size: 0 } };
    } else if (collection === 'brand_kit') {
      andClauses.push({ $or: [{ assetType: 'brand' }, { purpose: 'Branding' }] });
    } else if (collection === 'favorites' || favoritesOnly) {
      filter.isFavorite = true;
    } else if (collection === 'unused') {
      filter.usageCount = { $lte: 0 };
      andClauses.push({
        $or: [{ attachedProjectIds: { $size: 0 } }, { attachedProjectIds: { $exists: false } }],
      });
    } else if (collection === 'recent') {
      const sevenDaysAgo = new Date(Date.now() - SEVEN_DAYS_MS);
      filter.createdAt = { $gte: sevenDaysAgo };
    }

    if (assetType && assetType !== 'all') filter.assetType = assetType;
    if (category && category !== 'all') filter.category = category;
    if (purpose && purpose !== 'all') filter.purpose = purpose;
    if (sourceType && sourceType !== 'all') filter.sourceType = sourceType;
    if (folder && folder !== 'all') filter.folder = folder;
    if (usageRights && usageRights !== 'all') filter['usageRights.status'] = usageRights;

    if (projectId && mongoose.Types.ObjectId.isValid(projectId)) {
      filter.attachedProjectIds = new mongoose.Types.ObjectId(projectId);
    }
    if (campaignId && mongoose.Types.ObjectId.isValid(campaignId)) {
      filter.linkedCampaignIds = new mongoose.Types.ObjectId(campaignId);
    }
    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      filter.linkedProductIds = new mongoose.Types.ObjectId(productId);
    }

    if (usageStatus === 'used') {
      filter.usageCount = { $gt: 0 };
    } else if (usageStatus === 'linked') {
      filter.attachedProjectIds = { $exists: true, $not: { $size: 0 } };
    } else if (usageStatus === 'unused') {
      filter.usageCount = { $lte: 0 };
      andClauses.push({
        $or: [{ attachedProjectIds: { $size: 0 } }, { attachedProjectIds: { $exists: false } }],
      });
    }

    if (dateRange === '7d') {
      filter.createdAt = { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };
    } else if (dateRange === '30d') {
      filter.createdAt = { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) };
    }

    if (search && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      andClauses.push({
        $or: [
          { name: { $regex: safeSearch, $options: 'i' } },
          { description: { $regex: safeSearch, $options: 'i' } },
          { projectTitle: { $regex: safeSearch, $options: 'i' } },
          { externalUrl: { $regex: safeSearch, $options: 'i' } },
          { 'technicalMetadata.originalFilename': { $regex: safeSearch, $options: 'i' } },
          { tags: { $in: [new RegExp(safeSearch, 'i')] } },
        ],
      });
    }

    if (andClauses.length > 0) {
      filter.$and = andClauses;
    }

    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    if (sortBy === 'oldest') sortObj = { createdAt: 1 };
    else if (sortBy === 'name_asc') sortObj = { name: 1 };
    else if (sortBy === 'name_desc') sortObj = { name: -1 };
    else if (sortBy === 'size_desc') sortObj = { sizeBytes: -1 };
    else if (sortBy === 'most_used') sortObj = { usageCount: -1, createdAt: -1 };
    else if (sortBy === 'recently_used') sortObj = { lastUsedAt: -1, updatedAt: -1 };

    const assets = await Asset.find(filter).sort(sortObj).limit(200).lean();

    // Compute accurate workspace/vault stats & real storage usage
    const activeScope: Record<string, any> = {
      ownerId: ownerFilter,
      deletedAt: null,
    };
    if (workspaceId && workspaceId !== 'all') {
      activeScope.$or = [
        { workspaceId },
        { sharedWorkspaceIds: workspaceId },
        { workspaceId: { $exists: false } },
        { workspaceId: null },
        { workspaceId: '' },
      ];
    }

    const allUserActive = await Asset.find(activeScope)
      .select('kind objectKey sizeBytes attachedProjectIds usageCount isFavorite folder')
      .lean();

    const trashCount = await Asset.countDocuments({
      ownerId: ownerFilter,
      deletedAt: { $ne: null },
    });

    let usedBytes = 0;
    let projectLinkedAssets = 0;
    let unusedAssets = 0;
    let favoritesCount = 0;
    const folderSet = new Set<string>(['General']);

    for (const item of allUserActive) {
      // Only count actual stored files, never remote external links
      if ((item.kind === 'upload' || Boolean(item.objectKey)) && typeof item.sizeBytes === 'number') {
        usedBytes += item.sizeBytes;
      }
      const hasProjects = Array.isArray(item.attachedProjectIds) && item.attachedProjectIds.length > 0;
      if (hasProjects) projectLinkedAssets++;
      if (!hasProjects && (item.usageCount || 0) === 0) unusedAssets++;
      if (item.isFavorite) favoritesCount++;
      if (item.folder) folderSet.add(item.folder);
    }

    let diskFreeBytes: number | null = null;
    try {
      const disk = await mediaStorage.getDiskStatus();
      diskFreeBytes = disk.freeBytes;
    } catch {
      diskFreeBytes = null;
    }

    return NextResponse.json({
      data: assets,
      stats: {
        totalAssets: allUserActive.length,
        projectLinkedAssets,
        unusedAssets,
        favoritesCount,
        trashCount,
        folders: Array.from(folderSet).sort(),
      },
      storage: {
        usedBytes,
        quotaBytes: getConfiguredQuotaBytes(),
        diskFreeBytes,
        maxUploadBytes: MAX_UPLOAD_BYTES,
        storageProvider: 'local',
      },
    });
  } catch (err: any) {
    console.error('Fetch assets error:', err);
    return NextResponse.json(
      { error: 'Failed to retrieve assets from database', data: [] },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required to create assets' }, { status: 401 });
    }

    const body = await req.json();
    const validation = CreateAssetSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || 'Invalid asset data';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const data = validation.data;
    const wsCheck = await assertWorkspaceAccess(user.userId, data.workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace specified' }, { status: 403 });
    }

    if (data.kind === 'link') {
      if (!data.externalUrl) {
        return NextResponse.json({ error: 'External URL is required' }, { status: 400 });
      }
      try {
        validateExternalFeedUrl(data.externalUrl);
      } catch (urlErr: any) {
        return NextResponse.json({ error: urlErr?.message || 'Invalid external URL' }, { status: 400 });
      }
    }

    if (data.kind === 'text' && (!data.textContent || !data.textContent.trim())) {
      return NextResponse.json({ error: 'Text content is required for text assets' }, { status: 400 });
    }

    const inferred = inferAssetTypes(
      data.mimeType || (data.kind === 'text' ? 'text/plain' : ''),
      data.name,
      data.assetType || (data.kind === 'link' ? 'external_link' : data.kind === 'text' ? 'text' : undefined)
    );

    const projectObjectIds: mongoose.Types.ObjectId[] = [];
    if (data.projectId && mongoose.Types.ObjectId.isValid(data.projectId)) {
      projectObjectIds.push(new mongoose.Types.ObjectId(data.projectId));
    }
    for (const pid of data.attachedProjectIds || []) {
      if (mongoose.Types.ObjectId.isValid(pid) && !projectObjectIds.some((x) => x.toString() === pid)) {
        projectObjectIds.push(new mongoose.Types.ObjectId(pid));
      }
    }

    const campaignObjectIds = (data.linkedCampaignIds || [])
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    const productObjectIds = (data.linkedProductIds || [])
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    const defaultSourceType =
      data.sourceType ||
      (data.kind === 'link'
        ? 'external_url'
        : data.kind === 'generated'
        ? 'ai_generation'
        : data.kind === 'project_output'
        ? 'project_output'
        : 'manual_upload');

    const asset = await Asset.create({
      ownerId: user.userId,
      workspaceId: data.workspaceId && data.workspaceId !== 'all' ? data.workspaceId : undefined,
      sharedWorkspaceIds: data.sharedWorkspaceIds || [],
      name: data.name,
      kind: data.kind,
      category: data.category || inferred.category,
      assetType: inferred.assetType,
      purpose: data.purpose,
      sourceType: defaultSourceType,
      description: data.description,
      folder: data.folder || 'General',
      mimeType: data.mimeType || (data.kind === 'text' ? 'text/plain' : undefined),
      sizeBytes: data.kind === 'link' ? 0 : data.sizeBytes || (data.textContent ? Buffer.byteLength(data.textContent, 'utf8') : 0),
      externalUrl: data.externalUrl,
      textContent: data.textContent,
      tags: data.tags,
      projectTitle: data.projectTitle,
      attachedProjectIds: projectObjectIds,
      linkedCampaignIds: campaignObjectIds,
      linkedProductIds: productObjectIds,
      linkedReferenceIds: data.linkedReferenceIds || [],
      sourceJobId:
        data.sourceJobId && mongoose.Types.ObjectId.isValid(data.sourceJobId)
          ? new mongoose.Types.ObjectId(data.sourceJobId)
          : null,
      sourceProjectId:
        data.sourceProjectId && mongoose.Types.ObjectId.isValid(data.sourceProjectId)
          ? new mongoose.Types.ObjectId(data.sourceProjectId)
          : null,
      sourceOutputId: data.sourceOutputId,
      technicalMetadata: data.technicalMetadata || {},
      usageRights: data.usageRights
        ? {
            ...data.usageRights,
            expiresAt: data.usageRights.expiresAt ? new Date(data.usageRights.expiresAt) : null,
          }
        : { status: data.kind === 'text' ? 'self_owned' : 'unknown' },
      status: 'ready',
      deletedAt: null,
      expireAt: null,
    });

    // Sync Project.linkedAssetIds when attached to projects
    if (projectObjectIds.length > 0) {
      await Project.updateMany(
        { _id: { $in: projectObjectIds }, ownerId: ownerIdFilter(user.userId) },
        { $addToSet: { linkedAssetIds: String(asset._id) } }
      );
    }

    return NextResponse.json({ data: asset }, { status: 201 });
  } catch (err: any) {
    console.error('Create asset error:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred while saving the asset' },
      { status: 500 }
    );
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
    const validation = BulkActionSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid bulk request' },
        { status: 400 }
      );
    }

    const { action, assetIds, tags, folder } = validation.data;
    const validIds = assetIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    if (validIds.length === 0) {
      return NextResponse.json({ error: 'No valid asset IDs provided' }, { status: 400 });
    }

    const ownerFilter = ownerIdFilter(user.userId);

    if (action === 'tag' && tags) {
      await Asset.updateMany(
        { _id: { $in: validIds }, ownerId: ownerFilter },
        { $addToSet: { tags: { $each: tags } } }
      );
      return NextResponse.json({ success: true, count: validIds.length });
    }

    if (action === 'move_folder' && folder) {
      await Asset.updateMany(
        { _id: { $in: validIds }, ownerId: ownerFilter },
        { $set: { folder } }
      );
      return NextResponse.json({ success: true, count: validIds.length });
    }

    if (action === 'archive') {
      await Asset.updateMany(
        { _id: { $in: validIds }, ownerId: ownerFilter },
        { $set: { archivedAt: new Date() } }
      );
      return NextResponse.json({ success: true, count: validIds.length });
    }

    if (action === 'unarchive') {
      await Asset.updateMany(
        { _id: { $in: validIds }, ownerId: ownerFilter },
        { $set: { archivedAt: null } }
      );
      return NextResponse.json({ success: true, count: validIds.length });
    }

    if (action === 'restore') {
      await Asset.updateMany(
        { _id: { $in: validIds }, ownerId: ownerFilter },
        { $set: { deletedAt: null, expireAt: null } }
      );
      return NextResponse.json({ success: true, count: validIds.length });
    }

    if (action === 'trash') {
      // Check if any selected assets are actively used in confirmed outputs
      const inUse = await Asset.find({
        _id: { $in: validIds },
        ownerId: ownerFilter,
        $or: [
          { usageCount: { $gt: 0 } },
          { attachedProjectIds: { $exists: true, $not: { $size: 0 } } },
        ],
      })
        .select('_id name usageCount attachedProjectIds')
        .lean();

      if (inUse.length > 0) {
        return NextResponse.json(
          {
            error: 'Some selected assets are linked to active projects or outputs. Unlink them first before moving to Trash.',
            inUseAssets: inUse,
          },
          { status: 409 }
        );
      }

      const now = new Date();
      const expireAt = new Date(now.getTime() + SEVEN_DAYS_MS);
      await Asset.updateMany(
        { _id: { $in: validIds }, ownerId: ownerFilter },
        { $set: { deletedAt: now, expireAt } }
      );
      return NextResponse.json({ success: true, count: validIds.length });
    }

    if (action === 'permanent_delete') {
      const assets = await Asset.find({
        _id: { $in: validIds },
        ownerId: ownerFilter,
      }).lean();

      const blocked = assets.filter(
        (a) =>
          (a.usageCount || 0) > 0 ||
          (Array.isArray(a.attachedProjectIds) && a.attachedProjectIds.length > 0)
      );
      if (blocked.length > 0) {
        return NextResponse.json(
          {
            error: 'Cannot permanently delete assets still referenced by projects or outputs.',
            inUseAssets: blocked.map((b) => ({ _id: b._id, name: b.name })),
          },
          { status: 409 }
        );
      }

      for (const a of assets) {
        if (a.objectKey) {
          // Ensure no other non-deleted asset shares this physical objectKey
          const otherRefs = await Asset.countDocuments({
            _id: { $ne: a._id },
            objectKey: a.objectKey,
            deletedAt: null,
          });
          if (otherRefs === 0) {
            await mediaStorage.delete(a.objectKey);
          }
        }
      }

      await Asset.deleteMany({ _id: { $in: validIds }, ownerId: ownerFilter });
      return NextResponse.json({ success: true, count: assets.length });
    }

    return NextResponse.json({ error: 'Unsupported bulk action' }, { status: 400 });
  } catch (err: any) {
    console.error('Bulk asset action error:', err);
    return NextResponse.json({ error: 'Failed to run bulk action' }, { status: 500 });
  }
}
