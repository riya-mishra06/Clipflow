import { NextResponse } from 'next/server';
import { z } from 'zod';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Project } from '@/models/Project';
import { Workspace } from '@/models/Workspace';
import { getCurrentUser } from '@/lib/auth';
import { escapeRegex } from '@/lib/security';

export const dynamic = 'force-dynamic';

const CreateProjectSchema = z.object({
  title: z.string().trim().min(2, { message: 'Project title must be at least 2 characters' }).max(120),
  workspaceId: z.string().nullable().optional(),
  projectType: z
    .enum(['clipping', 'ai_video', 'ugc', 'affiliate', 'reference', 'manual'])
    .optional()
    .default('manual'),
  campaignId: z.string().optional(),
  campaignTitle: z.string().optional().default(''),
  kind: z.enum(['campaign', 'original', 'practice']).default('original'),
  status: z
    .enum([
      'draft',
      'researching',
      'planning',
      'in_production',
      'editing',
      'in_review',
      'ready_to_export',
      'ready_to_publish',
      'scheduled',
      'published',
      'completed',
      'planned',
      'active',
    ])
    .default('draft'),
  description: z.string().max(1000).optional().default(''),
  brief: z.string().max(2000).optional().default(''),
  sourceType: z.string().max(80).optional().default(''),
  sourceUrl: z.string().max(500).optional().default(''),
  targetPlatform: z.string().default('YouTube & Instagram'),
  targetAudience: z.string().max(200).optional().default(''),
  contentLanguage: z.string().max(40).optional().default('English'),
  aspectRatio: z.string().default('9:16'),
  targetDuration: z.string().default('45 seconds'),
  resolution: z.string().default('1080x1920 (60fps)'),
  expectedOutputsCount: z.number().int().min(1).max(30).optional().default(1),
  conceptHook: z.string().default(''),
  additionalInstructions: z.string().max(2000).optional().default(''),
  estPayout: z.string().default('$0.00'),
  deadlineDays: z.number().default(7),
  deadlineDate: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required', data: [] }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const projectType = searchParams.get('projectType');
    const platform = searchParams.get('platform');
    const workspaceId = searchParams.get('workspaceId');
    const sort = searchParams.get('sort') || 'newest';

    const filter: Record<string, unknown> = {
      ownerId: user.userId,
    };

    if (workspaceId && workspaceId !== 'all') {
      if (mongoose.Types.ObjectId.isValid(workspaceId)) {
        const ws = await Workspace.findOne({ _id: workspaceId, ownerId: user.userId }).select('_id');
        if (!ws) {
          return NextResponse.json({ error: 'Workspace not found or unauthorized', data: [] }, { status: 403 });
        }
      }
      filter.workspaceId = workspaceId;
    }

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (projectType && projectType !== 'all') {
      filter.projectType = projectType;
    }

    if (platform && platform !== 'all') {
      filter.targetPlatform = { $regex: escapeRegex(platform), $options: 'i' };
    }

    if (search && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      filter.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { campaignTitle: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const sortSpec: Record<string, 1 | -1> =
      sort === 'oldest'
        ? { createdAt: 1 }
        : sort === 'updated'
        ? { updatedAt: -1 }
        : sort === 'deadline'
        ? { deadlineDays: 1, createdAt: -1 }
        : { createdAt: -1 };

    const projects = await Project.find(filter).sort(sortSpec).limit(100).lean();
    return NextResponse.json({ data: projects });
  } catch (err: unknown) {
    console.error('Fetch projects error:', err);
    return NextResponse.json(
      { error: 'Failed to retrieve projects from database', data: [] },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required to create a project' }, { status: 401 });
    }

    await connectDB();

    const body = await req.json();
    const validation = CreateProjectSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || 'Invalid project data';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { campaignId, workspaceId, expectedOutputsCount, ...rest } = validation.data;

    if (workspaceId && mongoose.Types.ObjectId.isValid(workspaceId)) {
      const ws = await Workspace.findOne({ _id: workspaceId, ownerId: user.userId }).select('_id');
      if (!ws) {
        return NextResponse.json({ error: 'Invalid or unauthorized workspace' }, { status: 403 });
      }
    }

    // Prevent rapid duplicate project creation
    const recentDuplicate = await Project.findOne({
      ownerId: user.userId,
      title: rest.title,
      workspaceId: workspaceId || null,
      createdAt: { $gte: new Date(Date.now() - 10_000) },
    }).select('_id');

    if (recentDuplicate) {
      return NextResponse.json(
        { error: 'A project with this name was just created. Please avoid duplicate submissions.' },
        { status: 409 }
      );
    }

    const nowIso = new Date().toISOString();
    const initialOutputs = Array.from({ length: expectedOutputsCount }, (_, i) => ({
      id: `out_${Date.now()}_${i + 1}`,
      title:
        rest.projectType === 'clipping'
          ? `Clip ${String(i + 1).padStart(2, '0')}`
          : expectedOutputsCount > 1
          ? `${rest.title} — Part ${String(i + 1).padStart(2, '0')}`
          : `${rest.title} — Main Cut`,
      timestamps: '',
      duration: rest.targetDuration,
      aspectRatio: rest.aspectRatio,
      hook: i === 0 ? rest.conceptHook : '',
      script: '',
      subtitles: '',
      thumbnailUrl: '',
      caption: '',
      hashtags: '',
      editingStatus: 'pending' as const,
      reviewStatus: 'pending' as const,
      exportStatus: 'not_exported' as const,
      publishingStatus: 'unpublished' as const,
      estEarnings: rest.estPayout,
      createdAt: nowIso,
    }));

    const projectData = {
      ...rest,
      expectedOutputsCount,
      outputs: initialOutputs,
      workspaceId: workspaceId || null,
      campaignId: campaignId && mongoose.Types.ObjectId.isValid(campaignId) ? campaignId : undefined,
      ownerId: user.userId,
      lastSavedAt: new Date(),
    };

    const project = await Project.create(projectData);
    return NextResponse.json({ data: project }, { status: 201 });
  } catch (err: unknown) {
    console.error('Create project error:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred while creating project' },
      { status: 500 }
    );
  }
}
