import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';
import { recomputeAndPersistScenes, validateStoryboardDuration } from '@/lib/storyboardHelper';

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

    const storyboard = await Storyboard.findOne({ _id: scene.storyboardId, userId: user.userId });
    if (!storyboard) {
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    const siblings = await Scene.find({ storyboardId: scene.storyboardId, userId: user.userId }).sort({
      sceneNumber: 1,
    });
    const check = validateStoryboardDuration(
      [...siblings.map((s) => s.duration), scene.duration],
      storyboard.totalDuration
    );
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    await Scene.create({
      projectId: scene.projectId,
      storyboardId: scene.storyboardId,
      userId: scene.userId,
      sceneNumber: scene.sceneNumber + 0.5,
      startTime: scene.endTime,
      endTime: scene.endTime + scene.duration,
      duration: scene.duration,
      purpose: `${scene.purpose} (Copy)`,
      script: scene.script,
      visualDescription: scene.visualDescription,
      generationPrompt: scene.generationPrompt,
      cameraMovement: scene.cameraMovement,
      characterReferenceIds: scene.characterReferenceIds,
      productReferenceIds: scene.productReferenceIds,
      generatedAssetId: scene.generatedAssetId || null,
      voiceoverAssetId: scene.voiceoverAssetId || null,
      motionGraphics: scene.motionGraphics,
      transition: scene.transition,
      status: 'PENDING',
      version: 1,
    });

    const { scenes } = await recomputeAndPersistScenes(String(scene.storyboardId));
    return NextResponse.json({ data: scenes }, { status: 201 });
  } catch (err: any) {
    console.error('Duplicate scene error:', err);
    return NextResponse.json({ error: 'Failed to duplicate scene' }, { status: 500 });
  }
}
