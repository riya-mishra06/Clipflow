import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';
import { validateStoryboardDuration } from '@/lib/storyboardHelper';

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
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    await connectDB();
    const storyboard = await Storyboard.findOne({ _id: id, userId: user.userId });
    if (!storyboard) {
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    const scenes = await Scene.find({ storyboardId: id, userId: user.userId });
    if (scenes.length === 0) {
      return NextResponse.json(
        { error: 'Add at least one scene before approving the storyboard.' },
        { status: 400 }
      );
    }

    const check = validateStoryboardDuration(
      scenes.map((s) => s.duration),
      storyboard.totalDuration
    );
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    storyboard.approvalStatus = 'APPROVED';
    await storyboard.save();

    return NextResponse.json({ data: storyboard });
  } catch (err: any) {
    console.error('Approve storyboard error:', err);
    return NextResponse.json({ error: 'Failed to approve storyboard' }, { status: 500 });
  }
}
