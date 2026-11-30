import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Scene } from '@/models/Scene';

export const dynamic = 'force-dynamic';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 });
    }

    await connectDB();
    const scene = await Scene.findOne({ _id: id, userId: user.userId });
    if (!scene) {
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 });
    }

    scene.status = 'APPROVED';
    await scene.save();
    return NextResponse.json({ data: scene });
  } catch (err: any) {
    console.error('Approve scene error:', err);
    return NextResponse.json({ error: 'Failed to approve scene' }, { status: 500 });
  }
}
