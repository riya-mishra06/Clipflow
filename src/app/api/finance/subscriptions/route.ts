import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { FinanceSubscription } from '@/models/FinanceSubscription';
import { SubscriptionCreateSchema, decimalToMinor } from '@/lib/financeValidation';
import { requireFinanceAuth, serializeSubscription, verifyFinanceRefs } from '@/lib/financeServer';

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

    const subs = await FinanceSubscription.find(query).sort({ createdAt: -1, _id: -1 }).limit(100).lean();
    return NextResponse.json({ success: true, data: subs.map((s) => serializeSubscription(s)) });
  } catch (err) {
    console.error('GET /api/finance/subscriptions error:', err);
    return NextResponse.json({ error: 'Failed to load subscriptions' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireFinanceAuth();
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => null);
    const parsed = SubscriptionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid subscription payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const refs = await verifyFinanceRefs(auth.userId, { workspaceId: data.workspaceId });
    if (!refs.ok) return refs.response;

    const created = await FinanceSubscription.create({
      userId: auth.userObjectId,
      workspaceId: refs.workspaceObjectId,
      name: data.name,
      vendor: data.vendor,
      category: data.category,
      amountMinor: decimalToMinor(data.amount, data.currency),
      currency: data.currency,
      billingCycle: data.billingCycle,
      nextRenewalDate: data.nextRenewalDate || null,
      status: data.status,
      notes: data.notes,
      schemaVersion: 1,
    });

    return NextResponse.json({ success: true, data: serializeSubscription(created) }, { status: 201 });
  } catch (err) {
    console.error('POST /api/finance/subscriptions error:', err);
    return NextResponse.json({ error: 'Failed to create subscription' }, { status: 500 });
  }
}
