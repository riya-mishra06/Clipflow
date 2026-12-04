import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { AnalyticsSnapshot } from '@/models/AnalyticsSnapshot';
import { SocialAccount } from '@/models/SocialAccount';
import { Workspace } from '@/models/Workspace';
import { Project } from '@/models/Project';
import { Campaign } from '@/models/Campaign';
import { AffiliateLink } from '@/models/AffiliateLink';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const filter: Record<string, unknown> = { ownerId: user.userId };

    const platform = searchParams.get('platform')?.trim().toLowerCase();
    if (platform) filter.platform = platform;

    const scope = searchParams.get('scope')?.trim();
    if (scope) filter.scope = scope;

    const granularity = searchParams.get('granularity')?.trim();
    if (granularity) filter.granularity = granularity;

    for (const key of ['socialAccountId', 'workspaceId', 'projectId', 'campaignId', 'affiliateLinkId']) {
      const val = searchParams.get(key);
      if (val) {
        if (!mongoose.Types.ObjectId.isValid(val)) {
          return NextResponse.json({ error: `Invalid ${key}` }, { status: 400 });
        }
        filter[key] = new mongoose.Types.ObjectId(val);
      }
    }

    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    if (startDate || endDate) {
      const dateFilter: Record<string, Date> = {};
      if (startDate) dateFilter.$gte = new Date(startDate);
      if (endDate) dateFilter.$lte = new Date(endDate);
      filter.periodStart = dateFilter;
    }

    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') || 50) || 50));
    const skip = (page - 1) * limit;

    await connectDB();

    const [items, total] = await Promise.all([
      AnalyticsSnapshot.find(filter)
        .sort({ periodStart: -1 })
        .skip(skip)
        .limit(limit)
        .select('-__v')
        .lean(),
      AnalyticsSnapshot.countDocuments(filter),
    ]);

    return NextResponse.json({
      data: items,
      pagination: { page, limit, total, hasMore: skip + items.length < total },
    });
  } catch (err) {
    console.error('List analytics snapshots error:', err);
    return NextResponse.json({ error: 'Failed to retrieve analytics' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    await connectDB();

    const platform = typeof body.platform === 'string' ? body.platform.trim().toLowerCase() : '';
    if (!platform) {
      return NextResponse.json({ error: 'platform is required' }, { status: 400 });
    }

    if ((body.scope === 'account' || body.scope === 'content') && !body.socialAccountId) {
      return NextResponse.json({ error: `${body.scope} scope requires socialAccountId` }, { status: 400 });
    }
    if (body.scope === 'content' && !body.externalContentId) {
      return NextResponse.json({ error: 'content scope requires externalContentId' }, { status: 400 });
    }
    if (body.scope === 'campaign' && !body.campaignId) {
      return NextResponse.json({ error: 'campaign scope requires campaignId' }, { status: 400 });
    }
    if (body.scope === 'affiliate' && !body.affiliateLinkId) {
      return NextResponse.json({ error: 'affiliate scope requires affiliateLinkId' }, { status: 400 });
    }

    let socialAccountId: mongoose.Types.ObjectId | null = null;
    if (body.socialAccountId) {
      if (!mongoose.Types.ObjectId.isValid(String(body.socialAccountId))) {
        return NextResponse.json({ error: 'Invalid socialAccountId' }, { status: 400 });
      }
      const acc = await SocialAccount.findOne({ _id: body.socialAccountId, ownerId: user.userId })
        .select('_id platform')
        .lean();
      if (!acc) {
        return NextResponse.json({ error: 'SocialAccount not found or unauthorized' }, { status: 404 });
      }
      if (acc.platform.toLowerCase() !== platform) {
        return NextResponse.json({ error: 'Platform does not match linked SocialAccount' }, { status: 400 });
      }
      socialAccountId = new mongoose.Types.ObjectId(String(body.socialAccountId));
    }

    const validateOwnedRef = async <T>(
      rawId: unknown,
      ModelRef: mongoose.Model<T>,
      label: string
    ) => {
      if (!rawId) return null;
      if (!mongoose.Types.ObjectId.isValid(String(rawId))) {
        throw new Error(`Invalid ${label}`);
      }
      const doc = await ModelRef.findOne({ _id: rawId, ownerId: user.userId }).select('_id').lean();
      if (!doc) {
        throw new Error(`${label} not found or unauthorized`);
      }
      return new mongoose.Types.ObjectId(String(rawId));
    };

    let workspaceId: mongoose.Types.ObjectId | null = null;
    let projectId: mongoose.Types.ObjectId | null = null;
    let campaignId: mongoose.Types.ObjectId | null = null;
    let affiliateLinkId: mongoose.Types.ObjectId | null = null;
    try {
      workspaceId = await validateOwnedRef(body.workspaceId, Workspace, 'workspaceId');
      projectId = await validateOwnedRef(body.projectId, Project, 'projectId');
      if (body.campaignId) {
        if (!mongoose.Types.ObjectId.isValid(String(body.campaignId))) {
          throw new Error('Invalid campaignId');
        }
        const camp = await Campaign.findOne({
          _id: body.campaignId,
          $or: [{ ownerId: user.userId }, { ownerId: { $exists: false } }, { ownerId: null }],
        })
          .select('_id')
          .lean();
        if (!camp) throw new Error('campaignId not found or unauthorized');
        campaignId = new mongoose.Types.ObjectId(String(body.campaignId));
      }
      affiliateLinkId = await validateOwnedRef(body.affiliateLinkId, AffiliateLink, 'affiliateLinkId');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Invalid reference';
      return NextResponse.json({ error: msg }, { status: msg.includes('Invalid') ? 400 : 404 });
    }

    const periodStart = new Date(body.periodStart);
    const periodEnd = new Date(body.periodEnd);
    if (Number.isNaN(periodStart.getTime()) || Number.isNaN(periodEnd.getTime())) {
      return NextResponse.json({ error: 'Valid periodStart and periodEnd are required' }, { status: 400 });
    }

    // Prevent clients from falsely marking manual imports as official_api
    const source = 'manual_import';

    const matchKey: Record<string, unknown> = {
      ownerId: user.userId,
      scope: body.scope,
      granularity: body.granularity,
      periodStart,
      metricType: body.metricType,
    };
    if (socialAccountId) {
      matchKey.socialAccountId = socialAccountId;
      matchKey.externalContentId = body.externalContentId || null;
    } else if (body.scope === 'campaign') {
      matchKey.campaignId = campaignId;
      matchKey.platform = platform;
    } else if (body.scope === 'affiliate') {
      matchKey.affiliateLinkId = affiliateLinkId;
      matchKey.platform = platform;
    }

    const existing = await AnalyticsSnapshot.findOne(matchKey);
    if (existing && existing.source === 'official_api') {
      return NextResponse.json(
        { error: 'Cannot overwrite verified official_api snapshot with manual_import' },
        { status: 409 }
      );
    }

    const payload = {
      ownerId: user.userId,
      workspaceId,
      socialAccountId,
      projectId,
      campaignId,
      affiliateLinkId,
      platform,
      scope: body.scope,
      externalContentId: body.externalContentId || null,
      granularity: body.granularity,
      periodStart,
      periodEnd,
      reportingTimezone: body.reportingTimezone || 'UTC',
      metricType: body.metricType,
      source,
      collectedAt: new Date(),
      metrics: body.metrics || {},
      reportedRevenue: {
        amountMinorUnits: body.reportedRevenue?.amountMinorUnits ?? null,
        currency: body.reportedRevenue?.currency ?? null,
        revenueSource: body.reportedRevenue?.revenueSource ?? null,
        confirmedReceived: false,
      },
      platformExtras: body.platformExtras,
    };

    let doc;
    if (existing) {
      Object.assign(existing, payload);
      doc = await existing.save();
    } else {
      doc = await AnalyticsSnapshot.create(payload);
    }

    return NextResponse.json({ data: doc }, { status: existing ? 200 : 201 });
  } catch (err: unknown) {
    if ((err as { name?: string })?.name === 'ValidationError' || err instanceof Error) {
      const msg = err instanceof Error ? err.message : 'Invalid analytics snapshot';
      if (msg.includes('required') || msg.includes('periodEnd') || (err as { name?: string })?.name === 'ValidationError') {
        return NextResponse.json({ error: msg }, { status: 400 });
      }
    }
    console.error('Create analytics snapshot error:', err);
    return NextResponse.json({ error: 'Failed to store analytics snapshot' }, { status: 500 });
  }
}
