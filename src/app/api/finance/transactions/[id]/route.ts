import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { FinancialTransaction } from '@/models/FinancialTransaction';
import {
  TransactionPatchSchema,
  decimalToMinor,
  isValidMonetaryValue,
  type SupportedCurrency,
} from '@/lib/financeValidation';
import { requireFinanceAuth, serializeTransaction } from '@/lib/financeServer';

export const dynamic = 'force-dynamic';
type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid transaction ID' }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = TransactionPatchSchema.safeParse(body);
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

    const existing = await FinancialTransaction.findOne({ _id: id, userId: auth.userObjectId });
    if (!existing) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    const cur = (data.currency ?? existing.currency) as SupportedCurrency;
    const setOps: Record<string, unknown> = {};
    if (data.currency !== undefined) setOps.currency = cur;
    if (data.grossAmount !== undefined) {
      if (!isValidMonetaryValue(data.grossAmount, cur)) {
        return NextResponse.json({ error: `Invalid precision for ${cur}` }, { status: 400 });
      }
      setOps.grossAmountMinor = decimalToMinor(data.grossAmount, cur);
    }
    if (data.fees !== undefined) {
      if (typeof data.fees === 'number' && !isValidMonetaryValue(data.fees, cur)) {
        return NextResponse.json({ error: `Invalid fee precision for ${cur}` }, { status: 400 });
      }
      setOps.feesMinor = typeof data.fees === 'number' ? decimalToMinor(data.fees, cur) : null;
    }

    for (const k of [
      'title',
      'category',
      'sourceName',
      'platform',
      'affiliateProduct',
      'feesConfirmedZero',
      'transactionDate',
      'expectedPaymentDate',
      'receivedDate',
      'paymentStatus',
      'externalRef',
      'notes',
      'isCorrectionOrRefund',
    ] as const) {
      if (data[k] !== undefined) setOps[k] = data[k];
    }

    const updated = await FinancialTransaction.findOneAndUpdate(
      { _id: id, userId: auth.userObjectId },
      { $set: setOps },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: serializeTransaction(updated) });
  } catch (err) {
    console.error('PATCH /api/finance/transactions/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update transaction' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid transaction ID' }, { status: 400 });
    }

    const deleted = await FinancialTransaction.findOneAndDelete({
      _id: id,
      userId: auth.userObjectId,
    });
    if (!deleted) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/finance/transactions/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete transaction' }, { status: 500 });
  }
}
