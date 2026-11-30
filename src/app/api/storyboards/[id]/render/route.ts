import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Storyboard } from '@/models/Storyboard';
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
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    await connectDB();
    const storyboard = await Storyboard.findOne({ _id: id, userId: user.userId });
    if (!storyboard) {
      return NextResponse.json({ error: 'Storyboard not found' }, { status: 404 });
    }

    const scenes = await Scene.find({ storyboardId: id, userId: user.userId }).sort({ sceneNumber: 1 });
    const assignedAssetIds = scenes
      .map((s) => (s.generatedAssetId ? String(s.generatedAssetId) : ''))
      .filter((aid) => mongoose.Types.ObjectId.isValid(aid));

    if (assignedAssetIds.length === 0) {
      return NextResponse.json(
        { error: 'Assign at least one video asset to a scene before rendering the storyboard.' },
        { status: 400 }
      );
    }

    const ownedVideoAssets = await Asset.find({
      _id: { $in: assignedAssetIds },
      ownerId: user.userId,
      deletedAt: null,
      category: 'video',
    }).select('_id objectKey');

    const validVideoIds = new Set(
      ownedVideoAssets.filter((a) => Boolean(a.objectKey)).map((a) => String(a._id))
    );
    const orderedVideoIds = assignedAssetIds.filter((aid) => validVideoIds.has(aid));

    if (orderedVideoIds.length === 0) {
      return NextResponse.json(
        { error: 'Rendering requires at least one scene with an assigned local video asset.' },
        { status: 400 }
      );
    }

    const { job } = await enqueueJob({
      userId: user.userId,
      projectId: String(storyboard.projectId),
      type: 'VIDEO_CONCAT',
      priority: 4,
      input: {
        storyboardId: String(storyboard._id),
        assetIds: orderedVideoIds,
      },
    });

    storyboard.renderJobId = String(job._id);
    await storyboard.save();

    return NextResponse.json({ data: job, storyboardId: storyboard._id }, { status: 202 });
  } catch (err: any) {
    console.error('Render storyboard error:', err);
    return NextResponse.json({ error: 'Failed to queue storyboard render' }, { status: 500 });
  }
}
