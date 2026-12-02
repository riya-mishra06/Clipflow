import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { Project } from '@/models/Project';
import { Job } from '@/models/Job';
import { Asset } from '@/models/Asset';
import { SocialAccount } from '@/models/SocialAccount';
import { Submission } from '@/models/Submission';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const OutputSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(160),
  timestamps: z.string().max(80).optional().default(''),
  duration: z.string().max(40).optional().default('30s'),
  aspectRatio: z.string().max(30).default('9:16'),
  hook: z.string().max(500).optional().default(''),
  script: z.string().max(5000).optional().default(''),
  subtitles: z.string().max(5000).optional().default(''),
  thumbnailUrl: z.string().max(500).optional().default(''),
  caption: z.string().max(2200).optional().default(''),
  hashtags: z.string().max(500).optional().default(''),
  editingStatus: z.enum(['pending', 'editing', 'ready']).default('pending'),
  reviewStatus: z.enum(['pending', 'approved', 'changes_requested']).default('pending'),
  exportStatus: z.enum(['not_exported', 'exported']).default('not_exported'),
  publishingStatus: z.enum(['unpublished', 'scheduled', 'published']).default('unpublished'),
  estEarnings: z.string().max(40).optional().default(''),
  createdAt: z.string(),
});

const UpdateProjectSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().max(1000).optional(),
  brief: z.string().max(2000).optional(),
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
      'archived',
      'planned',
      'active',
    ])
    .optional(),
  projectType: z
    .enum(['clipping', 'ai_video', 'ugc', 'affiliate', 'reference', 'manual'])
    .optional(),
  targetPlatform: z.string().max(120).optional(),
  targetAudience: z.string().max(200).optional(),
  contentLanguage: z.string().max(40).optional(),
  aspectRatio: z.string().max(40).optional(),
  targetDuration: z.string().max(40).optional(),
  deadlineDate: z.string().max(40).optional(),
  estPayout: z.string().max(40).optional(),
  conceptHook: z.string().max(1000).optional(),
  scriptNotes: z.string().max(10000).optional(),
  researchNotes: z.string().max(10000).optional(),
  additionalInstructions: z.string().max(2000).optional(),
  sourceUrl: z.string().max(500).optional(),
  referenceIds: z.array(z.string()).optional(),
  linkedAssetIds: z.array(z.string()).optional(),
  outputs: z.array(OutputSchema).optional(),
  tasks: z
    .array(
      z.object({
        id: z.string(),
        label: z.string().min(1).max(200),
        category: z.string().default('Custom'),
        completed: z.boolean(),
      })
    )
    .optional(),
  drafts: z
    .array(
      z.object({
        id: z.string(),
        version: z.string().min(1).max(40),
        filename: z.string().min(1).max(160),
        videoUrl: z.string().max(500).optional().default(''),
        notes: z.string().max(500).optional().default(''),
        status: z.enum(['Ready', 'In Review', 'Approved']).default('Ready'),
        createdAt: z.string(),
      })
    )
    .optional(),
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

    await connectDB();

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const project = await Project.findOne({ _id: id, ownerId: user.userId }).lean();
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const validObjUser = mongoose.Types.ObjectId.isValid(user.userId);
    const [jobs, assets, channels, submissions] = await Promise.all([
      Job.find({ userId: user.userId, projectId: id }).sort({ createdAt: -1 }).limit(15).lean(),
      validObjUser
        ? Asset.find({ ownerId: user.userId, deletedAt: null }).sort({ createdAt: -1 }).limit(30).lean()
        : Promise.resolve([]),
      validObjUser
        ? SocialAccount.find({ ownerId: user.userId }).select('-accessToken -refreshToken').lean()
        : Promise.resolve([]),
      validObjUser
        ? Submission.find({ ownerId: user.userId, projectId: id }).sort({ createdAt: -1 }).lean()
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      data: project,
      related: {
        jobs,
        assets,
        channels,
        submissions,
      },
    });
  } catch (err: unknown) {
    console.error('Fetch project detail error:', err);
    return NextResponse.json({ error: 'Failed to retrieve project details' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    await connectDB();

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const body = await req.json();
    const validation = UpdateProjectSchema.safeParse(body);
    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || 'Invalid project update';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const updated = await Project.findOneAndUpdate(
      { _id: id, ownerId: user.userId },
      { $set: { ...validation.data, lastSavedAt: new Date() } },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: 'Project not found or unauthorized' }, { status: 404 });
    }

    return NextResponse.json({ data: updated });
  } catch (err: unknown) {
    console.error('Update project error:', err);
    return NextResponse.json({ error: 'Failed to update project' }, { status: 500 });
  }
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    await connectDB();

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const source = await Project.findOne({ _id: id, ownerId: user.userId }).lean();
    if (!source) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const { _id, createdAt, updatedAt, ...cloneFields } = source;
    void _id;
    void createdAt;
    void updatedAt;

    const duplicated = await Project.create({
      ...cloneFields,
      title: `${source.title} (Copy)`,
      status: 'draft',
      lastSavedAt: new Date(),
    });

    return NextResponse.json({ data: duplicated }, { status: 201 });
  } catch (err: unknown) {
    console.error('Duplicate project error:', err);
    return NextResponse.json({ error: 'Failed to duplicate project' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    if (searchParams.get('confirm') !== 'true') {
      return NextResponse.json(
        { error: 'Explicit confirmation (?confirm=true) is required to delete a project' },
        { status: 400 }
      );
    }

    await connectDB();

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const deleted = await Project.findOneAndDelete({ _id: id, ownerId: user.userId });
    if (!deleted) {
      return NextResponse.json({ error: 'Project not found or unauthorized' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (err: unknown) {
    console.error('Delete project error:', err);
    return NextResponse.json({ error: 'Failed to delete project' }, { status: 500 });
  }
}
