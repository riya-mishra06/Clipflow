import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { AffiliateActivityLog } from '@/models/AffiliateActivityLog';
import {
  RecordCreateSchema,
  decimalToMinor,
  minorToDecimal,
  type SupportedCurrency,
} from '@/lib/affiliateValidation';
import {
  requireAffiliateAuth,
  serializeActivityLog,
  verifyOwnedProductAndLink,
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
    const recordType = (searchParams.get('recordType') || '').trim();
    const workspaceId = (searchParams.get('workspaceId') || '').trim();
    const productId = (searchParams.get('productId') || '').trim();
    const currency = (searchParams.get('currency') || '').trim();
    const from = (searchParams.get('from') || '').trim();
    const to = (searchParams.get('to') || '').trim();

    const query: Record<string, unknown> = { userId: auth.userObjectId };
    if (recordType === 'performance' || recordType === 'commission') {
      query.recordType = recordType;
    }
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
    if (currency && currency !== 'All') query.currency = currency;

    if (from || to) {
      const dateFilter: Record<string, Date> = {};
      if (from && !Number.isNaN(Date.parse(from))) dateFilter.$gte = new Date(from);
      if (to && !Number.isNaN(Date.parse(to))) dateFilter.$lte = new Date(to);
      if (Object.keys(dateFilter).length > 0) query.recordDate = dateFilter;
    }

    const accountScope: Record<string, unknown> = { userId: auth.userObjectId };
    if (query.workspaceId) accountScope.workspaceId = query.workspaceId;

    const [total, records, perfIncrementalAgg, commByCurrencyAgg] = await Promise.all([
      AffiliateActivityLog.countDocuments(query),
      AffiliateActivityLog.find(query)
        .sort({ recordDate: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      // Only sum incremental performance entries (cumulative snapshots are kept distinct)
      AffiliateActivityLog.aggregate<{
        views: number;
        clicks: number;
        conversions: number;
        orders: number;
        returnedOrders: number;
      }>([
        {
          $match: {
            ...accountScope,
            recordType: 'performance',
            reportingMode: 'incremental',
          },
        },
        {
          $group: {
            _id: null,
            views: { $sum: { $ifNull: ['$views', 0] } },
            clicks: { $sum: { $ifNull: ['$clicks', 0] } },
            conversions: { $sum: { $ifNull: ['$conversions', 0] } },
            orders: { $sum: { $ifNull: ['$orders', 0] } },
            returnedOrders: { $sum: { $ifNull: ['$returnedOrders', 0] } },
          },
        },
      ]),
      // Group commissions strictly by currency + status using integer minor units
      AffiliateActivityLog.aggregate<{
        _id: { currency: SupportedCurrency; status: string };
        totalMinor: number;
        count: number;
      }>([
        {
          $match: {
            ...accountScope,
            recordType: 'commission',
          },
        },
        {
          $group: {
            _id: { currency: '$currency', status: '$commissionStatus' },
            totalMinor: { $sum: { $ifNull: ['$commissionAmountMinor', 0] } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const commissionTotalsByCurrency: Record<
      string,
      Record<string, { amount: number | null; count: number }>
    > = {};
    for (const row of commByCurrencyAgg) {
      const cur = row._id.currency;
      const status = row._id.status;
      if (!commissionTotalsByCurrency[cur]) commissionTotalsByCurrency[cur] = {};
      commissionTotalsByCurrency[cur][status] = {
        amount: minorToDecimal(row.totalMinor, cur),
        count: row.count,
      };
    }

    const perfSummary = perfIncrementalAgg[0] || {
      views: 0,
      clicks: 0,
      conversions: 0,
      orders: 0,
      returnedOrders: 0,
    };

    return NextResponse.json({
      success: true,
      data: records.map((r) => serializeActivityLog(r)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        incrementalPerformance: perfSummary,
        commissionTotalsByCurrency,
      },
    });
  } catch (err) {
    console.error('GET /api/affiliates/records error:', err);
    return NextResponse.json({ error: 'Failed to load affiliate records' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => null);
    const parsed = RecordCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid affiliate record payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const wsCheck = await verifyOwnedWorkspace(auth.userId, data.workspaceId);
    if (!wsCheck.ok) return wsCheck.response;

    const refCheck = await verifyOwnedProductAndLink(
      auth.userId,
      wsCheck.workspaceObjectId,
      data.productId,
      data.linkId
    );
    if (!refCheck.ok) return refCheck.response;

    const created = await AffiliateActivityLog.create({
      userId: auth.userObjectId,
      workspaceId: wsCheck.workspaceObjectId,
      productId: refCheck.product ? refCheck.product._id : null,
      linkId: refCheck.link ? refCheck.link._id : null,
      recordType: data.recordType,
      reportingMode: data.recordType === 'performance' ? data.reportingMode : 'incremental',
      recordDate: new Date(data.recordDate),
      periodEndDate: data.periodEndDate ? new Date(data.periodEndDate) : null,
      paymentReceivedDate: data.paymentReceivedDate ? new Date(data.paymentReceivedDate) : null,
      externalReference: data.externalReference,
      productTitleSnapshot:
        data.productTitleSnapshot || refCheck.product?.title || 'Manual Product Entry',
      affiliateSource: data.affiliateSource,
      platform: data.platform,
      views: data.views ?? null,
      clicks: data.clicks ?? null,
      conversions: data.conversions ?? null,
      orders: data.orders ?? null,
      returnedOrders: data.returnedOrders ?? null,
      orderValueMinor:
        typeof data.orderValue === 'number'
          ? decimalToMinor(data.orderValue, data.currency)
          : null,
      commissionAmountMinor:
        typeof data.commissionAmount === 'number'
          ? decimalToMinor(data.commissionAmount, data.currency)
          : null,
      currency: data.currency,
      commissionStatus:
        data.recordType === 'commission' ? data.commissionStatus : 'User-Reported',
      correctionHistory: [],
      dataOrigin: data.recordType === 'commission' ? 'User-Reported' : 'Manually Reported',
      notes: data.notes,
      schemaVersion: 1,
    });

    return NextResponse.json(
      { success: true, data: serializeActivityLog(created) },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/affiliates/records error:', err);
    return NextResponse.json({ error: 'Failed to create affiliate record' }, { status: 500 });
  }
}
