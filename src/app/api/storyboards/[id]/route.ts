import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';
import { Job } from '@/models/Job';
import { validateStoryboardDuration } from '@/lib/storyboardHelper';

export const dynamic = 'force-dynamic';

const PatchStoryboardSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  concept: z.string().max(4000).optional(),
  script: z.string().max(12000).optional(),
  hook: z.string().max(500).optional(),
  cta: z.string().max(500).optional(),
  totalDuration: z.number().min(5).max(300).optional(),
  visualStyle: z
    .object({
      aspectRatio: z.string().max(40).optional(),
      tone: z.string().max(120).optional(),
      palette: z.string().max(120).optional(),
      pacing: z.string().max(120).optional(),
    })
    .optional(),
  characterProfile: z
    .object({
      name: z.string().max(100).optional(),
      appearance: z.string().max(500).optional(),
      wardrobe: z.string().max(300).optional(),
      voiceTone: z.string().max(200).optional(),
      referenceAssetIds: z.array(z.string()).max(10).optional(),
    })
    .optional(),
  productProfile: z
    .object({
      name: z.string().max(100).optional(),
      category: z.string().max(100).optional(),
      keyBenefits: z.array(z.string().max(200)).max(10).optional(),
      ctaText: z.string().max(300).optional(),
      referenceAssetIds: z.array(z.string()).max(10).optional(),
    })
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

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    await connectDB();
    const storyboard = await Storyboard.findOne({ _id: id, userId: user.userId });
    if (!storyboard) {
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    const [scenes, versions, renderJob] = await Promise.all([
      Scene.find({ storyboardId: id, userId: user.userId }).sort({ sceneNumber: 1 }),
      Storyboard.find({ projectId: storyboard.projectId, userId: user.userId })
        .select('_id version approvalStatus title createdAt')
        .sort({ version: -1 }),
      storyboard.renderJobId && mongoose.Types.ObjectId.isValid(storyboard.renderJobId)
        ? Job.findOne({ _id: storyboard.renderJobId, userId: user.userId })
        : Promise.resolve(null),
    ]);

    return NextResponse.json({ data: storyboard, scenes, versions, renderJob });
  } catch (err: any) {
    console.error('Get storyboard error:', err);
    return NextResponse.json({ error: 'Failed to load storyboard' }, { status: 500 });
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

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    const body = await req.json();
    const validation = PatchStoryboardSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid storyboard update' },
        { status: 400 }
      );
    }

    await connectDB();
    const storyboard = await Storyboard.findOne({ _id: id, userId: user.userId });
    if (!storyboard) {
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    const v = validation.data;
    if (typeof v.totalDuration === 'number') {
      const scenes = await Scene.find({ storyboardId: id });
      const check = validateStoryboardDuration(
        scenes.map((s) => s.duration),
        v.totalDuration
      );
      if (!check.valid) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      storyboard.totalDuration = v.totalDuration;
    }

    if (v.title !== undefined) storyboard.title = v.title;
    if (v.concept !== undefined) storyboard.concept = v.concept;
    if (v.script !== undefined) storyboard.script = v.script;
    if (v.hook !== undefined) storyboard.hook = v.hook;
    if (v.cta !== undefined) storyboard.cta = v.cta;
    if (v.visualStyle) {
      storyboard.visualStyle = { ...storyboard.visualStyle, ...v.visualStyle };
    }
    if (v.characterProfile) {
      storyboard.characterProfile = { ...storyboard.characterProfile, ...v.characterProfile };
    }
    if (v.productProfile) {
      storyboard.productProfile = { ...storyboard.productProfile, ...v.productProfile };
    }

    await storyboard.save();
    return NextResponse.json({ data: storyboard });
  } catch (err: any) {
    console.error('Patch storyboard error:', err);
    return NextResponse.json({ error: 'Failed to update storyboard' }, { status: 500 });
  }
}

export async function DELETE(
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

    if (storyboard.approvalStatus === 'APPROVED') {
      return NextResponse.json(
        { error: 'Approved storyboards cannot be deleted directly. Duplicate a new draft version instead.' },
        { status: 409 }
      );
    }

    await Scene.deleteMany({ storyboardId: id, userId: user.userId });
    await Storyboard.deleteOne({ _id: id, userId: user.userId });

    return NextResponse.json({ deleted: true, id });
  } catch (err: any) {
    console.error('Delete storyboard error:', err);
    return NextResponse.json({ error: 'Failed to delete storyboard' }, { status: 500 });
  }
}
