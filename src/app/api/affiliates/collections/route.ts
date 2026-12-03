import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { AffiliateCollection } from '@/models/AffiliateCollection';
import { AffiliateItem } from '@/models/AffiliateItem';
import { CollectionCreateSchema, normalizeCollectionName } from '@/lib/affiliateValidation';
import {
  isDuplicateKeyError,
  requireAffiliateAuth,
  serializeCollection,
  verifyOwnedWorkspace,
} from '@/lib/affiliateServer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const workspaceId = (new URL(req.url).searchParams.get('workspaceId') || '').trim();
    const query: Record<string, unknown> = { userId: auth.userObjectId };
    if (workspaceId) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
        return NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 });
      }
      query.$or = [
        { workspaceId: new mongoose.Types.ObjectId(workspaceId) },
        { workspaceId: null },
      ];
    }

    const [collections, countsAgg] = await Promise.all([
      AffiliateCollection.find(query).sort({ name: 1, _id: -1 }).lean(),
      AffiliateItem.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
        {
          $match: {
            userId: auth.userObjectId,
            workflowStatus: { $ne: 'Archived' },
            collectionIds: { $exists: true, $ne: [] },
          },
        },
        { $unwind: '$collectionIds' },
        { $group: { _id: '$collectionIds', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(countsAgg.map((c) => [String(c._id), c.count]));
    return NextResponse.json({
      success: true,
      data: collections.map((col) => serializeCollection(col, countMap.get(String(col._id)) || 0)),
    });
  } catch (err) {
    console.error('GET /api/affiliates/collections error:', err);
    return NextResponse.json({ error: 'Failed to load affiliate collections' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => null);
    const parsed = CollectionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid collection payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const wsCheck = await verifyOwnedWorkspace(auth.userId, data.workspaceId);
    if (!wsCheck.ok) return wsCheck.response;

    const normalizedName = normalizeCollectionName(data.name);
    const created = await AffiliateCollection.create({
      userId: auth.userObjectId,
      workspaceId: wsCheck.workspaceObjectId,
      name: data.name.trim(),
      normalizedName,
      description: data.description,
      schemaVersion: 1,
    });

    return NextResponse.json(
      { success: true, data: serializeCollection(created, 0) },
      { status: 201 }
    );
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return NextResponse.json(
        { error: 'A collection with this name already exists in this workspace' },
        { status: 409 }
      );
    }
    console.error('POST /api/affiliates/collections error:', err);
    return NextResponse.json({ error: 'Failed to create collection' }, { status: 500 });
  }
}
