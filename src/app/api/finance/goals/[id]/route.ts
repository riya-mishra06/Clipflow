import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { FinanceGoal } from '@/models/FinanceGoal';
import {
  GoalPatchSchema,
  decimalToMinor,
  isValidMonetaryValue,
  type SupportedCurrency,
} from '@/lib/financeValidation';
import { requireFinanceAuth, serializeGoal } from '@/lib/financeServer';

export const dynamic = 'force-dynamic';
type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid goal ID' }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = GoalPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid goal update payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'At least one field is required' }, { status: 400 });
    }

    const existing = await FinanceGoal.findOne({ _id: id, userId: auth.userObjectId });
    if (!existing) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }

    const cur = (data.currency ?? existing.currency) as SupportedCurrency;
    const setOps: Record<string, unknown> = {};
    if (data.currency !== undefined) setOps.currency = cur;
    if (data.targetAmount !== undefined) {
      if (!isValidMonetaryValue(data.targetAmount, cur)) {
        return NextResponse.json({ error: `Invalid precision for ${cur}` }, { status: 400 });
      }
      setOps.targetAmountMinor = decimalToMinor(data.targetAmount, cur);
    }
    if (data.currentAmount !== undefined) {
      if (!isValidMonetaryValue(data.currentAmount, cur)) {
        return NextResponse.json({ error: `Invalid precision for ${cur}` }, { status: 400 });
      }
      setOps.currentAmountMinor = decimalToMinor(data.currentAmount, cur);
    }
    for (const k of ['title', 'targetDate', 'status', 'notes'] as const) {
      if (data[k] !== undefined) setOps[k] = data[k];
    }

    const updated = await FinanceGoal.findOneAndUpdate(
      { _id: id, userId: auth.userObjectId },
      { $set: setOps },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: serializeGoal(updated) });
  } catch (err) {
    console.error('PATCH /api/finance/goals/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update goal' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid goal ID' }, { status: 400 });
    }

    const deleted = await FinanceGoal.findOneAndDelete({ _id: id, userId: auth.userObjectId });
    if (!deleted) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/finance/goals/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete goal' }, { status: 500 });
  }
}
