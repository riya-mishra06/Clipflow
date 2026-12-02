import fsp from 'fs/promises';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Asset } from '@/models/Asset';
import { resolveAssetAbsolutePath } from '@/lib/storage';
import { extractAudio, transcribeAudio } from '@/lib/mediaProcessor';
import {
  acquireAudioJobSlot,
  createTempAudioPath,
  isValidAuthenticatedUserId,
  ownerIdFilter,
  releaseAudioJobSlot,
} from '../_helpers';

export const dynamic = 'force-dynamic';

const TranscribeSchema = z.object({
  assetId: z.string().min(1),
  model: z.enum(['tiny', 'base']).optional().default('base'),
  saveToLibrary: z.boolean().optional().default(false),
  saveFormat: z.enum(['txt', 'srt', 'vtt']).optional().default('srt'),
  projectId: z.string().optional(),
});

export async function POST(req: Request) {
  let tempWav: string | null = null;
  let slotAcquired = false;

  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = TranscribeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid transcription request' },
        { status: 400 }
      );
    }

    const { assetId, model, saveToLibrary, saveFormat, projectId } = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(assetId)) {
      return NextResponse.json({ error: 'Invalid assetId' }, { status: 400 });
    }

    const asset = await Asset.findOne({
      _id: assetId,
      ownerId: ownerIdFilter(user.userId),
      deletedAt: null,
    }).lean();

    if (!asset || !asset.objectKey) {
      return NextResponse.json({ error: 'Authorized local audio/video asset not found' }, { status: 404 });
    }

    if (!acquireAudioJobSlot()) {
      return NextResponse.json(
        { error: 'Another transcription or audio job is running. Please retry shortly.' },
        { status: 429 }
      );
    }
    slotAcquired = true;

    const inputPath = resolveAssetAbsolutePath(asset.objectKey);
    tempWav = await createTempAudioPath('wav');

    await extractAudio(inputPath, tempWav, req.signal);
    const result = await transcribeAudio(tempWav, model, 4, req.signal);

    let savedAsset = null;
    if (saveToLibrary) {
      const content =
        saveFormat === 'srt' ? result.srt : saveFormat === 'vtt' ? result.vtt : result.text;
      const attachedProjectIds =
        projectId && mongoose.Types.ObjectId.isValid(projectId)
          ? [new mongoose.Types.ObjectId(projectId)]
          : asset.attachedProjectIds || [];

      savedAsset = await Asset.create({
        ownerId: user.userId,
        workspaceId: asset.workspaceId,
        name: `${asset.name} (${saveFormat.toUpperCase()})`,
        kind: 'text',
        category: saveFormat === 'txt' ? 'document' : 'transcript',
        assetType: saveFormat === 'txt' ? 'text' : 'subtitle',
        purpose: saveFormat === 'txt' ? 'Script' : 'Subtitle',
        sourceType: 'manual_upload',
        description: `Transcribed from "${asset.name}" (${result.language})`,
        folder: 'Transcripts',
        mimeType: saveFormat === 'srt' ? 'application/x-subrip' : saveFormat === 'vtt' ? 'text/vtt' : 'text/plain',
        sizeBytes: Buffer.byteLength(content, 'utf8'),
        textContent: content,
        tags: ['transcript', saveFormat, result.language],
        attachedProjectIds,
        technicalMetadata: {
          sourceAssetId: String(asset._id),
          language: result.language,
        },
        usageRights: { status: 'self_owned' },
        status: 'ready',
        deletedAt: null,
        expireAt: null,
      });
    }

    return NextResponse.json({
      data: {
        language: result.language,
        languageProbability: result.languageProbability,
        duration: result.duration,
        text: result.text,
        segments: result.segments,
        srt: result.srt,
        vtt: result.vtt,
        savedAsset,
      },
    });
  } catch (err: any) {
    console.error('Audio transcribe error:', err);
    return NextResponse.json(
      { error: err?.message || 'Transcription failed' },
      { status: 500 }
    );
  } finally {
    if (slotAcquired) releaseAudioJobSlot();
    if (tempWav) await fsp.unlink(/*turbopackIgnore: true*/ tempWav).catch(() => {});
  }
}
