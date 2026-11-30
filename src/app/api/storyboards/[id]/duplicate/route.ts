import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Storyboard } from '@/models/Storyboard';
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
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    await connectDB();
    const source = await Storyboard.findOne({ _id: id, userId: user.userId });
    if (!source) {
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    const latest = await Storyboard.findOne({ projectId: source.projectId }).sort({ version: -1 });
    const nextVersion = (latest?.version || source.version) + 1;

    const cloned = await Storyboard.create({
      userId: source.userId,
      workspaceId: source.workspaceId || null,
      projectId: source.projectId,
      title: source.title,
      concept: source.concept,
      script: source.script,
      hook: source.hook,
      cta: source.cta,
      totalDuration: source.totalDuration,
      visualStyle: source.visualStyle,
      characterProfile: source.characterProfile,
      productProfile: source.productProfile,
      version: nextVersion,
      approvalStatus: 'DRAFT',
      sourceMode: source.sourceMode,
    });

    const sourceScenes = await Scene.find({ storyboardId: source._id, userId: user.userId }).sort({
      sceneNumber: 1,
    });
    const clonedScenes = sourceScenes.length
      ? await Scene.insertMany(
          sourceScenes.map((s) => ({
            projectId: s.projectId,
            storyboardId: cloned._id,
            userId: s.userId,
            workspaceId: s.workspaceId || null,
            sceneNumber: s.sceneNumber,
            startTime: s.startTime,
            endTime: s.endTime,
            duration: s.duration,
            purpose: s.purpose,
            script: s.script,
            visualDescription: s.visualDescription,
            generationPrompt: s.generationPrompt,
            cameraMovement: s.cameraMovement,
            characterReferenceIds: s.characterReferenceIds,
            productReferenceIds: s.productReferenceIds,
            generatedAssetId: s.generatedAssetId || null,
            voiceoverAssetId: s.voiceoverAssetId || null,
            motionGraphics: s.motionGraphics,
            transition: s.transition,
            status: 'PENDING',
            version: 1,
          }))
        )
      : [];

    return NextResponse.json({ data: cloned, scenes: clonedScenes }, { status: 201 });
  } catch (err: any) {
    console.error('Duplicate storyboard error:', err);
    return NextResponse.json({ error: 'Failed to create storyboard version' }, { status: 500 });
  }
}
