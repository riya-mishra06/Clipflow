import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Reference } from '@/models/Reference';
import { ReferenceCollection } from '@/models/ReferenceCollection';
import { Workspace } from '@/models/Workspace';
import { Project } from '@/models/Project';
import { Asset } from '@/models/Asset';
import { Campaign } from '@/models/Campaign';
import { UgcProject } from '@/models/UgcProject';
import { escapeRegex, validateExternalFeedUrl } from '@/lib/security';
import {
  assertWorkspaceAccess,
  isValidAuthenticatedUserId,
  ownerIdFilter,
} from './_helpers';

export const dynamic = 'force-dynamic';

const CreateReferenceSchema = z.object({
  title: z.string().trim().min(2, { message: 'Reference title is required' }).max(180),
  referenceType: z.enum(['external_url', 'upload', 'text']),
  category: z.string().trim().min(1).max(80),
  purposes: z.array(z.string().trim().min(1)).min(1, { message: 'At least one purpose is required' }),
  description: z.string().trim().max(3000).optional().default(''),
  sourcePlatform: z.string().trim().optional().default('manual'),
  sourceUrl: z.string().trim().optional(),
  creatorName: z.string().trim().optional(),
  creatorUrl: z.string().trim().optional(),
  sourceAssetId: z.string().optional(),
  thumbnailUrl: z.string().trim().optional(),
  durationSec: z.number().min(0).optional(),
  textContent: z.string().max(100000).optional(),
  transcript: z.string().max(100000).optional(),
  personalNotes: z.string().max(10000).optional().default(''),
  tags: z.array(z.string()).optional().default([]),
  workspaceId: z.string().optional(),
  collectionIds: z.array(z.string()).optional().default([]),
  linkedProjectIds: z.array(z.string()).optional().default([]),
  linkedCampaignIds: z.array(z.string()).optional().default([]),
  linkedProductIds: z.array(z.string()).optional().default([]),
  verifiedMetrics: z
    .object({
      views: z.number().nullable().optional(),
      likes: z.number().nullable().optional(),
      comments: z.number().nullable().optional(),
      publishedAt: z.string().nullable().optional(),
      dataSource: z.enum(['youtube_api', 'manual', 'unavailable']).default('unavailable'),
      lastFetchedAt: z.string().nullable().optional(),
      verificationStatus: z.enum(['verified_api', 'manual', 'unavailable']).default('unavailable'),
    })
    .optional(),
  usageRights: z
    .object({
      status: z.string().default('reference_only'),
      attribution: z.string().optional(),
      notes: z.string().optional(),
    })
    .optional(),
});

