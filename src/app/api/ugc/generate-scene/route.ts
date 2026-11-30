import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { UgcProject } from '@/models/UgcProject';
import { Scene } from '@/models/Scene';
import { buildExternalWorkflowPrompts } from '@/lib/ugcHelper';

export const dynamic = 'force-dynamic';

const GenerateSceneSchema = z.object({
  ugcProjectId: z.string().min(1),
  sceneId: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const validation = GenerateSceneSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: 'ugcProjectId and sceneId are required' }, { status: 400 });
    }

    const { ugcProjectId, sceneId } = validation.data;
    if (!mongoose.Types.ObjectId.isValid(ugcProjectId) || !mongoose.Types.ObjectId.isValid(sceneId)) {
      return NextResponse.json({ error: 'UGC project or scene not found' }, { status: 404 });
    }

    await connectDB();
    const [ugc, scene] = await Promise.all([
      UgcProject.findOne({ _id: ugcProjectId, userId: user.userId }),
      Scene.findOne({ _id: sceneId, userId: user.userId }),
    ]);

    if (!ugc || !scene) {
      return NextResponse.json({ error: 'UGC project or scene not found' }, { status: 404 });
    }

    const charSummary = `${ugc.characterProfile.name}, ${ugc.characterProfile.appearance}, wearing ${ugc.characterProfile.wardrobe}`;
    const prodSummary = `${ugc.productInfo.name} (${ugc.category}) ${ugc.productProfile.visualDetails}`;
    const ext = buildExternalWorkflowPrompts({
      sceneNumber: scene.sceneNumber,
      purpose: scene.purpose,
      duration: scene.duration,
      visualDescription: scene.visualDescription || scene.purpose,
      cameraMovement: scene.cameraMovement,
      characterSummary: charSummary,
      productSummary: prodSummary,
    });

    scene.version += 1;
    scene.generationPrompt = `[v${scene.version}]\nGoogle Flow: ${ext.googleFlowPrompt}\n\nAdobe Firefly: ${ext.adobeFireflyPrompt}`;
    await scene.save();

    return NextResponse.json({
      data: scene,
      googleFlowPrompt: ext.googleFlowPrompt,
      adobeFireflyPrompt: ext.adobeFireflyPrompt,
    });
  } catch (err: any) {
    console.error('Generate UGC scene error:', err);
    return NextResponse.json({ error: 'Failed to generate UGC scene prompts' }, { status: 500 });
  }
}
