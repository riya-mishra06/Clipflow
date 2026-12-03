import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { ContentPlan } from '@/models/ContentPlan';
import { ContentPlanCreateSchema } from '@/lib/calendarValidation';
import {
  requireCalendarAuth,
  serializeContentPlan,
  verifyCalendarReferences,
} from '@/lib/calendarServer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const workspaceId = (searchParams.get('workspaceId') || '').trim();
    const status = (searchParams.get('status') || '').trim();

    const query: Record<string, unknown> = { userId: auth.userObjectId };
    if (workspaceId) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
        return NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 });
      }
      query.workspaceId = new mongoose.Types.ObjectId(workspaceId);
    }
    if (status && status !== 'All') query.status = status;

    const plans = await ContentPlan.find(query)
      .sort({ targetDate: 1, _id: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      success: true,
      data: plans.map((p) => serializeContentPlan(p)),
    });
  } catch (err) {
    console.error('GET /api/calendar/plans error:', err);
    return NextResponse.json({ error: 'Failed to load content plans' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => null);
    const parsed = ContentPlanCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid content plan payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const refCheck = await verifyCalendarReferences(auth.userId, data);
    if (!refCheck.ok) return refCheck.response;

    const created = await ContentPlan.create({
      userId: auth.userObjectId,
      workspaceId: refCheck.workspaceObjectId,
      title: data.title,
      category: data.category,
      format: data.format,
      platform: data.platform,
      targetDate: data.targetDate,
      status: data.status,
      priority: data.priority,
      projectId: refCheck.projectObjectId,
      campaignId: refCheck.campaignObjectId,
      productId: refCheck.productObjectId,
      notes: data.notes,
      schemaVersion: 1,
    });

    return NextResponse.json(
      { success: true, data: serializeContentPlan(created) },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/calendar/plans error:', err);
    return NextResponse.json({ error: 'Failed to create content plan' }, { status: 500 });
  }
}
