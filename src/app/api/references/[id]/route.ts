import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Reference } from '@/models/Reference';
import { ReferenceCollection } from '@/models/ReferenceCollection';
import { Asset } from '@/models/Asset';
import { Project } from '@/models/Project';
import { Workspace } from '@/models/Workspace';
import { Campaign } from '@/models/Campaign';
import { UgcProject } from '@/models/UgcProject';
import { isValidAuthenticatedUserId, ownerIdFilter } from '../_helpers';

export const dynamic = 'force-dynamic';

const PatchReferenceSchema = z.object({
  action: z
    .enum(['update', 'toggle_favorite', 'duplicate', 'archive', 'link_project', 'unlink_project'])
    .optional()
    .default('update'),
  title: z.string().trim().min(2).max(180).optional(),
  category: z.string().trim().optional(),
  purposes: z.array(z.string()).min(1).optional(),
  description: z.string().optional(),
  creatorName: z.string().optional(),
  transcript: z.string().optional(),
  personalNotes: z.string().optional(),
  tags: z.array(z.string()).optional(),
  collectionIds: z.array(z.string()).optional(),
  usageRights: z.record(z.string(), z.unknown()).optional(),
  verifiedMetrics: z.record(z.string(), z.unknown()).optional(),
  projectId: z.string().optional(),
  outputId: z.string().optional(),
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
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Reference not found' }, { status: 404 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const ref = await Reference.findOne({ _id: id, ownerId: ownerFilter }).lean();
    if (!ref) {
      return NextResponse.json({ error: 'Reference not found' }, { status: 404 });
    }

    const projIds = (ref.linkedProjectIds || []).filter((pid) => mongoose.Types.ObjectId.isValid(pid));
    const colIds = (ref.collectionIds || []).filter((cid) => mongoose.Types.ObjectId.isValid(cid));
    const campIds = (ref.linkedCampaignIds || []).filter((cid) => mongoose.Types.ObjectId.isValid(cid));
    const prodIds = (ref.linkedProductIds || []).filter((pid) => mongoose.Types.ObjectId.isValid(pid));

    const [sourceAsset, collections, workspace, projects, campaigns, products] = await Promise.all([
      ref.sourceAssetId && mongoose.Types.ObjectId.isValid(ref.sourceAssetId)
        ? Asset.findOne({ _id: ref.sourceAssetId, ownerId: ownerFilter, deletedAt: null })
            .select('_id name assetType category mimeType sizeBytes durationMs objectKey')
            .lean()
        : Promise.resolve(null),
      colIds.length > 0
        ? ReferenceCollection.find({ _id: { $in: colIds }, ownerId: ownerFilter }).select('_id name').lean()
        : Promise.resolve([]),
      ref.workspaceId && mongoose.Types.ObjectId.isValid(ref.workspaceId)
        ? Workspace.findOne({ _id: ref.workspaceId, ownerId: ownerFilter }).select('_id name type').lean()
        : Promise.resolve(null),
      projIds.length > 0
        ? Project.find({ _id: { $in: projIds }, ownerId: ownerFilter }).select('_id title status').lean()
        : Promise.resolve([]),
      campIds.length > 0
        ? Campaign.find({ _id: { $in: campIds } }).select('_id title brand').lean()
        : Promise.resolve([]),
      prodIds.length > 0
        ? UgcProject.find({ _id: { $in: prodIds } }).select('_id title productInfo.name').lean()
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      data: ref,
      associations: {
        sourceAsset,
        collections,
        workspace,
        projects,
        campaigns,
        products,
      },
    });
  } catch (err: any) {
    console.error('Get reference error:', err);
    return NextResponse.json({ error: 'Failed to load reference' }, { status: 500 });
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
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Reference not found' }, { status: 404 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const ref = await Reference.findOne({ _id: id, ownerId: ownerFilter });
    if (!ref) {
      return NextResponse.json({ error: 'Reference not found' }, { status: 404 });
    }

    const body = await req.json();
    const parsed = PatchReferenceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update' },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.action === 'toggle_favorite') {
      ref.isFavorite = !ref.isFavorite;
      await ref.save();
      return NextResponse.json({ data: ref });
    }

    if (data.action === 'archive') {
      ref.archivedAt = ref.archivedAt ? null : new Date();
      await ref.save();
      return NextResponse.json({ data: ref });
    }

    if (data.action === 'duplicate') {
      const copy = await Reference.create({
        ownerId: user.userId,
        workspaceId: ref.workspaceId,
        title: `${ref.title} (Copy)`,
        referenceType: ref.referenceType,
        category: ref.category,
        purposes: ref.purposes,
        description: ref.description,
        sourcePlatform: ref.sourcePlatform,
        sourceUrl: ref.sourceUrl,
        creatorName: ref.creatorName,
        sourceAssetId: ref.sourceAssetId,
        thumbnailUrl: ref.thumbnailUrl,
        durationSec: ref.durationSec,
        textContent: ref.textContent,
        transcript: ref.transcript,
        personalNotes: ref.personalNotes,
        tags: ref.tags,
        collectionIds: ref.collectionIds,
        verifiedMetrics: ref.verifiedMetrics,
        usageRights: ref.usageRights,
        analysisStatus: 'pending',
      });
      return NextResponse.json({ data: copy }, { status: 201 });
    }

    if (data.action === 'link_project' && data.projectId && mongoose.Types.ObjectId.isValid(data.projectId)) {
      if (!ref.linkedProjectIds.includes(data.projectId)) {
        ref.linkedProjectIds.push(data.projectId);
      }
      if (data.outputId) {
        ref.linkedOutputRefs.push({ projectId: data.projectId, outputId: data.outputId });
      }
      ref.usageCount += 1;
      ref.lastUsedAt = new Date();
      await ref.save();
      await Project.updateOne(
        { _id: data.projectId, ownerId: ownerFilter },
        { $addToSet: { referenceIds: String(ref._id) } }
      );
      return NextResponse.json({ data: ref });
    }

    if (data.action === 'unlink_project' && data.projectId) {
      ref.linkedProjectIds = ref.linkedProjectIds.filter((pid) => pid !== data.projectId);
      ref.linkedOutputRefs = ref.linkedOutputRefs.filter((r) => r.projectId !== data.projectId);
      await ref.save();
      await Project.updateOne(
        { _id: data.projectId, ownerId: ownerFilter },
        { $pull: { referenceIds: String(ref._id) } }
      );
      return NextResponse.json({ data: ref });
    }

    if (data.title !== undefined) ref.title = data.title;
    if (data.category !== undefined) ref.category = data.category;
    if (data.purposes !== undefined) ref.purposes = data.purposes;
    if (data.description !== undefined) ref.description = data.description;
    if (data.creatorName !== undefined) ref.creatorName = data.creatorName;
    if (data.transcript !== undefined) ref.transcript = data.transcript;
    if (data.personalNotes !== undefined) ref.personalNotes = data.personalNotes;
    if (data.tags !== undefined) ref.tags = data.tags;
    if (data.collectionIds !== undefined) ref.collectionIds = data.collectionIds;
    if (data.usageRights !== undefined) ref.usageRights = data.usageRights as any;
    if (data.verifiedMetrics !== undefined) {
      ref.verifiedMetrics = {
        ...(ref.verifiedMetrics || {}),
        ...(data.verifiedMetrics as any),
        dataSource: 'manual',
        verificationStatus: 'manual',
      };
    }

    await ref.save();
    return NextResponse.json({ data: ref });
  } catch (err: any) {
    console.error('Patch reference error:', err);
    return NextResponse.json({ error: 'Failed to update reference' }, { status: 500 });
  }
}

export async function DELETE(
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
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Reference not found' }, { status: 404 });
    }

    // Deletes only the Reference record; never deletes shared Asset Library media
    const deleted = await Reference.findOneAndDelete({
      _id: id,
      ownerId: ownerIdFilter(user.userId),
    });
    if (!deleted) {
      return NextResponse.json({ error: 'Reference not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Delete reference error:', err);
    return NextResponse.json({ error: 'Failed to delete reference' }, { status: 500 });
  }
}
