import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { UgcProject } from '@/models/UgcProject';

export const dynamic = 'force-dynamic';

const CharacterSchema = z.object({
  ugcProjectId: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  ageRange: z.string().max(50).optional().default('24-29'),
  appearance: z.string().max(500).optional().default('Natural daylight look, expressive facial reactions'),
  wardrobe: z.string().max(300).optional().default('Clean casual neutral outfit'),
  voiceTone: z.string().max(200).optional().default('Warm, conversational, trustworthy'),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const validation = CharacterSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid character profile' },
        { status: 400 }
      );
    }

    const v = validation.data;
    if (!mongoose.Types.ObjectId.isValid(v.ugcProjectId)) {
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    await connectDB();
    const ugc = await UgcProject.findOne({ _id: v.ugcProjectId, userId: user.userId });
    if (!ugc) {
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    ugc.characterProfile = {
      name: v.name,
      ageRange: v.ageRange,
      appearance: v.appearance,
      wardrobe: v.wardrobe,
      voiceTone: v.voiceTone,
      referenceAssetIds: ugc.characterProfile?.referenceAssetIds || [],
    };
    await ugc.save();

    const characterPrompt = `Consistent UGC creator character "${v.name}" (${v.ageRange}): ${v.appearance}, wearing ${v.wardrobe}. Authentic smartphone camera framing, soft natural daylight, eye-level portrait.`;

    return NextResponse.json({
      data: ugc,
      manualWorkflow: {
        mode: 'manual_prompt_pack',
        provider: 'Adobe Firefly / Google Flow',
        prompt: characterPrompt,
        instructions: 'Generate a reference character portrait in Adobe Firefly or Google Flow and upload/import the image into Clipflow Assets.',
      },
    });
  } catch (err: any) {
    console.error('Generate UGC character error:', err);
    return NextResponse.json({ error: 'Failed to generate character profile' }, { status: 500 });
  }
}
