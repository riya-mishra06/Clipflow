import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';
import { Asset } from '@/models/Asset';
import { recomputeAndPersistScenes, validateStoryboardDuration } from '@/lib/storyboardHelper';

export const dynamic = 'force-dynamic';

const PatchSceneSchema = z.object({
  duration: z.number().min(1).max(120).optional(),
  purpose: z.string().trim().min(1).max(120).optional(),
  script: z.string().max(2000).optional(),
  visualDescription: z.string().max(2000).optional(),
  generationPrompt: z.string().max(3000).optional(),
  cameraMovement: z.string().max(120).optional(),
  characterReferenceIds: z.array(z.string()).max(10).optional(),
  productReferenceIds: z.array(z.string()).max(10).optional(),
  generatedAssetId: z.string().nullable().optional(),
  voiceoverAssetId: z.string().nullable().optional(),
  motionGraphics: z
    .object({
      overlayText: z.string().max(300).optional(),
      style: z.string().max(80).optional(),
    })
    .optional(),
  transition: z
    .object({
      type: z.string().max(60).optional(),
      durationSec: z.number().min(0).max(3).optional(),
    })
    .optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 });
    }

    const body = await req.json();
    const validation = PatchSceneSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid scene update' },
        { status: 400 }
      );
    }

    await connectDB();
    const scene = await Scene.findOne({ _id: id, userId: user.userId });
    if (!scene) {
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 });
    }

    const storyboard = await Storyboard.findOne({ _id: scene.storyboardId, userId: user.userId });
    if (!storyboard) {
      return NextResponse.json({ error: 'Parent storyboard not found' }, { status: 404 });
    }

    const v = validation.data;
    if (typeof v.duration === 'number') {
      const siblings = await Scene.find({ storyboardId: scene.storyboardId, userId: user.userId });
      const durations = siblings.map((s) =>
        String(s._id) === id ? v.duration! : s.duration
      );
      const check = validateStoryboardDuration(durations, storyboard.totalDuration);
      if (!check.valid) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      scene.duration = v.duration;
    }

    if (v.generatedAssetId !== undefined) {
      if (v.generatedAssetId === null || v.generatedAssetId === '') {
        scene.generatedAssetId = null;
        if (scene.status === 'READY') scene.status = 'PENDING';
      } else {
        if (!mongoose.Types.ObjectId.isValid(v.generatedAssetId)) {
          return NextResponse.json({ error: 'Invalid asset ID' }, { status: 400 });
        }
        const ownedAsset = await Asset.findOne({
          _id: v.generatedAssetId,
          ownerId: user.userId,
          deletedAt: null,
        });
        if (!ownedAsset) {
          return NextResponse.json({ error: 'Assigned asset not found or unauthorized' }, { status: 404 });
        }
        scene.generatedAssetId = ownedAsset._id;
        if (scene.status === 'PENDING') scene.status = 'READY';
      }
    }

    if (v.voiceoverAssetId !== undefined) {
      if (v.voiceoverAssetId === null || v.voiceoverAssetId === '') {
        scene.voiceoverAssetId = null;
      } else if (mongoose.Types.ObjectId.isValid(v.voiceoverAssetId)) {
        const ownedVo = await Asset.findOne({
          _id: v.voiceoverAssetId,
          ownerId: user.userId,
          deletedAt: null,
        });
        if (!ownedVo) {
          return NextResponse.json({ error: 'Voiceover asset not found' }, { status: 404 });
        }
        scene.voiceoverAssetId = ownedVo._id;
      }
    }

    if (v.purpose !== undefined) scene.purpose = v.purpose;
    if (v.script !== undefined) scene.script = v.script;
    if (v.visualDescription !== undefined) scene.visualDescription = v.visualDescription;
    if (v.generationPrompt !== undefined) scene.generationPrompt = v.generationPrompt;
    if (v.cameraMovement !== undefined) scene.cameraMovement = v.cameraMovement;
    if (v.characterReferenceIds !== undefined) scene.characterReferenceIds = v.characterReferenceIds;
    if (v.productReferenceIds !== undefined) scene.productReferenceIds = v.productReferenceIds;
    if (v.motionGraphics) {
      scene.motionGraphics = { ...scene.motionGraphics, ...v.motionGraphics };
    }
    if (v.transition) {
      scene.transition = { ...scene.transition, ...v.transition };
    }

    await scene.save();
    const { scenes } = await recomputeAndPersistScenes(String(scene.storyboardId));
    const updated = scenes.find((s) => String(s._id) === id) || scene;

    return NextResponse.json({ data: updated, scenes });
  } catch (err: any) {
    console.error('Patch scene error:', err);
    return NextResponse.json({ error: 'Failed to update scene' }, { status: 500 });
  }
}

export async function DELETE(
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
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 });
    }

    await connectDB();
    const scene = await Scene.findOne({ _id: id, userId: user.userId });
    if (!scene) {
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 });
    }

    const storyboardId = String(scene.storyboardId);
    await Scene.deleteOne({ _id: id, userId: user.userId });
    const { scenes } = await recomputeAndPersistScenes(storyboardId);

    return NextResponse.json({ deleted: true, scenes });
  } catch (err: any) {
    console.error('Delete scene error:', err);
    return NextResponse.json({ error: 'Failed to delete scene' }, { status: 500 });
  }
}
