import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { FinanceSubscription } from '@/models/FinanceSubscription';
import {
  SubscriptionPatchSchema,
  decimalToMinor,
  isValidMonetaryValue,
  type SupportedCurrency,
} from '@/lib/financeValidation';
import { requireFinanceAuth, serializeSubscription } from '@/lib/financeServer';

export const dynamic = 'force-dynamic';
type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid subscription ID' }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = SubscriptionPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid subscription update payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'At least one field is required' }, { status: 400 });
    }

    const existing = await FinanceSubscription.findOne({ _id: id, userId: auth.userObjectId });
    if (!existing) {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 });
    }

    const cur = (data.currency ?? existing.currency) as SupportedCurrency;
    const setOps: Record<string, unknown> = {};
    if (data.currency !== undefined) setOps.currency = cur;
    if (data.amount !== undefined) {
      if (!isValidMonetaryValue(data.amount, cur)) {
        return NextResponse.json({ error: `Invalid precision for ${cur}` }, { status: 400 });
      }
      setOps.amountMinor = decimalToMinor(data.amount, cur);
    }
    for (const k of ['name', 'vendor', 'category', 'billingCycle', 'nextRenewalDate', 'status', 'notes'] as const) {
      if (data[k] !== undefined) setOps[k] = data[k];
    }

    const updated = await FinanceSubscription.findOneAndUpdate(
      { _id: id, userId: auth.userObjectId },
      { $set: setOps },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: serializeSubscription(updated) });
  } catch (err) {
    console.error('PATCH /api/finance/subscriptions/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update subscription' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid subscription ID' }, { status: 400 });
    }

    const deleted = await FinanceSubscription.findOneAndDelete({ _id: id, userId: auth.userObjectId });
    if (!deleted) {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/finance/subscriptions/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete subscription' }, { status: 500 });
  }
}
