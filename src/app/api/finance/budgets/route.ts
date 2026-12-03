import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { FinanceBudget } from '@/models/FinanceBudget';
import { BudgetCreateSchema, decimalToMinor } from '@/lib/financeValidation';
import { requireFinanceAuth, serializeBudget, verifyFinanceRefs } from '@/lib/financeServer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const workspaceId = (new URL(req.url).searchParams.get('workspaceId') || '').trim();
    const query: Record<string, unknown> = { userId: auth.userObjectId };
    if (workspaceId) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
        return NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 });
      }
      query.workspaceId = new mongoose.Types.ObjectId(workspaceId);
    }

    const budgets = await FinanceBudget.find(query).sort({ createdAt: -1, _id: -1 }).limit(100).lean();
    return NextResponse.json({ success: true, data: budgets.map((b) => serializeBudget(b)) });
  } catch (err) {
    console.error('GET /api/finance/budgets error:', err);
    return NextResponse.json({ error: 'Failed to load budgets' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => null);
    const parsed = BudgetCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid budget payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const refs = await verifyFinanceRefs(auth.userId, { workspaceId: data.workspaceId });
    if (!refs.ok) return refs.response;

    const created = await FinanceBudget.create({
      userId: auth.userObjectId,
      workspaceId: refs.workspaceObjectId,
      name: data.name,
      category: data.category,
      limitMinor: decimalToMinor(data.limitAmount, data.currency),
      currency: data.currency,
      period: data.period,
      alertThresholdPercent: data.alertThresholdPercent,
      notes: data.notes,
      schemaVersion: 1,
    });

    return NextResponse.json({ success: true, data: serializeBudget(created) }, { status: 201 });
  } catch (err) {
    console.error('POST /api/finance/budgets error:', err);
    return NextResponse.json({ error: 'Failed to create budget' }, { status: 500 });
  }
}
