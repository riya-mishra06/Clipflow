import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { CalendarReminder } from '@/models/CalendarReminder';
import { CalendarReminderCreateSchema } from '@/lib/calendarValidation';
import {
  requireCalendarAuth,
  serializeCalendarReminder,
  verifyCalendarReferences,
} from '@/lib/calendarServer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const workspaceId = (searchParams.get('workspaceId') || '').trim();

    const query: Record<string, unknown> = { userId: auth.userObjectId };
    if (workspaceId) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
        return NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 });
      }
      query.workspaceId = new mongoose.Types.ObjectId(workspaceId);
    }

    const reminders = await CalendarReminder.find(query)
      .sort({ completed: 1, dueDate: 1, dueTime: 1, _id: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({
      success: true,
      data: reminders.map((r) => serializeCalendarReminder(r)),
    });
  } catch (err) {
    console.error('GET /api/calendar/reminders error:', err);
    return NextResponse.json({ error: 'Failed to load reminders' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => null);
    const parsed = CalendarReminderCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid reminder payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const refCheck = await verifyCalendarReferences(auth.userId, { workspaceId: data.workspaceId });
    if (!refCheck.ok) return refCheck.response;

    const created = await CalendarReminder.create({
      userId: auth.userObjectId,
      workspaceId: refCheck.workspaceObjectId,
      title: data.title,
      dueDate: data.dueDate,
      dueTime: data.dueTime,
      module: data.module,
      priority: data.priority,
      completed: data.completed,
      schemaVersion: 1,
    });

    return NextResponse.json(
      { success: true, data: serializeCalendarReminder(created) },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/calendar/reminders error:', err);
    return NextResponse.json({ error: 'Failed to create reminder' }, { status: 500 });
  }
}
