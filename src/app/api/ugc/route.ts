import { NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Project } from '@/models/Project';
import { UgcProject, UGC_CATEGORIES } from '@/models/UgcProject';

export const dynamic = 'force-dynamic';

const CreateUgcSchema = z.object({
  title: z.string().trim().min(2).max(140),
  category: z.enum(UGC_CATEGORIES).default('Skincare'),
  productName: z.string().trim().min(1).max(120),
  brand: z.string().max(100).optional().default(''),
  description: z.string().max(4000).optional().default(''),
  price: z.string().max(60).optional().default(''),
  keyBenefits: z.array(z.string().max(200)).max(10).optional().default([]),
  productUrl: z.string().max(1000).optional().default(''),
  referenceImageIds: z.array(z.string()).max(15).optional().default([]),
  targetDemographic: z.string().max(200).optional().default('Gen Z & Millennials (18-34)'),
  platform: z.string().max(100).optional().default('Instagram Reels & TikTok'),
  tone: z.string().max(150).optional().default('Authentic, relatable, energetic'),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required', data: [] }, { status: 401 });
    }

    await connectDB();
    const list = await UgcProject.find({ userId: user.userId }).sort({ updatedAt: -1 }).limit(100);
    return NextResponse.json({ data: list });
  } catch (err: any) {
    console.error('List UGC projects error:', err);
    return NextResponse.json({ error: 'Failed to load UGC projects', data: [] }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const validation = CreateUgcSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid UGC project data' },
        { status: 400 }
      );
    }

    const v = validation.data;
    await connectDB();

    const project = await Project.create({
      title: v.title,
      kind: 'original',
      status: 'active',
      ownerId: user.userId,
      brief: v.description,
      targetPlatform: v.platform,
      aspectRatio: '9:16 Vertical',
      targetDuration: '30s',
      resolution: '1080x1920',
    });

    const ugc = await UgcProject.create({
      userId: user.userId,
      projectId: project._id,
      title: v.title,
      category: v.category,
      productInfo: {
        name: v.productName,
        brand: v.brand,
        description: v.description,
        price: v.price,
        keyBenefits: v.keyBenefits,
        productUrl: v.productUrl,
        referenceImageIds: v.referenceImageIds,
      },
      audience: {
        targetDemographic: v.targetDemographic,
        painPoints: [],
        tone: v.tone,
        platform: v.platform,
      },
      productProfile: {
        name: v.productName,
        category: v.category,
        visualDetails: v.description.slice(0, 300),
        packagingNotes: '',
        referenceAssetIds: v.referenceImageIds,
      },
      status: 'DRAFT',
    });

    return NextResponse.json({ data: ugc }, { status: 201 });
  } catch (err: any) {
    console.error('Create UGC project error:', err);
    return NextResponse.json({ error: 'Failed to create UGC project' }, { status: 500 });
  }
}
