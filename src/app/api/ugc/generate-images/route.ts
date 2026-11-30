import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { UgcProject } from '@/models/UgcProject';

export const dynamic = 'force-dynamic';

const GenerateImagesSchema = z.object({
  ugcProjectId: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const validation = GenerateImagesSchema.safeParse(body);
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

    const prod = ugc.productInfo.name || ugc.title;
    const creator = ugc.characterProfile.name || 'Creator';

    return NextResponse.json({
      manualWorkflow: {
        mode: 'manual_prompt_pack',
        notice: 'Automated paid image generation is disabled under $0 budget. Use these Adobe Firefly / Google Flow prompts and import the generated images.',
        prompts: [
          {
            label: 'Product Hero Shot (Adobe Firefly)',
            prompt: `Studio macro shot of ${prod} (${ugc.category}) on a clean minimalist surface, soft natural window light, crisp packaging detail, 9:16 vertical.`,
          },
          {
            label: 'Creator Lifestyle Shot (Adobe Firefly / Google Flow)',
            prompt: `${creator} (${ugc.characterProfile.appearance}, wearing ${ugc.characterProfile.wardrobe}) holding ${prod} in a bright modern room, authentic UGC smartphone aesthetic, 9:16 vertical.`,
          },
        ],
      },
    });
  } catch (err: any) {
    console.error('Generate UGC images error:', err);
    return NextResponse.json({ error: 'Failed to prepare image prompts' }, { status: 500 });
  }
}
