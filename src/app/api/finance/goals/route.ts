import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { FinanceGoal } from '@/models/FinanceGoal';
import { GoalCreateSchema, decimalToMinor } from '@/lib/financeValidation';
import { requireFinanceAuth, serializeGoal, verifyFinanceRefs } from '@/lib/financeServer';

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

    const goals = await FinanceGoal.find(query).sort({ createdAt: -1, _id: -1 }).limit(100).lean();
    return NextResponse.json({ success: true, data: goals.map((g) => serializeGoal(g)) });
  } catch (err) {
    console.error('GET /api/finance/goals error:', err);
    return NextResponse.json({ error: 'Failed to load goals' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => null);
    const parsed = GoalCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid goal payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const refs = await verifyFinanceRefs(auth.userId, { workspaceId: data.workspaceId });
    if (!refs.ok) return refs.response;

    const created = await FinanceGoal.create({
      userId: auth.userObjectId,
      workspaceId: refs.workspaceObjectId,
      title: data.title,
      targetAmountMinor: decimalToMinor(data.targetAmount, data.currency),
      currentAmountMinor: decimalToMinor(data.currentAmount, data.currency),
      currency: data.currency,
      targetDate: data.targetDate || null,
      status: data.status,
      notes: data.notes,
      schemaVersion: 1,
    });

    return NextResponse.json({ success: true, data: serializeGoal(created) }, { status: 201 });
  } catch (err) {
    console.error('POST /api/finance/goals error:', err);
    return NextResponse.json({ error: 'Failed to create goal' }, { status: 500 });
  }
}
