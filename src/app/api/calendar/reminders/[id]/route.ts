import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { CalendarReminder } from '@/models/CalendarReminder';
import { CalendarReminderPatchSchema } from '@/lib/calendarValidation';
import {
  requireCalendarAuth,
  serializeCalendarReminder,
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
      return NextResponse.json({ error: 'Invalid reminder ID' }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = CalendarReminderPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid reminder update payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'At least one field is required' }, { status: 400 });
    }

    const setOps: Record<string, unknown> = {};
    if (data.workspaceId !== undefined) {
      const refCheck = await verifyCalendarReferences(auth.userId, { workspaceId: data.workspaceId });
      if (!refCheck.ok) return refCheck.response;
      setOps.workspaceId = refCheck.workspaceObjectId;
    }

    for (const key of ['title', 'dueDate', 'dueTime', 'module', 'priority', 'completed'] as const) {
      if (data[key] !== undefined) setOps[key] = data[key];
    }

    const updated = await CalendarReminder.findOneAndUpdate(
      { _id: id, userId: auth.userObjectId },
      { $set: setOps },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Reminder not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: serializeCalendarReminder(updated) });
  } catch (err) {
    console.error('PATCH /api/calendar/reminders/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update reminder' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid reminder ID' }, { status: 400 });
    }

    const deleted = await CalendarReminder.findOneAndDelete({
      _id: id,
      userId: auth.userObjectId,
    });
    if (!deleted) {
      return NextResponse.json({ error: 'Reminder not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/calendar/reminders/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete reminder' }, { status: 500 });
  }
}
