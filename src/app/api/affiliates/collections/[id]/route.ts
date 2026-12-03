import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { AffiliateCollection } from '@/models/AffiliateCollection';
import { AffiliateItem } from '@/models/AffiliateItem';
import { CollectionPatchSchema, normalizeCollectionName } from '@/lib/affiliateValidation';
import {
  isDuplicateKeyError,
  requireAffiliateAuth,
  serializeCollection,
} from '@/lib/affiliateServer';

export const dynamic = 'force-dynamic';

type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid collection ID' }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = CollectionPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid collection update payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'At least one field is required' }, { status: 400 });
    }

    const setOps: Record<string, unknown> = {};
    if (data.name !== undefined) {
      setOps.name = data.name.trim();
      setOps.normalizedName = normalizeCollectionName(data.name);
    }
    if (data.description !== undefined) setOps.description = data.description;

    const updated = await AffiliateCollection.findOneAndUpdate(
      { _id: id, userId: auth.userObjectId },
      { $set: setOps },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }

    const productCount = await AffiliateItem.countDocuments({
      userId: auth.userObjectId,
      collectionIds: updated._id,
      workflowStatus: { $ne: 'Archived' },
    });

    return NextResponse.json({
      success: true,
      data: serializeCollection(updated, productCount),
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return NextResponse.json(
        { error: 'A collection with this name already exists in this workspace' },
        { status: 409 }
      );
    }
    console.error('PATCH /api/affiliates/collections/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update collection' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid collection ID' }, { status: 400 });
    }

    const existing = await AffiliateCollection.findOne({ _id: id, userId: auth.userObjectId });
    if (!existing) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }

    // Remove collection association from products without deleting products
    await AffiliateItem.updateMany(
      { userId: auth.userObjectId, collectionIds: existing._id },
      { $pull: { collectionIds: existing._id } }
    );
    await AffiliateCollection.deleteOne({ _id: existing._id, userId: auth.userObjectId });

    return NextResponse.json({ success: true, deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/affiliates/collections/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete collection' }, { status: 500 });
  }
}
