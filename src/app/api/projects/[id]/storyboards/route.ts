import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Project } from '@/models/Project';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';
import { buildLocalStoryboardPlan } from '@/lib/storyboardHelper';

export const dynamic = 'force-dynamic';

const CreateProjectStoryboardSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  concept: z.string().max(4000).optional().default(''),
  totalDuration: z.number().min(5).max(300).optional().default(30),
  autoGenerateScenes: z.boolean().optional().default(true),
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
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    await connectDB();
    const project = await Project.findOne({ _id: id, ownerId: user.userId });
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const storyboards = await Storyboard.find({ projectId: id, userId: user.userId }).sort({ version: -1 });
    return NextResponse.json({ data: storyboards, project });
  } catch (err: any) {
    console.error('Get project storyboards error:', err);
    return NextResponse.json({ error: 'Failed to load project storyboards' }, { status: 500 });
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
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const validation = CreateProjectStoryboardSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid storyboard payload' },
        { status: 400 }
      );
    }

    await connectDB();
    const project = await Project.findOne({ _id: id, ownerId: user.userId });
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const latest = await Storyboard.findOne({ projectId: id }).sort({ version: -1 });
    const nextVersion = latest ? latest.version + 1 : 1;
    const v = validation.data;
    const title = v.title || `${project.title} Storyboard v${nextVersion}`;

    const plan = v.autoGenerateScenes
      ? buildLocalStoryboardPlan({
          title,
          concept: v.concept || project.brief || '',
          totalDuration: v.totalDuration,
          platform: project.targetPlatform,
        })
      : null;

    const storyboard = await Storyboard.create({
      userId: user.userId,
      projectId: project._id,
      title,
      concept: v.concept || project.brief || '',
      script: plan?.script || '',
      hook: plan?.hook || project.conceptHook || '',
      cta: plan?.cta || '',
      totalDuration: v.totalDuration,
      visualStyle: {
        aspectRatio: project.aspectRatio || '9:16 Vertical',
        tone: 'High Retention / Authentic UGC',
        palette: 'Clean Natural Daylight',
        pacing: 'Fast Cut (2-5s beats)',
      },
      version: nextVersion,
      approvalStatus: 'DRAFT',
      sourceMode: plan ? 'rule_based' : 'manual',
    });

    const scenes = plan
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
            status: 'PENDING',
            version: 1,
          }))
        )
      : [];

    return NextResponse.json({ data: storyboard, scenes }, { status: 201 });
  } catch (err: any) {
    console.error('Create project storyboard error:', err);
    return NextResponse.json({ error: 'Failed to create storyboard' }, { status: 500 });
  }
}
