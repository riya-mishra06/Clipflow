import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Asset } from '@/models/Asset';
import { resolveAssetAbsolutePath } from '@/lib/storage';
import { computeAudioWaveformPeaks } from '@/lib/mediaProcessor';
import { isValidAuthenticatedUserId, ownerIdFilter } from '../_helpers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const assetId = searchParams.get('assetId') || '';
    if (!mongoose.Types.ObjectId.isValid(assetId)) {
      return NextResponse.json({ error: 'Invalid assetId' }, { status: 400 });
    }

    const asset = await Asset.findOne({
      _id: assetId,
      ownerId: ownerIdFilter(user.userId),
      deletedAt: null,
    })
      .select('objectKey kind')
      .lean();

    if (!asset || !asset.objectKey) {
      return NextResponse.json({ error: 'Stored audio asset not found' }, { status: 404 });
    }

    const absPath = resolveAssetAbsolutePath(asset.objectKey);
    const peaks = await computeAudioWaveformPeaks(absPath, 72);
    return NextResponse.json({ data: { peaks } });
  } catch (err: any) {
    console.error('Waveform error:', err);
    return NextResponse.json({ error: 'Failed to compute audio waveform' }, { status: 500 });
  }
}
