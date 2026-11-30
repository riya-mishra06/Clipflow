import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';

export const dynamic = 'force-dynamic';

const CAMERA_ROTATION = [
  'Tight push-in',
  'Slow zoom in',
  'Smooth pan left',
  'Close-up macro',
  'Eye-level medium shot',
  'Handheld tracking',
];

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
    const nextVersion = scene.version + 1;
    const nextCam = CAMERA_ROTATION[nextVersion % CAMERA_ROTATION.length];
    const subject = storyboard?.productProfile?.name || storyboard?.title || 'the product';
    const creator = storyboard?.characterProfile?.name || 'Creator';

    scene.version = nextVersion;
    scene.cameraMovement = nextCam;
    scene.generationPrompt = `[v${nextVersion}] ${storyboard?.visualStyle?.aspectRatio || '9:16 Vertical'} ${scene.purpose} shot: ${creator} showcasing ${subject}. Camera: ${nextCam}. Lighting: ${storyboard?.visualStyle?.palette || 'Clean daylight'}.`;
    if (scene.status === 'APPROVED') {
      scene.status = scene.generatedAssetId ? 'READY' : 'PENDING';
    }
    await scene.save();

    return NextResponse.json({ data: scene });
  } catch (err: any) {
    console.error('Regenerate scene error:', err);
    return NextResponse.json({ error: 'Failed to regenerate scene' }, { status: 500 });
  }
}
