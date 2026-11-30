import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { UgcProject } from '@/models/UgcProject';
import { buildLocalUgcConcept } from '@/lib/ugcHelper';

export const dynamic = 'force-dynamic';

const VariationsSchema = z.object({
  ugcProjectId: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const validation = VariationsSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: 'ugcProjectId is required' }, { status: 400 });
    }

    const { ugcProjectId } = validation.data;
    if (!mongoose.Types.ObjectId.isValid(ugcProjectId)) {
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    await connectDB();
    const ugc = await UgcProject.findOne({ _id: ugcProjectId, userId: user.userId });
    if (!ugc) {
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    const generated = buildLocalUgcConcept({
      productName: ugc.productInfo.name || ugc.title,
      category: ugc.category,
      description: ugc.productInfo.description,
      audience: ugc.audience.targetDemographic,
      tone: ugc.audience.tone,
      platform: ugc.audience.platform,
      characterName: ugc.characterProfile.name,
    });

    ugc.concept = {
      ...(ugc.concept || generated),
      variations: generated.variations,
    };
    ugc.markModified('concept');
    await ugc.save();

    return NextResponse.json({ data: ugc, variations: generated.variations });
  } catch (err: any) {
    console.error('Generate UGC variations error:', err);
    return NextResponse.json({ error: 'Failed to generate ad variations' }, { status: 500 });
  }
}
