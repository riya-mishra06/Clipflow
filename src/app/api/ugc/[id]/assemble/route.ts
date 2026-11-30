import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { UgcProject } from '@/models/UgcProject';
import { Scene } from '@/models/Scene';
import { Asset } from '@/models/Asset';
import { enqueueJob } from '@/lib/jobQueue';

export const dynamic = 'force-dynamic';

export async function POST(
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

    if (!ugc.storyboardId) {
      return NextResponse.json(
        { error: 'Generate a UGC Concept & Storyboard before assembling the final video.' },
        { status: 400 }
      );
    }

    const scenes = await Scene.find({ storyboardId: ugc.storyboardId, userId: user.userId }).sort({
      sceneNumber: 1,
    });
    const assignedAssetIds = scenes
      .map((s) => (s.generatedAssetId ? String(s.generatedAssetId) : ''))
      .filter((aid) => mongoose.Types.ObjectId.isValid(aid));

    if (assignedAssetIds.length === 0) {
      return NextResponse.json(
        { error: 'Import or assign at least one local video asset to a scene before assembling.' },
        { status: 400 }
      );
    }

    const ownedVideoAssets = await Asset.find({
      _id: { $in: assignedAssetIds },
      ownerId: user.userId,
      deletedAt: null,
      category: 'video',
    }).select('_id objectKey');

    const validIds = new Set(
      ownedVideoAssets.filter((a) => Boolean(a.objectKey)).map((a) => String(a._id))
    );
    const orderedVideoIds = assignedAssetIds.filter((aid) => validIds.has(aid));

    if (orderedVideoIds.length === 0) {
      return NextResponse.json(
        { error: 'At least one scene must have a local video asset assigned for final assembly.' },
        { status: 400 }
      );
    }

    const { job } = await enqueueJob({
      userId: user.userId,
      projectId: String(ugc.projectId),
      type: 'VIDEO_CONCAT',
      priority: 4,
      input: {
        ugcProjectId: String(ugc._id),
        storyboardId: String(ugc.storyboardId),
        assetIds: orderedVideoIds,
      },
    });

    ugc.renderJobId = String(job._id);
    ugc.status = 'RENDERING';
    await ugc.save();

    return NextResponse.json({ data: job, ugcProjectId: ugc._id }, { status: 202 });
  } catch (err: any) {
    console.error('Assemble UGC video error:', err);
    return NextResponse.json({ error: 'Failed to queue UGC video assembly' }, { status: 500 });
  }
}
