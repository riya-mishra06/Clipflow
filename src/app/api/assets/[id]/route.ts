import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { Asset } from '@/models/Asset';
import { Project } from '@/models/Project';
import { Workspace } from '@/models/Workspace';
import { Campaign } from '@/models/Campaign';
import { UgcProject } from '@/models/UgcProject';
import { Job } from '@/models/Job';
import { getCurrentUser } from '@/lib/auth';
import { validateExternalFeedUrl } from '@/lib/security';
import { mediaStorage } from '@/lib/storage';
import { inferAssetTypes, isValidAuthenticatedUserId, ownerIdFilter } from '../_helpers';

export const dynamic = 'force-dynamic';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const UpdateAssetSchema = z.object({
  action: z
    .enum(['restore', 'archive', 'unarchive', 'toggle_favorite', 'link_project', 'unlink_project'])
    .optional(),
  name: z.string().trim().min(2, { message: 'Asset name must be at least 2 characters' }).max(150).optional(),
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
  purpose: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(2000).optional(),
  folder: z.string().trim().min(1).max(80).optional(),
  externalUrl: z.string().trim().optional(),
  textContent: z.string().max(100000).optional(),
  tags: z.array(z.string()).optional(),
  isFavorite: z.boolean().optional(),
  sharedWorkspaceIds: z.array(z.string()).optional(),
  attachedProjectIds: z.array(z.string()).optional(),
  linkedCampaignIds: z.array(z.string()).optional(),
  linkedProductIds: z.array(z.string()).optional(),
  linkedReferenceIds: z.array(z.string()).optional(),
  projectId: z.string().optional(),
  outputId: z.string().optional(),
  outputTitle: z.string().optional(),
  confirmedUsage: z.boolean().optional(),
  usageRights: z
    .object({
      status: z.enum([
        'self_owned',
        'licensed',
        'royalty_free',
        'permission_granted',
        'reference_only',
        'unknown',
      ]),
      originalCreator: z.string().optional(),
      sourceUrl: z.string().optional(),
      licenseInfo: z.string().optional(),
      attributionRequired: z.boolean().optional(),
      restrictions: z.string().optional(),
      expiresAt: z.string().nullable().optional(),
    })
    .optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const asset = await Asset.findOne({ _id: id, ownerId: ownerFilter }).lean();
    if (!asset) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }

    const [workspace, sharedWorkspaces, projects, campaigns, products, sourceJob, sourceProject] =
      await Promise.all([
        asset.workspaceId && mongoose.Types.ObjectId.isValid(asset.workspaceId)
          ? Workspace.findOne({ _id: asset.workspaceId, ownerId: ownerFilter })
              .select('_id name type accentColor')
              .lean()
          : Promise.resolve(null),
        Array.isArray(asset.sharedWorkspaceIds) && asset.sharedWorkspaceIds.length > 0
          ? Workspace.find({
              _id: { $in: asset.sharedWorkspaceIds.filter((wid) => mongoose.Types.ObjectId.isValid(wid)) },
              ownerId: ownerFilter,
            })
              .select('_id name type accentColor')
              .lean()
          : Promise.resolve([]),
        Array.isArray(asset.attachedProjectIds) && asset.attachedProjectIds.length > 0
          ? Project.find({ _id: { $in: asset.attachedProjectIds }, ownerId: ownerFilter })
              .select('_id title status projectType platform outputs')
              .lean()
          : Promise.resolve([]),
        Array.isArray(asset.linkedCampaignIds) && asset.linkedCampaignIds.length > 0
          ? Campaign.find({ _id: { $in: asset.linkedCampaignIds } })
              .select('_id title brand category')
              .lean()
          : Promise.resolve([]),
        Array.isArray(asset.linkedProductIds) && asset.linkedProductIds.length > 0
          ? UgcProject.find({ _id: { $in: asset.linkedProductIds } })
              .select('_id title category productInfo.name productInfo.brand')
              .lean()
          : Promise.resolve([]),
        asset.sourceJobId
          ? Job.findById(asset.sourceJobId).select('_id type status createdAt').lean()
          : Promise.resolve(null),
        asset.sourceProjectId
          ? Project.findOne({ _id: asset.sourceProjectId, ownerId: ownerFilter })
              .select('_id title status')
              .lean()
          : Promise.resolve(null),
      ]);

    return NextResponse.json({
      data: asset,
      associations: {
        workspace,
        sharedWorkspaces,
        projects,
        campaigns,
        products,
        sourceJob,
        sourceProject,
      },
    });
  } catch (err: any) {
    console.error('Fetch asset detail error:', err);
    return NextResponse.json(
      { error: 'Failed to retrieve asset details' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const existing = await Asset.findOne({ _id: id, ownerId: ownerFilter });
    if (!existing) {
      return NextResponse.json({ error: 'Asset not found or unauthorized' }, { status: 404 });
    }

    const body = await req.json();
    const validation = UpdateAssetSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || 'Invalid update data';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const data = validation.data;

    if (data.action === 'restore') {
      existing.deletedAt = null;
      existing.expireAt = null;
      await existing.save();
      return NextResponse.json({ data: existing });
    }

    if (data.action === 'archive') {
      existing.archivedAt = new Date();
      await existing.save();
      return NextResponse.json({ data: existing });
    }

    if (data.action === 'unarchive') {
      existing.archivedAt = null;
      await existing.save();
      return NextResponse.json({ data: existing });
    }

    if (data.action === 'toggle_favorite') {
      existing.isFavorite = !existing.isFavorite;
      await existing.save();
      return NextResponse.json({ data: existing });
    }

    if (data.action === 'link_project') {
      if (!data.projectId || !mongoose.Types.ObjectId.isValid(data.projectId)) {
        return NextResponse.json({ error: 'Valid projectId is required' }, { status: 400 });
      }
      const project = await Project.findOne({ _id: data.projectId, ownerId: ownerFilter });
      if (!project) {
        return NextResponse.json({ error: 'Project not found or unauthorized' }, { status: 404 });
      }

      const projObjId = new mongoose.Types.ObjectId(data.projectId);
      if (!existing.attachedProjectIds.some((pid) => pid.toString() === data.projectId)) {
        existing.attachedProjectIds.push(projObjId);
      }
      if (!existing.projectTitle) {
        existing.projectTitle = project.title;
      }

      if (data.confirmedUsage && data.outputId) {
        const alreadyConfirmed = existing.confirmedOutputRefs.some(
          (ref) => ref.projectId === data.projectId && ref.outputId === data.outputId
        );
        if (!alreadyConfirmed) {
          existing.confirmedOutputRefs.push({
            projectId: data.projectId,
            outputId: data.outputId,
            projectTitle: project.title,
            outputTitle: data.outputTitle || data.outputId,
            confirmedAt: new Date(),
          });
          existing.usageCount = existing.confirmedOutputRefs.length;
        }
        existing.lastUsedAt = new Date();
      }

      await existing.save();
      await Project.updateOne(
        { _id: projObjId },
        { $addToSet: { linkedAssetIds: String(existing._id) } }
      );

      return NextResponse.json({ data: existing });
    }

    if (data.action === 'unlink_project') {
      if (!data.projectId || !mongoose.Types.ObjectId.isValid(data.projectId)) {
        return NextResponse.json({ error: 'Valid projectId is required' }, { status: 400 });
      }
      if (data.outputId) {
        existing.confirmedOutputRefs = existing.confirmedOutputRefs.filter(
          (ref) => !(ref.projectId === data.projectId && ref.outputId === data.outputId)
        );
        existing.usageCount = existing.confirmedOutputRefs.length;
      } else {
        existing.attachedProjectIds = existing.attachedProjectIds.filter(
          (pid) => pid.toString() !== data.projectId
        );
        existing.confirmedOutputRefs = existing.confirmedOutputRefs.filter(
          (ref) => ref.projectId !== data.projectId
        );
        existing.usageCount = existing.confirmedOutputRefs.length;
        await Project.updateOne(
          { _id: data.projectId, ownerId: ownerFilter },
          { $pull: { linkedAssetIds: String(existing._id) } }
        );
      }

      await existing.save();
      return NextResponse.json({ data: existing });
    }

    // Standard metadata update
    if (data.name !== undefined) existing.name = data.name;
    if (data.assetType !== undefined) {
      existing.assetType = data.assetType;
      const inferred = inferAssetTypes(existing.mimeType || '', existing.name, data.assetType);
      existing.category = data.category || inferred.category;
    } else if (data.category !== undefined) {
      existing.category = data.category;
    }
    if (data.purpose !== undefined) existing.purpose = data.purpose;
    if (data.description !== undefined) existing.description = data.description;
    if (data.folder !== undefined) existing.folder = data.folder;
    if (data.tags !== undefined) existing.tags = data.tags;
    if (data.isFavorite !== undefined) existing.isFavorite = data.isFavorite;
    if (data.textContent !== undefined) {
      existing.textContent = data.textContent;
      if (existing.kind === 'text') {
        existing.sizeBytes = Buffer.byteLength(data.textContent, 'utf8');
      }
    }
    if (data.externalUrl !== undefined && existing.kind === 'link') {
      if (data.externalUrl) {
        try {
          validateExternalFeedUrl(data.externalUrl);
        } catch (err: any) {
          return NextResponse.json({ error: err?.message || 'Invalid external URL' }, { status: 400 });
        }
      }
      existing.externalUrl = data.externalUrl;
    }
    if (data.sharedWorkspaceIds !== undefined) {
      existing.sharedWorkspaceIds = data.sharedWorkspaceIds;
    }
    if (data.attachedProjectIds !== undefined) {
      existing.attachedProjectIds = data.attachedProjectIds
        .filter((pid) => mongoose.Types.ObjectId.isValid(pid))
        .map((pid) => new mongoose.Types.ObjectId(pid));
    }
    if (data.linkedCampaignIds !== undefined) {
      existing.linkedCampaignIds = data.linkedCampaignIds
        .filter((cid) => mongoose.Types.ObjectId.isValid(cid))
        .map((cid) => new mongoose.Types.ObjectId(cid));
    }
    if (data.linkedProductIds !== undefined) {
      existing.linkedProductIds = data.linkedProductIds
        .filter((pid) => mongoose.Types.ObjectId.isValid(pid))
        .map((pid) => new mongoose.Types.ObjectId(pid));
    }
    if (data.linkedReferenceIds !== undefined) {
      existing.linkedReferenceIds = data.linkedReferenceIds;
    }
    if (data.usageRights !== undefined) {
      existing.usageRights = {
        ...data.usageRights,
        expiresAt: data.usageRights.expiresAt ? new Date(data.usageRights.expiresAt) : null,
      };
    }

    await existing.save();
    return NextResponse.json({ data: existing });
  } catch (err: any) {
    console.error('Update asset error:', err);
    return NextResponse.json(
      { error: 'Failed to update asset' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const asset = await Asset.findOne({ _id: id, ownerId: ownerFilter }).lean();
    if (!asset) {
      return NextResponse.json({ error: 'Asset not found or unauthorized' }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const permanent = searchParams.get('permanent') === 'true';
    const force = searchParams.get('force') === 'true';

    // Check active project / output usage before deletion
    const hasLinkedProjects = Array.isArray(asset.attachedProjectIds) && asset.attachedProjectIds.length > 0;
    const hasConfirmedUsage = (asset.usageCount || 0) > 0 || (asset.confirmedOutputRefs?.length || 0) > 0;

    if ((hasLinkedProjects || hasConfirmedUsage) && !force) {
      const affectedProjects = hasLinkedProjects
        ? await Project.find({ _id: { $in: asset.attachedProjectIds }, ownerId: ownerFilter })
            .select('_id title status')
            .lean()
        : [];
      return NextResponse.json(
        {
          error: 'This asset is currently linked to active projects or confirmed outputs. Unlink it or confirm forced deletion.',
          inUse: true,
          affectedProjects,
          confirmedOutputs: asset.confirmedOutputRefs || [],
        },
        { status: 409 }
      );
    }

    if (permanent) {
      const deleted = await Asset.findOneAndDelete({ _id: id, ownerId: ownerFilter });
      if (!deleted) {
        return NextResponse.json({ error: 'Asset not found or unauthorized' }, { status: 404 });
      }
      if (deleted.objectKey) {
        const otherRefs = await Asset.countDocuments({
          _id: { $ne: deleted._id },
          objectKey: deleted.objectKey,
          deletedAt: null,
        });
        if (otherRefs === 0) {
          await mediaStorage.delete(deleted.objectKey);
        }
      }
      if (Array.isArray(deleted.attachedProjectIds) && deleted.attachedProjectIds.length > 0) {
        await Project.updateMany(
          { _id: { $in: deleted.attachedProjectIds } },
          { $pull: { linkedAssetIds: String(deleted._id) } }
        );
      }
      return NextResponse.json({ success: true, message: 'Asset permanently deleted' });
    }

    const now = new Date();
    const expireAt = new Date(now.getTime() + SEVEN_DAYS_MS);
    const softDeleted = await Asset.findOneAndUpdate(
      { _id: id, ownerId: ownerFilter },
      { $set: { deletedAt: now, expireAt } },
      { new: true }
    );

    return NextResponse.json({
      success: true,
      message: 'Asset moved to 7-day Trash',
      data: softDeleted,
    });
  } catch (err: any) {
    console.error('Delete asset error:', err);
    return NextResponse.json(
      { error: 'Failed to delete asset' },
      { status: 500 }
    );
  }
}
