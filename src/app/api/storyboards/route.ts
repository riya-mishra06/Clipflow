import { NextResponse } from 'next/server';
import { z } from 'zod';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Project } from '@/models/Project';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';
import { buildLocalStoryboardPlan } from '@/lib/storyboardHelper';

export const dynamic = 'force-dynamic';

const CreateStoryboardHubSchema = z.object({
  title: z.string().trim().min(2).max(140),
  projectId: z.string().optional(),
  concept: z.string().max(4000).optional().default(''),
  totalDuration: z.number().min(5).max(300).optional().default(30),
  platform: z.string().max(100).optional().default('Instagram Reels & YouTube Shorts'),
  aspectRatio: z.string().max(40).optional().default('9:16 Vertical'),
  autoGenerateScenes: z.boolean().optional().default(true),
  characterProfile: z
    .object({
      name: z.string().max(100).optional().default(''),
      appearance: z.string().max(500).optional().default(''),
      wardrobe: z.string().max(300).optional().default(''),
      voiceTone: z.string().max(200).optional().default(''),
      referenceAssetIds: z.array(z.string()).max(10).optional().default([]),
    })
    .optional(),
  productProfile: z
    .object({
      name: z.string().max(100).optional().default(''),
      category: z.string().max(100).optional().default(''),
      keyBenefits: z.array(z.string().max(200)).max(10).optional().default([]),
      ctaText: z.string().max(300).optional().default(''),
      referenceAssetIds: z.array(z.string()).max(10).optional().default([]),
    })
    .optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required', data: [] }, { status: 401 });
    }

    await connectDB();
    const storyboards = await Storyboard.find({ userId: user.userId })
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    const sbIds = storyboards.map((s) => s._id);
    const sceneCounts = await Scene.aggregate([
      { $match: { storyboardId: { $in: sbIds } } },
      { $group: { _id: '$storyboardId', count: { $sum: 1 }, approved: { $sum: { $cond: [{ $eq: ['$status', 'APPROVED'] }, 1, 0] } } } },
    ]);
    const countMap = new Map(sceneCounts.map((c) => [String(c._id), c]));

    const enriched = storyboards.map((s) => {
      const c = countMap.get(String(s._id));
      return {
        ...s,
        sceneCount: c?.count || 0,
        approvedSceneCount: c?.approved || 0,
      };
    });

    return NextResponse.json({ data: enriched });
  } catch (err: any) {
    console.error('List storyboards error:', err);
    return NextResponse.json({ error: 'Failed to load storyboards', data: [] }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const validation = CreateStoryboardHubSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid storyboard data' },
        { status: 400 }
      );
    }

    const v = validation.data;
    await connectDB();

    let project = null;
    if (v.projectId && mongoose.Types.ObjectId.isValid(v.projectId)) {
      project = await Project.findOne({ _id: v.projectId, ownerId: user.userId });
      if (!project) {
        return NextResponse.json({ error: 'Project not found or unauthorized' }, { status: 404 });
      }
    } else {
      project = await Project.create({
        title: v.title,
        kind: 'original',
        status: 'active',
        ownerId: user.userId,
        targetPlatform: v.platform,
        aspectRatio: v.aspectRatio,
        targetDuration: `${v.totalDuration}s`,
        resolution: '1080x1920',
      });
    }

    const latest = await Storyboard.findOne({ projectId: project._id }).sort({ version: -1 });
    const nextVersion = latest ? latest.version + 1 : 1;

    const plan = v.autoGenerateScenes
      ? buildLocalStoryboardPlan({
          title: v.title,
          concept: v.concept,
          totalDuration: v.totalDuration,
          platform: v.platform,
          productName: v.productProfile?.name,
          characterName: v.characterProfile?.name,
        })
      : null;

    const storyboard = await Storyboard.create({
      userId: user.userId,
      projectId: project._id,
      title: v.title,
      concept: v.concept,
      script: plan?.script || '',
      hook: plan?.hook || '',
      cta: plan?.cta || v.productProfile?.ctaText || '',
      totalDuration: v.totalDuration,
      visualStyle: {
        aspectRatio: v.aspectRatio,
        tone: 'High Retention / Authentic UGC',
        palette: 'Clean Natural Daylight',
        pacing: 'Fast Cut (2-5s beats)',
      },
      characterProfile: v.characterProfile || {
        name: '',
        appearance: '',
        wardrobe: '',
        voiceTone: '',
        referenceAssetIds: [],
      },
      productProfile: v.productProfile || {
        name: '',
        category: '',
        keyBenefits: [],
        ctaText: '',
        referenceAssetIds: [],
      },
      version: nextVersion,
      approvalStatus: 'DRAFT',
      sourceMode: plan ? 'rule_based' : 'manual',
    });

    const createdScenes = plan
      ? await Scene.insertMany(
          plan.scenes.map((sc) => ({
            projectId: project._id,
            storyboardId: storyboard._id,
            userId: user.userId,
            sceneNumber: sc.sceneNumber,
            startTime: sc.startTime,
            endTime: sc.endTime,
            duration: sc.duration,
            purpose: sc.purpose,
            script: sc.script,
            visualDescription: sc.visualDescription,
            generationPrompt: sc.generationPrompt,
            cameraMovement: sc.cameraMovement,
            characterReferenceIds: v.characterProfile?.referenceAssetIds || [],
            productReferenceIds: v.productProfile?.referenceAssetIds || [],
            status: 'PENDING',
            version: 1,
          }))
        )
      : [];

    return NextResponse.json({ data: storyboard, scenes: createdScenes }, { status: 201 });
  } catch (err: any) {
    console.error('Create storyboard error:', err);
    return NextResponse.json({ error: 'Failed to create storyboard' }, { status: 500 });
  }
}