export async function GET(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId');
    const wsCheck = await assertWorkspaceAccess(user.userId, workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const wsScope: Record<string, any> =
      workspaceId && workspaceId !== 'all'
        ? {
            $or: [
              { workspaceId },
              { sharedWorkspaceIds: workspaceId },
              { workspaceId: { $exists: false } },
              { workspaceId: null },
              { workspaceId: '' },
            ],
          }
        : {};

    const filter: Record<string, any> = {
      ownerId: ownerFilter,
      archivedAt: null,
      ...wsScope,
    };

    const refType = searchParams.get('referenceType');
    const category = searchParams.get('category');
    const platform = searchParams.get('platform');
    const analysisStatus = searchParams.get('analysisStatus');
    const collectionId = searchParams.get('collectionId');
    const favoritesOnly = searchParams.get('favorites') === 'true';
    const linkedOnly = searchParams.get('linked') === 'true';
    const search = searchParams.get('search');
    const sortBy = searchParams.get('sort') || 'recent';

    if (refType && refType !== 'all') filter.referenceType = refType;
    if (category && category !== 'all') filter.category = category;
    if (platform && platform !== 'all') filter.sourcePlatform = platform;
    if (analysisStatus && analysisStatus !== 'all') filter.analysisStatus = analysisStatus;
    if (collectionId && collectionId !== 'all') filter.collectionIds = collectionId;
    if (favoritesOnly) filter.isFavorite = true;
    if (linkedOnly) filter.linkedProjectIds = { $exists: true, $not: { $size: 0 } };

    if (search && search.trim()) {
      const safe = escapeRegex(search.trim());
      const rx = new RegExp(safe, 'i');
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { title: rx },
            { creatorName: rx },
            { sourceUrl: rx },
            { category: rx },
            { purposes: rx },
            { tags: rx },
            { personalNotes: rx },
            { transcript: rx },
          ],
        },
      ];
    }

    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    if (sortBy === 'updated') sortObj = { updatedAt: -1 };
    else if (sortBy === 'name') sortObj = { title: 1 };
    else if (sortBy === 'most_used') sortObj = { usageCount: -1, createdAt: -1 };
    else if (sortBy === 'views') sortObj = { 'verifiedMetrics.views': -1, createdAt: -1 };

    const isObjId = mongoose.Types.ObjectId.isValid(user.userId);

    const [references, allScopeRefs, collections, workspaces, projects, assets, campaigns, products] =
      await Promise.all([
        Reference.find(filter).sort(sortObj).limit(120).lean(),
        Reference.find({ ownerId: ownerFilter, archivedAt: null, ...wsScope })
          .select('analysisStatus isFavorite linkedProjectIds')
          .lean(),
        ReferenceCollection.find({ ownerId: ownerFilter, archivedAt: null, ...wsScope })
          .sort({ updatedAt: -1 })
          .lean(),
        Workspace.find({ ownerId: ownerFilter, status: 'active' })
          .select('_id name type accentColor')
          .sort({ updatedAt: -1 })
          .lean(),
        Project.find({ ownerId: ownerFilter, status: { $ne: 'archived' } })
          .select('_id title workspaceId outputs')
          .sort({ updatedAt: -1 })
          .limit(60)
          .lean(),
        Asset.find({ ownerId: ownerFilter, deletedAt: null })
          .select('_id name assetType category mimeType sizeBytes durationMs objectKey')
          .sort({ updatedAt: -1 })
          .limit(80)
          .lean(),
        Campaign.find({ availability: 'open' }).select('_id title brand').limit(30).lean(),
        isObjId
          ? UgcProject.find({ userId: new mongoose.Types.ObjectId(user.userId) })
              .select('_id title productInfo.name')
              .limit(30)
              .lean()
          : Promise.resolve([]),
      ]);

    const stats = {
      totalReferences: allScopeRefs.length,
      analyzedReferences: allScopeRefs.filter((r) => r.analysisStatus === 'completed').length,
      pendingAnalysis: allScopeRefs.filter((r) => r.analysisStatus === 'pending' || r.analysisStatus === 'processing').length,
      favoritesCount: allScopeRefs.filter((r) => r.isFavorite).length,
      collectionsCount: collections.length,
      linkedProjectsCount: allScopeRefs.filter((r) => (r.linkedProjectIds?.length || 0) > 0).length,
    };

    return NextResponse.json({
      data: {
        references,
        collections,
        workspaces,
        projects,
        assets,
        campaigns,
        products,
      },
      stats,
    });
  } catch (err: any) {
    console.error('References GET error:', err);
    return NextResponse.json({ error: 'Failed to load Reference Library' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreateReferenceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid reference data' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const wsCheck = await assertWorkspaceAccess(user.userId, data.workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    if (data.referenceType === 'external_url') {
      if (!data.sourceUrl) {
        return NextResponse.json({ error: 'Source URL is required for external references' }, { status: 400 });
      }
      try {
        validateExternalFeedUrl(data.sourceUrl);
      } catch (err: any) {
        return NextResponse.json({ error: err?.message || 'Invalid external URL' }, { status: 400 });
      }
    }

    const created = await Reference.create({
      ownerId: user.userId,
      workspaceId: data.workspaceId && data.workspaceId !== 'all' ? data.workspaceId : undefined,
      title: data.title,
      referenceType: data.referenceType,
      category: data.category,
      purposes: data.purposes,
      description: data.description,
      sourcePlatform: data.sourcePlatform,
      sourceUrl: data.sourceUrl,
      creatorName: data.creatorName,
      creatorUrl: data.creatorUrl,
      sourceAssetId: data.sourceAssetId,
      thumbnailUrl: data.thumbnailUrl,
      durationSec: data.durationSec,
      textContent: data.textContent,
      transcript: data.transcript,
      personalNotes: data.personalNotes,
      tags: data.tags,
      collectionIds: data.collectionIds,
      linkedProjectIds: data.linkedProjectIds,
      linkedCampaignIds: data.linkedCampaignIds,
      linkedProductIds: data.linkedProductIds,
      verifiedMetrics: data.verifiedMetrics
        ? {
            ...data.verifiedMetrics,
            lastFetchedAt: data.verifiedMetrics.lastFetchedAt ? new Date(data.verifiedMetrics.lastFetchedAt) : null,
          }
        : { dataSource: 'unavailable', verificationStatus: 'unavailable' },
      usageRights: data.usageRights || { status: 'reference_only' },
      analysisStatus: 'pending',
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: any) {
    console.error('Create reference error:', err);
    return NextResponse.json({ error: 'Failed to save reference' }, { status: 500 });
  }
}
