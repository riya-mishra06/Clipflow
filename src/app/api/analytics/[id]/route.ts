import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { AnalyticsSnapshot } from '@/models/AnalyticsSnapshot';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Snapshot not found' }, { status: 404 });
    }

    await connectDB();
    const doc = await AnalyticsSnapshot.findOne({ _id: id, ownerId: user.userId }).select('-__v').lean();
    if (!doc) {
      return NextResponse.json({ error: 'Snapshot not found' }, { status: 404 });
    }

    return NextResponse.json({ data: doc });
  } catch (err) {
    console.error('Get analytics snapshot error:', err);
    return NextResponse.json({ error: 'Failed to retrieve snapshot' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Snapshot not found' }, { status: 404 });
    }

    await connectDB();
    const deleted = await AnalyticsSnapshot.findOneAndDelete({ _id: id, ownerId: user.userId }).lean();
    if (!deleted) {
      return NextResponse.json({ error: 'Snapshot not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Delete analytics snapshot error:', err);
    return NextResponse.json({ error: 'Failed to delete snapshot' }, { status: 500 });
  }
}
