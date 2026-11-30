import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';
import { recomputeAndPersistScenes } from '@/lib/storyboardHelper';

export const dynamic = 'force-dynamic';

const ReorderSchema = z.object({
  sceneIds: z.array(z.string().min(1)).min(1),
});

export async function PATCH(
  req: Request,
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

    const body = await req.json();
    const validation = ReorderSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid reorder payload' },
        { status: 400 }
      );
    }

    await connectDB();
    const storyboard = await Storyboard.findOne({ _id: id, userId: user.userId });
    if (!storyboard) {
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    const existing = await Scene.find({ storyboardId: id, userId: user.userId });
    const existingIds = new Set(existing.map((s) => String(s._id)));
    const { sceneIds } = validation.data;
    if (sceneIds.length !== existing.length || sceneIds.some((sid) => !existingIds.has(sid))) {
      return NextResponse.json(
        { error: 'sceneIds must match all scenes in the storyboard' },
        { status: 400 }
      );
    }

    for (let i = 0; i < sceneIds.length; i++) {
      await Scene.updateOne(
        { _id: sceneIds[i], storyboardId: id, userId: user.userId },
        { $set: { sceneNumber: i + 1 } }
      );
    }

    const { scenes } = await recomputeAndPersistScenes(id);
    return NextResponse.json({ data: scenes });
  } catch (err: any) {
    console.error('Reorder scenes error:', err);
    return NextResponse.json({ error: 'Failed to reorder scenes' }, { status: 500 });
  }
}
