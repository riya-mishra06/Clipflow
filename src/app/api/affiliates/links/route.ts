import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { AffiliateLink } from '@/models/AffiliateLink';
import { AffiliateItem } from '@/models/AffiliateItem';
import { LinkCreateSchema, escapeRegex } from '@/lib/affiliateValidation';
import {
  isDuplicateKeyError,
  requireAffiliateAuth,
  serializeLink,
  verifyOwnedProductAndLink,
  verifyOwnedProject,
  verifyOwnedWorkspace,
} from '@/lib/affiliateServer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(searchParams.get('limit') || '30', 10) || 30));
    const workspaceId = (searchParams.get('workspaceId') || '').trim();
    const productId = (searchParams.get('productId') || '').trim();
    const status = (searchParams.get('status') || '').trim();
    const platform = (searchParams.get('platform') || '').trim();
    const search = (searchParams.get('search') || '').trim();

    const query: Record<string, unknown> = { userId: auth.userObjectId };
    if (workspaceId) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
        return NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 });
      }
      query.workspaceId = new mongoose.Types.ObjectId(workspaceId);
    }
    if (productId) {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return NextResponse.json({ error: 'Invalid productId' }, { status: 400 });
      }
      query.productId = new mongoose.Types.ObjectId(productId);
    }
    if (status && status !== 'All') query.status = status;
    if (platform && platform !== 'All') query.platform = platform;
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ nickname: rx }, { affiliateSource: rx }, { merchant: rx }, { trackingId: rx }];
    }

    const [total, links] = await Promise.all([
      AffiliateLink.countDocuments(query),
      AffiliateLink.find(query)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    const productIds = Array.from(
      new Set(links.map((l) => (l.productId ? String(l.productId) : '')).filter(Boolean))
    );
    const products =
      productIds.length > 0
        ? await AffiliateItem.find({ _id: { $in: productIds }, userId: auth.userObjectId })
            .select('_id title')
            .lean()
        : [];
    const titleMap = new Map(products.map((p) => [String(p._id), p.title]));

    return NextResponse.json({
      success: true,
      data: links.map((l) =>
        serializeLink(l, l.productId ? titleMap.get(String(l.productId)) || '' : '')
      ),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error('GET /api/affiliates/links error:', err);
    return NextResponse.json({ error: 'Failed to load affiliate links' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => null);
    const parsed = LinkCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid affiliate link payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const wsCheck = await verifyOwnedWorkspace(auth.userId, data.workspaceId);
    if (!wsCheck.ok) return wsCheck.response;

    const prodCheck = await verifyOwnedProductAndLink(
      auth.userId,
      wsCheck.workspaceObjectId,
      data.productId,
      null
    );
    if (!prodCheck.ok) return prodCheck.response;

    const projCheck = await verifyOwnedProject(
      auth.userId,
      wsCheck.workspaceObjectId,
      data.projectId
    );
    if (!projCheck.ok) return projCheck.response;

    const created = await AffiliateLink.create({
      userId: auth.userObjectId,
      workspaceId: wsCheck.workspaceObjectId,
      productId: prodCheck.product ? prodCheck.product._id : null,
      projectId: projCheck.projectObjectId,
      nickname: data.nickname,
      affiliateSource: data.affiliateSource,
      merchant: data.merchant || prodCheck.product?.merchant || '',
      originalUrl: data.originalUrl || prodCheck.product?.productUrl || '',
      trackingUrl: data.trackingUrl,
      trackingId: data.trackingId,
      platform: data.platform,
      status: data.status,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      verificationState: 'User-Entered (Unverified)',
      notes: data.notes,
      schemaVersion: 1,
    });

    return NextResponse.json(
      {
        success: true,
        data: serializeLink(created, prodCheck.product?.title || ''),
      },
      { status: 201 }
    );
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return NextResponse.json(
        { error: 'This exact affiliate tracking URL is already saved in your account' },
        { status: 409 }
      );
    }
    console.error('POST /api/affiliates/links error:', err);
    return NextResponse.json({ error: 'Failed to create affiliate link' }, { status: 500 });
  }
}
