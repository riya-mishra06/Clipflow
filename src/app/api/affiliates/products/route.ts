import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { AffiliateItem } from '@/models/AffiliateItem';
import {
  ProductCreateSchema,
  decimalToMinor,
  escapeRegex,
  normalizeProductUrl,
} from '@/lib/affiliateValidation';
import {
  isDuplicateKeyError,
  requireAffiliateAuth,
  serializeProduct,
  verifyOwnedCollections,
  verifyOwnedWorkspace,
} from '@/lib/affiliateServer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(searchParams.get('limit') || '24', 10) || 24));
    const search = (searchParams.get('search') || '').trim();
    const workspaceId = (searchParams.get('workspaceId') || '').trim();
    const category = (searchParams.get('category') || '').trim();
    const source = (searchParams.get('source') || '').trim();
    const commissionModel = (searchParams.get('commissionModel') || '').trim();
    const currency = (searchParams.get('currency') || '').trim();
    const availability = (searchParams.get('availability') || '').trim();
    const workflowStatus = (searchParams.get('workflowStatus') || '').trim();
    const collectionId = (searchParams.get('collectionId') || '').trim();
    const isSaved = searchParams.get('isSaved');
    const includeArchived = searchParams.get('includeArchived') === 'true';
    const sortBy = (searchParams.get('sortBy') || 'updatedAt').trim();

    const query: Record<string, unknown> = { userId: auth.userObjectId };

    if (workspaceId) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
        return NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 });
      }
      query.workspaceId = new mongoose.Types.ObjectId(workspaceId);
    }
    if (category && category !== 'All') query.category = category;
    if (source && source !== 'All') query.affiliateSource = source;
    if (commissionModel && commissionModel !== 'All') query.commissionModel = commissionModel;
    if (currency && currency !== 'All') query.currency = currency;
    if (availability && availability !== 'All') query.availability = availability;

    if (workflowStatus && workflowStatus !== 'All') {
      query.workflowStatus = workflowStatus;
    } else if (!includeArchived) {
      query.workflowStatus = { $ne: 'Archived' };
    }

    if (collectionId && collectionId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(collectionId)) {
        return NextResponse.json({ error: 'Invalid collectionId' }, { status: 400 });
      }
      query.collectionIds = new mongoose.Types.ObjectId(collectionId);
    }

    if (isSaved === 'true') query.isSaved = true;
    if (isSaved === 'false') query.isSaved = false;

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      query.$or = [
        { title: rx },
        { brand: rx },
        { merchant: rx },
        { category: rx },
        { affiliateSource: rx },
        { description: rx },
        { tags: rx },
      ];
    }

    let sortSpec: Record<string, 1 | -1> = { updatedAt: -1, _id: -1 };
    if (sortBy === 'price_asc') sortSpec = { priceMinor: 1, _id: -1 };
    else if (sortBy === 'price_desc') sortSpec = { priceMinor: -1, _id: -1 };
    else if (sortBy === 'commission_rate') sortSpec = { commissionPercent: -1, _id: -1 };

    const accountScope: Record<string, unknown> = { userId: auth.userObjectId };
    if (query.workspaceId) accountScope.workspaceId = query.workspaceId;

    const [total, items, savedCount, readyCount, archivedCount] = await Promise.all([
      AffiliateItem.countDocuments(query),
      AffiliateItem.find(query)
        .sort(sortSpec)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      AffiliateItem.countDocuments({ ...accountScope, isSaved: true, workflowStatus: { $ne: 'Archived' } }),
      AffiliateItem.countDocuments({ ...accountScope, workflowStatus: 'Ready to Promote' }),
      AffiliateItem.countDocuments({ ...accountScope, workflowStatus: 'Archived' }),
    ]);

    return NextResponse.json({
      success: true,
      data: items.map((item) => serializeProduct(item)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        savedCount,
        readyToPromoteCount: readyCount,
        archivedCount,
      },
    });
  } catch (err) {
    console.error('GET /api/affiliates/products error:', err);
    return NextResponse.json({ error: 'Failed to load affiliate products' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => null);
    const parsed = ProductCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid product payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const wsCheck = await verifyOwnedWorkspace(auth.userId, data.workspaceId);
    if (!wsCheck.ok) return wsCheck.response;

    const colCheck = await verifyOwnedCollections(
      auth.userId,
      wsCheck.workspaceObjectId,
      data.collectionIds
    );
    if (!colCheck.ok) return colCheck.response;

    const normalizedProductUrl = normalizeProductUrl(data.productUrl);
    const commCurrency = data.commissionCurrency ?? data.currency;
    const dedupedTags = Array.from(new Set(data.tags.map((t) => t.trim()).filter(Boolean)));

    const created = await AffiliateItem.create({
      userId: auth.userObjectId,
      workspaceId: wsCheck.workspaceObjectId,
      title: data.title,
      brand: data.brand,
      merchant: data.merchant,
      category: data.category,
      description: data.description,
      productUrl: data.productUrl,
      ...(normalizedProductUrl ? { normalizedProductUrl } : {}),
      imageUrl: data.imageUrl,
      affiliateSource: data.affiliateSource,
      affiliateProgram: data.affiliateProgram,
      priceMinor:
        typeof data.price === 'number' ? decimalToMinor(data.price, data.currency) : null,
      originalPriceMinor:
        typeof data.originalPrice === 'number'
          ? decimalToMinor(data.originalPrice, data.currency)
          : null,
      currency: data.currency,
      commissionModel: data.commissionModel,
      commissionPercent: data.commissionPercent ?? null,
      fixedCommissionMinor:
        typeof data.fixedCommission === 'number'
          ? decimalToMinor(data.fixedCommission, commCurrency)
          : null,
      commissionCurrency: commCurrency,
      attributionDays: data.attributionDays ?? null,
      availability: data.availability,
      offerExpiry: data.offerExpiry ? new Date(data.offerExpiry) : null,
      eligibleCountries: data.eligibleCountries,
      promotionalRestrictions: data.promotionalRestrictions,
      workflowStatus: data.workflowStatus,
      priority: data.priority,
      isSaved: data.isSaved,
      collectionIds: colCheck.objectIds,
      tags: dedupedTags,
      notes: data.notes,
      targetAudience: data.targetAudience,
      plannedPlatform: data.plannedPlatform,
      dataOrigin: data.dataOrigin,
      schemaVersion: 1,
    });

    return NextResponse.json(
      { success: true, data: serializeProduct(created) },
      { status: 201 }
    );
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return NextResponse.json(
        { error: 'A product with this normalized product URL already exists in your catalog' },
        { status: 409 }
      );
    }
    console.error('POST /api/affiliates/products error:', err);
    return NextResponse.json({ error: 'Failed to create affiliate product' }, { status: 500 });
  }
}
