import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { UgcProject } from '@/models/UgcProject';

export const dynamic = 'force-dynamic';

const TRY_ON_CATEGORIES = new Set(['Clothing', 'Fashion accessories', 'Makeup', 'Jewellery']);

const TryOnSchema = z.object({
  ugcProjectId: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const validation = TryOnSchema.safeParse(body);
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

    if (!TRY_ON_CATEGORIES.has(ugc.category)) {
      return NextResponse.json(
        {
          error: `Virtual try-on is only supported for Clothing, Fashion accessories, Makeup, and Jewellery (current category: ${ugc.category}).`,
        },
        { status: 400 }
      );
    }

    const creator = ugc.characterProfile.name || 'Model';
    const item = ugc.productInfo.name || ugc.title;

    return NextResponse.json({
      supported: true,
      mode: 'manual_workflow',
      prompt: `Virtual try-on reference: ${creator} (${ugc.characterProfile.appearance}) wearing/using ${item} (${ugc.category}). Preserve exact product texture, color, and silhouette from uploaded reference image. Natural daylight, 9:16 vertical mirror or medium portrait shot.`,
      instructions:
        'Upload your character portrait and product reference image into Adobe Firefly (Structure/Style Reference) or Google Flow, paste the prompt above, and import the resulting clip/image back into your UGC scene.',
    });
  } catch (err: any) {
    console.error('UGC try-on error:', err);
    return NextResponse.json({ error: 'Failed to prepare virtual try-on workflow' }, { status: 500 });
  }
}
