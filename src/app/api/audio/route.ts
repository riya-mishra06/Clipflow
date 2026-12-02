import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Asset } from '@/models/Asset';
import { Project } from '@/models/Project';
import { Workspace } from '@/models/Workspace';
import { Job } from '@/models/Job';
import { AIGeneration } from '@/models/AIGeneration';
import { isGeminiConfigured } from '@/lib/ai/providers/geminiProvider';
import { isOpenAIConfigured } from '@/lib/ai/providers/openaiProvider';
import {
  assertWorkspaceAccess,
  isValidAuthenticatedUserId,
  ownerIdFilter,
} from './_helpers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId');
    const wsCheck = await assertWorkspaceAccess(user.userId, workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const scopeFilter: Record<string, any> = {
      ownerId: ownerFilter,
      deletedAt: null,
    };

    if (workspaceId && workspaceId !== 'all') {
      scopeFilter.$or = [
        { workspaceId },
        { sharedWorkspaceIds: workspaceId },
        { workspaceId: { $exists: false } },
        { workspaceId: null },
        { workspaceId: '' },
      ];
    }

    const isObjId = mongoose.Types.ObjectId.isValid(user.userId);

    const [audioAssets, videoAssets, textAssets, workspaces, projects, processingJobs, aiExpensesAgg] =
      await Promise.all([
        Asset.find({
          ...scopeFilter,
          $and: [{ $or: [{ assetType: 'audio' }, { category: 'audio' }] }],
        })
          .sort({ updatedAt: -1 })
          .limit(120)
          .lean(),
        Asset.find({
          ...scopeFilter,
          $and: [{ $or: [{ assetType: 'video' }, { category: 'video' }] }],
          objectKey: { $exists: true, $ne: null },
        })
          .select('_id name durationMs mimeType sizeBytes objectKey workspaceId attachedProjectIds')
          .sort({ updatedAt: -1 })
          .limit(60)
          .lean(),
        Asset.find({
          ...scopeFilter,
          $and: [{ $or: [{ assetType: 'text' }, { kind: 'text' }] }],
        })
          .select('_id name purpose textContent workspaceId')
          .sort({ updatedAt: -1 })
          .limit(40)
          .lean(),
        Workspace.find({ ownerId: ownerFilter, status: 'active' })
          .select('_id name type accentColor')
          .sort({ updatedAt: -1 })
          .lean(),
        Project.find({
          ownerId: ownerFilter,
          status: { $ne: 'archived' },
          ...(workspaceId && workspaceId !== 'all'
            ? {
                $or: [
                  { workspaceId },
                  { workspaceId: { $exists: false } },
                  { workspaceId: null },
                  { workspaceId: '' },
                ],
              }
            : {}),
        })
          .select('_id title script notes outputs workspaceId')
          .sort({ updatedAt: -1 })
          .limit(60)
          .lean(),
        isObjId
          ? Job.countDocuments({
              userId: new mongoose.Types.ObjectId(user.userId),
              type: { $in: ['AUDIO_EXTRACTION', 'TRANSCRIPTION'] },
              status: { $in: ['QUEUED', 'PROCESSING'] },
            })
          : Promise.resolve(0),
        isObjId
          ? AIGeneration.aggregate([
              { $match: { userId: new mongoose.Types.ObjectId(user.userId) } },
              { $group: { _id: null, total: { $sum: '$estimatedCostUsd' } } },
            ])
          : Promise.resolve([]),
      ]);

    const generatedVoiceovers = audioAssets.filter(
      (a) => a.sourceType === 'ai_generation' || a.purpose === 'Main Narration' || a.purpose === 'Opening Hook'
    ).length;

    const projectIdSet = new Set<string>();
    for (const a of audioAssets) {
      for (const pid of a.attachedProjectIds || []) {
        projectIdSet.add(String(pid));
      }
    }

    const audioExpensesUsd =
      Array.isArray(aiExpensesAgg) && aiExpensesAgg[0]?.total ? Number(aiExpensesAgg[0].total) : 0;

    return NextResponse.json({
      data: {
        audioAssets,
        videoAssets,
        textAssets,
        workspaces,
        projects,
      },
      stats: {
        totalAudioAssets: audioAssets.length,
        generatedVoiceovers,
        activeAudioProjects: projectIdSet.size,
        processingJobs,
        audioExpensesUsd,
      },
      providers: {
        ffmpegAvailable: true,
        localWhisperAvailable: true,
        geminiConfigured: isGeminiConfigured(),
        openaiConfigured: isOpenAIConfigured(),
        elevenlabsConfigured: Boolean(process.env.ELEVENLABS_API_KEY?.trim()),
      },
    });
  } catch (err: any) {
    console.error('Audio studio GET error:', err);
    return NextResponse.json({ error: 'Failed to load Audio Studio' }, { status: 500 });
  }
}
