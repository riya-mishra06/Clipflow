import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';
import { recomputeAndPersistScenes, validateStoryboardDuration } from '@/lib/storyboardHelper';

export const dynamic = 'force-dynamic';

const AddSceneSchema = z.object({
  duration: z.number().min(1).max(120).default(5),
  purpose: z.string().trim().min(1).max(120).default('New Scene'),
  script: z.string().max(2000).optional().default(''),
  visualDescription: z.string().max(2000).optional().default(''),
  generationPrompt: z.string().max(3000).optional().default(''),
  cameraMovement: z.string().max(120).optional().default('Static'),
  characterReferenceIds: z.array(z.string()).max(10).optional().default([]),
  productReferenceIds: z.array(z.string()).max(10).optional().default([]),
});

export async function GET(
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

    const scenes = await Scene.find({ storyboardId: id, userId: user.userId }).sort({ sceneNumber: 1 });
    return NextResponse.json({ data: scenes });
  } catch (err: any) {
    console.error('List scenes error:', err);
    return NextResponse.json({ error: 'Failed to load scenes' }, { status: 500 });
  }
}

export async function POST(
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

    const body = await req.json().catch(() => ({}));
    const validation = AddSceneSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid scene payload' },
        { status: 400 }
      );
    }

    await connectDB();
    const storyboard = await Storyboard.findOne({ _id: id, userId: user.userId });
    if (!storyboard) {
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    const existingScenes = await Scene.find({ storyboardId: id, userId: user.userId }).sort({ sceneNumber: 1 });
    const v = validation.data;
    const durationCheck = validateStoryboardDuration(
      [...existingScenes.map((s) => s.duration), v.duration],
      storyboard.totalDuration
    );
    if (!durationCheck.valid) {
      return NextResponse.json({ error: durationCheck.error }, { status: 400 });
    }

    const startTime = existingScenes.reduce((acc, s) => acc + s.duration, 0);
    await Scene.create({
      projectId: storyboard.projectId,
      storyboardId: storyboard._id,
      userId: user.userId,
      sceneNumber: existingScenes.length + 1,
      startTime,
      endTime: startTime + v.duration,
      duration: v.duration,
      purpose: v.purpose,
      script: v.script,
      visualDescription: v.visualDescription,
      generationPrompt: v.generationPrompt,
      cameraMovement: v.cameraMovement,
      characterReferenceIds: v.characterReferenceIds,
      productReferenceIds: v.productReferenceIds,
      status: 'PENDING',
      version: 1,
    });

    const { scenes } = await recomputeAndPersistScenes(id);
    return NextResponse.json({ data: scenes }, { status: 201 });
  } catch (err: any) {
    console.error('Add scene error:', err);
    return NextResponse.json({ error: 'Failed to add scene' }, { status: 500 });
  }
}
