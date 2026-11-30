import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { UgcProject, UGC_CATEGORIES } from '@/models/UgcProject';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';
import { Job } from '@/models/Job';

export const dynamic = 'force-dynamic';

const PatchUgcSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  category: z.enum(UGC_CATEGORIES).optional(),
  productInfo: z
    .object({
      name: z.string().max(120).optional(),
      brand: z.string().max(100).optional(),
      description: z.string().max(4000).optional(),
      price: z.string().max(60).optional(),
      keyBenefits: z.array(z.string().max(200)).max(10).optional(),
      productUrl: z.string().max(1000).optional(),
      referenceImageIds: z.array(z.string()).max(15).optional(),
    })
    .optional(),
  audience: z
    .object({
      targetDemographic: z.string().max(200).optional(),
      painPoints: z.array(z.string().max(200)).max(10).optional(),
      tone: z.string().max(150).optional(),
      platform: z.string().max(100).optional(),
    })
    .optional(),
  characterProfile: z
    .object({
      name: z.string().max(100).optional(),
      ageRange: z.string().max(50).optional(),
      appearance: z.string().max(500).optional(),
      wardrobe: z.string().max(300).optional(),
      voiceTone: z.string().max(200).optional(),
      referenceAssetIds: z.array(z.string()).max(10).optional(),
    })
    .optional(),
  productProfile: z
    .object({
      name: z.string().max(120).optional(),
      category: z.string().max(100).optional(),
      visualDetails: z.string().max(500).optional(),
      packagingNotes: z.string().max(500).optional(),
      referenceAssetIds: z.array(z.string()).max(15).optional(),
    })
    .optional(),
  captionsConfig: z
    .object({
      enabled: z.boolean().optional(),
      fontSize: z.number().min(12).max(36).optional(),
      primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      position: z.enum(['bottom', 'center', 'top']).optional(),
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
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    await connectDB();
    const ugc = await UgcProject.findOne({ _id: id, userId: user.userId });
    if (!ugc) {
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    const [storyboard, scenes, renderJob] = await Promise.all([
      ugc.storyboardId ? Storyboard.findOne({ _id: ugc.storyboardId, userId: user.userId }) : Promise.resolve(null),
      ugc.storyboardId ? Scene.find({ storyboardId: ugc.storyboardId, userId: user.userId }).sort({ sceneNumber: 1 }) : Promise.resolve([]),
      ugc.renderJobId && mongoose.Types.ObjectId.isValid(ugc.renderJobId)
        ? Job.findOne({ _id: ugc.renderJobId, userId: user.userId })
        : Promise.resolve(null),
    ]);

    return NextResponse.json({ data: ugc, storyboard, scenes, renderJob });
  } catch (err: any) {
    console.error('Get UGC project error:', err);
    return NextResponse.json({ error: 'Failed to load UGC project' }, { status: 500 });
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
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    const body = await req.json();
    const validation = PatchUgcSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid UGC update' },
        { status: 400 }
      );
    }

    await connectDB();
    const ugc = await UgcProject.findOne({ _id: id, userId: user.userId });
    if (!ugc) {
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    const v = validation.data;
    if (v.title !== undefined) ugc.title = v.title;
    if (v.category !== undefined) ugc.category = v.category;
    if (v.productInfo) ugc.productInfo = { ...ugc.productInfo, ...v.productInfo };
    if (v.audience) ugc.audience = { ...ugc.audience, ...v.audience };
    if (v.characterProfile) ugc.characterProfile = { ...ugc.characterProfile, ...v.characterProfile };
    if (v.productProfile) ugc.productProfile = { ...ugc.productProfile, ...v.productProfile };
    if (v.captionsConfig) ugc.captionsConfig = { ...ugc.captionsConfig, ...v.captionsConfig };

    await ugc.save();
    return NextResponse.json({ data: ugc });
  } catch (err: any) {
    console.error('Patch UGC project error:', err);
    return NextResponse.json({ error: 'Failed to update UGC project' }, { status: 500 });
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
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    await connectDB();
    const res = await UgcProject.deleteOne({ _id: id, userId: user.userId });
    if (res.deletedCount === 0) {
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (err: any) {
    console.error('Delete UGC project error:', err);
    return NextResponse.json({ error: 'Failed to delete UGC project' }, { status: 500 });
  }
}
