import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { ContentPlan } from '@/models/ContentPlan';
import { ContentPlanPatchSchema } from '@/lib/calendarValidation';
import {
  requireCalendarAuth,
  serializeContentPlan,
  verifyCalendarReferences,
} from '@/lib/calendarServer';

export const dynamic = 'force-dynamic';

type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid plan ID' }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = ContentPlanPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid plan update payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'At least one field is required' }, { status: 400 });
    }

    const refCheck = await verifyCalendarReferences(auth.userId, {
      workspaceId: data.workspaceId,
      projectId: data.projectId,
      campaignId: data.campaignId,
      productId: data.productId,
    });
    if (!refCheck.ok) return refCheck.response;

    const setOps: Record<string, unknown> = {};
    if (data.workspaceId !== undefined) setOps.workspaceId = refCheck.workspaceObjectId;
    if (data.projectId !== undefined) setOps.projectId = refCheck.projectObjectId;
    if (data.campaignId !== undefined) setOps.campaignId = refCheck.campaignObjectId;
    if (data.productId !== undefined) setOps.productId = refCheck.productObjectId;

    for (const key of [
      'title',
      'category',
      'format',
      'platform',
      'targetDate',
      'status',
      'priority',
      'notes',
    ] as const) {
      if (data[key] !== undefined) setOps[key] = data[key];
    }

    const updated = await ContentPlan.findOneAndUpdate(
      { _id: id, userId: auth.userObjectId },
      { $set: setOps },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Content plan not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: serializeContentPlan(updated) });
  } catch (err) {
    console.error('PATCH /api/calendar/plans/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update content plan' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid plan ID' }, { status: 400 });
    }

    const deleted = await ContentPlan.findOneAndDelete({
      _id: id,
      userId: auth.userObjectId,
    });
    if (!deleted) {
      return NextResponse.json({ error: 'Content plan not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/calendar/plans/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete content plan' }, { status: 500 });
  }
}
