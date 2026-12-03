import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { FinancialTransaction } from '@/models/FinancialTransaction';
import {
  BulkTransactionCreateSchema,
  TransactionCreateSchema,
  decimalToMinor,
  escapeRegex,
  minorToDecimal,
  type SupportedCurrency,
} from '@/lib/financeValidation';
import {
  requireFinanceAuth,
  serializeTransaction,
  verifyFinanceRefs,
} from '@/lib/financeServer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(searchParams.get('limit') || '50', 10) || 50));
    const type = (searchParams.get('type') || '').trim();
    const workspaceId = (searchParams.get('workspaceId') || '').trim();
    const currency = (searchParams.get('currency') || '').trim();
    const category = (searchParams.get('category') || '').trim();
    const from = (searchParams.get('from') || '').trim();
    const to = (searchParams.get('to') || '').trim();
    const search = (searchParams.get('search') || '').trim();

    const query: Record<string, unknown> = { userId: auth.userObjectId };
    if (type === 'income' || type === 'expense') query.type = type;
    if (workspaceId) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
        return NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 });
      }
      query.workspaceId = new mongoose.Types.ObjectId(workspaceId);
    }
    if (currency && currency !== 'All') query.currency = currency;
    if (category && category !== 'All') query.category = category;
    if (from || to) {
      const df: Record<string, string> = {};
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) df.$gte = from;
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) df.$lte = to;
      if (Object.keys(df).length > 0) query.transactionDate = df;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ title: rx }, { sourceName: rx }, { category: rx }, { notes: rx }];
    }

    const accountScope: Record<string, unknown> = { userId: auth.userObjectId };
    if (query.workspaceId) accountScope.workspaceId = query.workspaceId;

    const [total, items, currencyAgg] = await Promise.all([
      FinancialTransaction.countDocuments(query),
      FinancialTransaction.find(query)
        .sort({ transactionDate: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      FinancialTransaction.aggregate<{
        _id: { currency: SupportedCurrency; type: 'income' | 'expense' };
        grossMinor: number;
        feesMinor: number;
        count: number;
      }>([
        { $match: accountScope },
        {
          $group: {
            _id: { currency: '$currency', type: '$type' },
            grossMinor: { $sum: '$grossAmountMinor' },
            feesMinor: { $sum: { $ifNull: ['$feesMinor', 0] } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const totalsByCurrency: Record<
      string,
      { incomeGross: number; incomeFees: number; expenseTotal: number; count: number }
    > = {};
    for (const row of currencyAgg) {
      const cur = row._id.currency;
      if (!totalsByCurrency[cur]) {
        totalsByCurrency[cur] = { incomeGross: 0, incomeFees: 0, expenseTotal: 0, count: 0 };
      }
      totalsByCurrency[cur].count += row.count;
      if (row._id.type === 'income') {
        totalsByCurrency[cur].incomeGross = minorToDecimal(row.grossMinor, cur) ?? 0;
        totalsByCurrency[cur].incomeFees = minorToDecimal(row.feesMinor, cur) ?? 0;
      } else {
        totalsByCurrency[cur].expenseTotal = minorToDecimal(row.grossMinor, cur) ?? 0;
      }
    }

    return NextResponse.json({
      success: true,
      data: items.map((i) => serializeTransaction(i)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: { totalsByCurrency },
    });
  } catch (err) {
    console.error('GET /api/finance/transactions error:', err);
    return NextResponse.json({ error: 'Failed to load financial transactions' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => null);
    const isBulk = Boolean(body && typeof body === 'object' && Array.isArray((body as { items?: unknown }).items));

    if (isBulk) {
      const parsedBulk = BulkTransactionCreateSchema.safeParse(body);
      if (!parsedBulk.success) {
        return NextResponse.json(
          { error: parsedBulk.error.issues[0]?.message || 'Invalid bulk transaction payload' },
          { status: 400 }
        );
      }

      const docs = [];
      for (const item of parsedBulk.data.items) {
        const refs = await verifyFinanceRefs(auth.userId, item);
        if (!refs.ok) return refs.response;
        docs.push({
          userId: auth.userObjectId,
          workspaceId: refs.workspaceObjectId,
          type: item.type,
          title: item.title,
          category: item.category,
          sourceName: item.sourceName,
          platform: item.platform,
          projectId: refs.projectObjectId,
          campaignId: refs.campaignObjectId,
          ...(refs.affiliateLogObjectId ? { affiliateLogId: refs.affiliateLogObjectId } : {}),
          affiliateProduct: item.affiliateProduct,
          grossAmountMinor: decimalToMinor(item.grossAmount, item.currency),
          feesMinor: typeof item.fees === 'number' ? decimalToMinor(item.fees, item.currency) : null,
          feesConfirmedZero: item.feesConfirmedZero,
          currency: item.currency,
          transactionDate: item.transactionDate,
          expectedPaymentDate: item.expectedPaymentDate || null,
          receivedDate: item.receivedDate || null,
          paymentStatus: item.paymentStatus,
          externalRef: item.externalRef,
          notes: item.notes,
          isCorrectionOrRefund: item.isCorrectionOrRefund,
          verification: 'User-Reported — Not Externally Verified' as const,
          sourceOrigin: item.sourceOrigin,
          schemaVersion: 1,
        });
      }

      const createdMany = await FinancialTransaction.insertMany(docs);
      return NextResponse.json(
        { success: true, data: createdMany.map((d) => serializeTransaction(d)) },
        { status: 201 }
      );
    }

    const parsed = TransactionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid transaction payload' },
        { status: 400 }
      );
    }

    const item = parsed.data;
    const refs = await verifyFinanceRefs(auth.userId, item);
    if (!refs.ok) return refs.response;

    const created = await FinancialTransaction.create({
      userId: auth.userObjectId,
      workspaceId: refs.workspaceObjectId,
      type: item.type,
      title: item.title,
      category: item.category,
      sourceName: item.sourceName,
      platform: item.platform,
      projectId: refs.projectObjectId,
      campaignId: refs.campaignObjectId,
      ...(refs.affiliateLogObjectId ? { affiliateLogId: refs.affiliateLogObjectId } : {}),
      affiliateProduct: item.affiliateProduct,
      grossAmountMinor: decimalToMinor(item.grossAmount, item.currency),
      feesMinor: typeof item.fees === 'number' ? decimalToMinor(item.fees, item.currency) : null,
      feesConfirmedZero: item.feesConfirmedZero,
      currency: item.currency,
      transactionDate: item.transactionDate,
      expectedPaymentDate: item.expectedPaymentDate || null,
      receivedDate: item.receivedDate || null,
      paymentStatus: item.paymentStatus,
      externalRef: item.externalRef,
      notes: item.notes,
      isCorrectionOrRefund: item.isCorrectionOrRefund,
      verification: 'User-Reported — Not Externally Verified',
      sourceOrigin: item.sourceOrigin,
      schemaVersion: 1,
    });

    return NextResponse.json(
      { success: true, data: serializeTransaction(created) },
      { status: 201 }
    );
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'code' in err && (err as { code?: number }).code === 11000) {
      return NextResponse.json(
        { error: 'This affiliate commission log is already linked to a financial transaction' },
        { status: 409 }
      );
    }
    console.error('POST /api/finance/transactions error:', err);
    return NextResponse.json({ error: 'Failed to create financial transaction' }, { status: 500 });
  }
}
