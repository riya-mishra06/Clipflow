import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { UgcProject } from '@/models/UgcProject';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';
import { buildLocalStoryboardPlan } from '@/lib/storyboardHelper';
import { buildExternalWorkflowPrompts, buildLocalUgcConcept } from '@/lib/ugcHelper';

export const dynamic = 'force-dynamic';

const GenerateConceptSchema = z.object({
  ugcProjectId: z.string().min(1),
  totalDuration: z.number().min(10).max(120).optional().default(30),
  syncStoryboard: z.boolean().optional().default(true),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const validation = GenerateConceptSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid concept request' },
        { status: 400 }
      );
    }

    const { ugcProjectId, totalDuration, syncStoryboard } = validation.data;
    if (!mongoose.Types.ObjectId.isValid(ugcProjectId)) {
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    await connectDB();
    const ugc = await UgcProject.findOne({ _id: ugcProjectId, userId: user.userId });
    if (!ugc) {
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    const concept = buildLocalUgcConcept({
      productName: ugc.productInfo.name || ugc.title,
      category: ugc.category,
      description: ugc.productInfo.description,
      audience: ugc.audience.targetDemographic,
      tone: ugc.audience.tone,
      platform: ugc.audience.platform,
      characterName: ugc.characterProfile.name,
    });
    ugc.concept = concept;
    ugc.status = 'CONCEPT_READY';

    let storyboard = null;
    let scenes: any[] = [];

    if (syncStoryboard) {
      const plan = buildLocalStoryboardPlan({
        title: `${ugc.productInfo.name || ugc.title} UGC Storyboard`,
        concept: ugc.productInfo.description || concept.angle,
        totalDuration,
        platform: ugc.audience.platform,
        productName: ugc.productInfo.name || ugc.title,
        characterName: ugc.characterProfile.name,
      });

      const latestSb = await Storyboard.findOne({ projectId: ugc.projectId }).sort({ version: -1 });
      const nextVersion = latestSb ? latestSb.version + 1 : 1;

      storyboard = await Storyboard.create({
        userId: user.userId,
        projectId: ugc.projectId,
        title: `${ugc.productInfo.name || ugc.title} UGC Storyboard`,
        concept: concept.angle,
        script: concept.script,
        hook: concept.hook,
        cta: concept.cta,
        totalDuration,
        characterProfile: {
          name: ugc.characterProfile.name,
          appearance: ugc.characterProfile.appearance,
          wardrobe: ugc.characterProfile.wardrobe,
          voiceTone: ugc.characterProfile.voiceTone,
          referenceAssetIds: ugc.characterProfile.referenceAssetIds || [],
        },
        productProfile: {
          name: ugc.productProfile.name || ugc.productInfo.name,
          category: ugc.category,
          keyBenefits: ugc.productInfo.keyBenefits || [],
          ctaText: concept.cta,
          referenceAssetIds: ugc.productInfo.referenceImageIds || [],
        },
        version: nextVersion,
        approvalStatus: 'DRAFT',
        sourceMode: 'rule_based',
      });

      const charSummary = `${ugc.characterProfile.name}, ${ugc.characterProfile.appearance}, wearing ${ugc.characterProfile.wardrobe}`;
      const prodSummary = `${ugc.productInfo.name} (${ugc.category}) ${ugc.productProfile.visualDetails}`;

      scenes = await Scene.insertMany(
        plan.scenes.map((sc) => {
          const extPrompts = buildExternalWorkflowPrompts({
            sceneNumber: sc.sceneNumber,
            purpose: sc.purpose,
            duration: sc.duration,
            visualDescription: sc.visualDescription,
            cameraMovement: sc.cameraMovement,
            characterSummary: charSummary,
            productSummary: prodSummary,
          });
          return {
            projectId: ugc.projectId,
            storyboardId: storyboard!._id,
            userId: user.userId,
            sceneNumber: sc.sceneNumber,
            startTime: sc.startTime,
            endTime: sc.endTime,
            duration: sc.duration,
            purpose: sc.purpose,
            script: sc.script,
            visualDescription: sc.visualDescription,
            generationPrompt: `Google Flow: ${extPrompts.googleFlowPrompt}\n\nAdobe Firefly: ${extPrompts.adobeFireflyPrompt}`,
            cameraMovement: sc.cameraMovement,
            characterReferenceIds: ugc.characterProfile.referenceAssetIds || [],
            productReferenceIds: ugc.productInfo.referenceImageIds || [],
            status: 'PENDING',
            version: 1,
          };
        })
      );

      ugc.storyboardId = storyboard._id;
      ugc.status = 'STORYBOARD_READY';
    }

    await ugc.save();
    return NextResponse.json({ data: ugc, storyboard, scenes }, { status: 201 });
  } catch (err: any) {
    console.error('Generate UGC concept error:', err);
    return NextResponse.json({ error: 'Failed to generate UGC concept' }, { status: 500 });
  }
}
