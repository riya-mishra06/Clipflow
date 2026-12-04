import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Notification } from '@/models/Notification';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 20) || 20));
    const skip = (page - 1) * limit;

    await connectDB();

    const [items, total, unreadCount] = await Promise.all([
      Notification.find({ ownerId: user.userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-__v')
        .lean(),
      Notification.countDocuments({ ownerId: user.userId }),
      Notification.countDocuments({ ownerId: user.userId, isRead: false }),
    ]);

    return NextResponse.json({
      data: items,
      unreadCount,
      pagination: { page, limit, total, hasMore: skip + items.length < total },
    });
  } catch (err) {
    console.error('List notifications error:', err);
    return NextResponse.json({ error: 'Failed to list notifications' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    await connectDB();

    if (typeof body.dedupeKey === 'string' && body.dedupeKey.trim()) {
      const existing = await Notification.findOne({
        ownerId: user.userId,
        dedupeKey: body.dedupeKey.trim(),
      }).lean();
      if (existing) {
        return NextResponse.json({ data: existing, deduplicated: true }, { status: 200 });
      }
    }

    const created = await Notification.create({
      ownerId: user.userId,
      type: body.type,
      title: body.title,
      message: body.message,
      dedupeKey: typeof body.dedupeKey === 'string' && body.dedupeKey.trim() ? body.dedupeKey.trim() : undefined,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: unknown) {
    if ((err as { name?: string })?.name === 'ValidationError') {
      return NextResponse.json({ error: 'Invalid notification payload' }, { status: 400 });
    }
    console.error('Create notification error:', err);
    return NextResponse.json({ error: 'Failed to create notification' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    if (body?.action !== 'mark_all_read') {
      return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
    }

    await connectDB();
    await Notification.updateMany(
      { ownerId: user.userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    return NextResponse.json({ success: true, unreadCount: 0 });
  } catch (err) {
    console.error('Mark all notifications read error:', err);
    return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 });
  }
}
