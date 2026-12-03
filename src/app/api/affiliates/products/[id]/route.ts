import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { AffiliateItem } from '@/models/AffiliateItem';
import { AffiliateLink } from '@/models/AffiliateLink';
import { AffiliateActivityLog } from '@/models/AffiliateActivityLog';
import {
  ProductPatchSchema,
  decimalToMinor,
  normalizeProductUrl,
  type SupportedCurrency,
} from '@/lib/affiliateValidation';
import {
  isDuplicateKeyError,
  requireAffiliateAuth,
  serializeProduct,
  verifyOwnedCollections,
  verifyOwnedWorkspace,
} from '@/lib/affiliateServer';

export const dynamic = 'force-dynamic';

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    const item = await AffiliateItem.findOne({ _id: id, userId: auth.userObjectId }).lean();
    if (!item) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const [linksCount, recordsCount] = await Promise.all([
      AffiliateLink.countDocuments({ userId: auth.userObjectId, productId: item._id }),
      AffiliateActivityLog.countDocuments({ userId: auth.userObjectId, productId: item._id }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        ...serializeProduct(item),
        linksCount,
        recordsCount,
      },
    });
  } catch (err) {
    console.error('GET /api/affiliates/products/[id] error:', err);
    return NextResponse.json({ error: 'Failed to load product' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = ProductPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'At least one field is required' }, { status: 400 });
    }

    const existing = await AffiliateItem.findOne({ _id: id, userId: auth.userObjectId });
    if (!existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    let nextWorkspaceObjectId = existing.workspaceId;
    if (data.workspaceId !== undefined) {
      const wsCheck = await verifyOwnedWorkspace(auth.userId, data.workspaceId);
      if (!wsCheck.ok) return wsCheck.response;
      nextWorkspaceObjectId = wsCheck.workspaceObjectId;
    }

    const setOps: Record<string, unknown> = {};
    const unsetOps: Record<string, unknown> = {};

    if (data.workspaceId !== undefined) setOps.workspaceId = nextWorkspaceObjectId;
    if (data.collectionIds !== undefined) {
      const colCheck = await verifyOwnedCollections(
        auth.userId,
        nextWorkspaceObjectId,
        data.collectionIds
      );
      if (!colCheck.ok) return colCheck.response;
      setOps.collectionIds = colCheck.objectIds;
    }

    const effectiveCurrency = (data.currency ?? existing.currency) as SupportedCurrency;
    const effectiveCommCurrency = (data.commissionCurrency ??
      existing.commissionCurrency ??
      effectiveCurrency) as SupportedCurrency;

    if (data.title !== undefined) setOps.title = data.title;
    if (data.brand !== undefined) setOps.brand = data.brand;
    if (data.merchant !== undefined) setOps.merchant = data.merchant;
    if (data.category !== undefined) setOps.category = data.category;
    if (data.description !== undefined) setOps.description = data.description;
    if (data.imageUrl !== undefined) setOps.imageUrl = data.imageUrl;
    if (data.affiliateSource !== undefined) setOps.affiliateSource = data.affiliateSource;
    if (data.affiliateProgram !== undefined) setOps.affiliateProgram = data.affiliateProgram;
    if (data.currency !== undefined) setOps.currency = data.currency;
    if (data.commissionCurrency !== undefined) setOps.commissionCurrency = data.commissionCurrency;
    if (data.commissionModel !== undefined) setOps.commissionModel = data.commissionModel;
    if (data.commissionPercent !== undefined) setOps.commissionPercent = data.commissionPercent;
    if (data.attributionDays !== undefined) setOps.attributionDays = data.attributionDays;
    if (data.availability !== undefined) setOps.availability = data.availability;
    if (data.eligibleCountries !== undefined) setOps.eligibleCountries = data.eligibleCountries;
    if (data.promotionalRestrictions !== undefined) {
      setOps.promotionalRestrictions = data.promotionalRestrictions;
    }
    if (data.workflowStatus !== undefined) setOps.workflowStatus = data.workflowStatus;
    if (data.priority !== undefined) setOps.priority = data.priority;
    if (data.isSaved !== undefined) setOps.isSaved = data.isSaved;
    if (data.notes !== undefined) setOps.notes = data.notes;
    if (data.targetAudience !== undefined) setOps.targetAudience = data.targetAudience;
    if (data.plannedPlatform !== undefined) setOps.plannedPlatform = data.plannedPlatform;
    if (data.tags !== undefined) {
      setOps.tags = Array.from(new Set(data.tags.map((t) => t.trim()).filter(Boolean)));
    }
    if (data.offerExpiry !== undefined) {
      setOps.offerExpiry = data.offerExpiry ? new Date(data.offerExpiry) : null;
    }
    if (data.price !== undefined) {
      setOps.priceMinor =
        typeof data.price === 'number' ? decimalToMinor(data.price, effectiveCurrency) : null;
    }
    if (data.originalPrice !== undefined) {
      setOps.originalPriceMinor =
        typeof data.originalPrice === 'number'
          ? decimalToMinor(data.originalPrice, effectiveCurrency)
          : null;
    }
    if (data.fixedCommission !== undefined) {
      setOps.fixedCommissionMinor =
        typeof data.fixedCommission === 'number'
          ? decimalToMinor(data.fixedCommission, effectiveCommCurrency)
          : null;
    }
    if (data.productUrl !== undefined) {
      setOps.productUrl = data.productUrl;
      const norm = normalizeProductUrl(data.productUrl);
      if (norm) setOps.normalizedProductUrl = norm;
      else unsetOps.normalizedProductUrl = 1;
    }

    const updateDoc: Record<string, unknown> = { $set: setOps };
    if (Object.keys(unsetOps).length > 0) updateDoc.$unset = unsetOps;

    const updated = await AffiliateItem.findOneAndUpdate(
      { _id: id, userId: auth.userObjectId },
      updateDoc,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: serializeProduct(updated) });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return NextResponse.json(
        { error: 'Another product with this normalized product URL already exists' },
        { status: 409 }
      );
    }
    console.error('PATCH /api/affiliates/products/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    const existing = await AffiliateItem.findOne({ _id: id, userId: auth.userObjectId });
    if (!existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const mode = new URL(req.url).searchParams.get('mode');
    if (mode === 'hard') {
      const [linksCount, logsCount] = await Promise.all([
        AffiliateLink.countDocuments({ userId: auth.userObjectId, productId: existing._id }),
        AffiliateActivityLog.countDocuments({ userId: auth.userObjectId, productId: existing._id }),
      ]);
      if (linksCount > 0 || logsCount > 0) {
        return NextResponse.json(
          {
            error:
              'Cannot permanently delete a product with linked affiliate URLs or activity records. Archive it instead to preserve history.',
          },
          { status: 409 }
        );
      }
      await AffiliateItem.deleteOne({ _id: existing._id, userId: auth.userObjectId });
      return NextResponse.json({ success: true, archived: false, deleted: true, id });
    }

    const archived = await AffiliateItem.findOneAndUpdate(
      { _id: existing._id, userId: auth.userObjectId },
      { $set: { workflowStatus: 'Archived' } },
      { new: true }
    );

    return NextResponse.json({
      success: true,
      archived: true,
      deleted: false,
      data: archived ? serializeProduct(archived) : null,
    });
  } catch (err) {
    console.error('DELETE /api/affiliates/products/[id] error:', err);
    return NextResponse.json({ error: 'Failed to archive product' }, { status: 500 });
  }
}
