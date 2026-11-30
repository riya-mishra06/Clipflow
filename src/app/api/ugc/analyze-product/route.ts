import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { UgcProject } from '@/models/UgcProject';
import { buildLocalProductAnalysis } from '@/lib/ugcHelper';

export const dynamic = 'force-dynamic';

const AnalyzeProductSchema = z.object({
  ugcProjectId: z.string().min(1),
  executionMode: z.enum(['local_free', 'manual_assisted', 'direct_api']).default('local_free'),
  approvedPaidExecution: z.boolean().optional().default(false),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`ugc-analyze:${user.userId}:${ip}`, 20, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Retry in ${rate.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const validation = AnalyzeProductSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid product analysis request' },
        { status: 400 }
      );
    }

    const { ugcProjectId, executionMode } = validation.data;
    if (!mongoose.Types.ObjectId.isValid(ugcProjectId)) {
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    if (executionMode === 'direct_api') {
      return NextResponse.json(
        { error: 'External paid AI execution is blocked under the $0.00 default budget. Use local_free or manual_assisted.' },
        { status: 402 }
      );
    }

    await connectDB();
    const ugc = await UgcProject.findOne({ _id: ugcProjectId, userId: user.userId });
    if (!ugc) {
      return NextResponse.json({ error: 'UGC project not found' }, { status: 404 });
    }

    const analysis = buildLocalProductAnalysis({
      productName: ugc.productInfo.name || ugc.title,
      category: ugc.category,
      description: ugc.productInfo.description,
      benefits: ugc.productInfo.keyBenefits,
      audience: ugc.audience.targetDemographic,
    });

    ugc.productAnalysis = analysis;
    await ugc.save();

    return NextResponse.json({ data: ugc, analysis });
  } catch (err: any) {
    console.error('Analyze UGC product error:', err);
    return NextResponse.json({ error: 'Failed to analyze product' }, { status: 500 });
  }
}
