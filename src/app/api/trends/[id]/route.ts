import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Reference } from '@/models/Reference';

export const dynamic = 'force-dynamic';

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
      return NextResponse.json({ error: 'Trend not found' }, { status: 404 });
    }

    await connectDB();
    const deleted = await Reference.findOneAndDelete({
      _id: id,
      ownerId: user.userId,
      tags: 'trend-watchlist',
    }).lean();

    if (!deleted) {
      return NextResponse.json({ error: 'Trend not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Delete trend error:', err);
    return NextResponse.json({ error: 'Failed to delete trend' }, { status: 500 });
  }
}
