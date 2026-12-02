import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Template } from '@/models/Template';
import { Project } from '@/models/Project';
import { isValidAuthenticatedUserId, ownerIdFilter } from '../_helpers';

export const dynamic = 'force-dynamic';

const PatchTemplateSchema = z.object({
  action: z.enum(['update', 'duplicate', 'toggle_favorite', 'apply']).optional().default('update'),
  name: z.string().trim().min(2).max(150).optional(),
  category: z.string().optional(),
  purpose: z.string().optional(),
  description: z.string().optional(),
  targetPlatform: z.string().optional(),
  defaultDurationSec: z.number().min(1).optional(),
  aspectRatio: z.string().optional(),
  scenes: z.array(z.any()).optional(),
  placeholders: z.array(z.any()).optional(),
  visualConfig: z.record(z.string(), z.unknown()).optional(),
  audioConfig: z.record(z.string(), z.unknown()).optional(),
  exportConfig: z.record(z.string(), z.unknown()).optional(),
  sharedWorkspaceIds: z.array(z.string()).optional(),
  isDraft: z.boolean().optional(),
  // Apply params
  applyTarget: z.enum(['new_project', 'existing_project']).optional(),
  projectId: z.string().optional(),
  newProjectTitle: z.string().trim().optional(),
  workspaceId: z.string().optional(),
  replacementAssetIds: z.array(z.string()).optional(),
  confirmOverwrite: z.boolean().optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    const template = await Template.findOne({ _id: id, ownerId: ownerIdFilter(user.userId) }).lean();
    if (!template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    return NextResponse.json({ data: template });
  } catch (err: any) {
    console.error('Get template error:', err);
    return NextResponse.json({ error: 'Failed to load template' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const tpl = await Template.findOne({ _id: id, ownerId: ownerFilter });
    if (!tpl) {
      return NextResponse.json({ error: 'Template not found or unauthorized' }, { status: 404 });
    }

    const body = await req.json();
    const parsed = PatchTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update request' },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.action === 'toggle_favorite') {
      tpl.isFavorite = !tpl.isFavorite;
      await tpl.save();
      return NextResponse.json({ data: tpl });
    }

    if (data.action === 'duplicate') {
      const copy = await Template.create({
        ownerId: user.userId,
        workspaceId: tpl.workspaceId,
        sharedWorkspaceIds: [],
        name: `${tpl.name} (Copy)`,
        category: tpl.category,
        contentType: tpl.contentType,
        purpose: tpl.purpose,
        description: tpl.description,
        tags: tpl.tags,
        targetPlatform: tpl.targetPlatform,
        defaultDurationSec: tpl.defaultDurationSec,
        aspectRatio: tpl.aspectRatio,
        scenes: tpl.scenes,
        placeholders: tpl.placeholders,
        visualConfig: tpl.visualConfig,
        audioConfig: tpl.audioConfig,
        exportConfig: tpl.exportConfig,
        version: 1,
        configVersion: tpl.configVersion,
        usageCount: 0,
        isFavorite: false,
        isDraft: tpl.isDraft,
        isSystemTemplate: false,
      });
      return NextResponse.json({ data: copy }, { status: 201 });
    }

    if (data.action === 'apply') {
      const missingRequired = (tpl.placeholders || []).filter(
        (ph) => ph.required && !ph.defaultAssetId && (!data.replacementAssetIds || data.replacementAssetIds.length === 0)
      );
      if (missingRequired.length > 0 && !data.confirmOverwrite) {
        return NextResponse.json(
          {
            error: `Missing replacement assets for required placeholders: ${missingRequired.map((m) => m.name).join(', ')}`,
            missingPlaceholders: missingRequired,
          },
          { status: 400 }
        );
      }

      const scriptSummary = (tpl.scenes || [])
        .map((s, idx) => `[Scene ${idx + 1}: ${s.title} (${s.durationSec}s)]\n${s.promptOrScript || s.notes || ''}`)
        .join('\n\n');

      const linkedAssets = (data.replacementAssetIds || []).filter((aid) =>
        mongoose.Types.ObjectId.isValid(aid)
      );

      if (data.applyTarget === 'new_project') {
        const createdProj = await Project.create({
          ownerId: user.userId,
          workspaceId: data.workspaceId && data.workspaceId !== 'all' ? data.workspaceId : tpl.workspaceId,
          title: data.newProjectTitle || `${tpl.name} — Project`,
          description: tpl.description || `Created from template "${tpl.name}" (v${tpl.version})`,
          projectType: tpl.category.toLowerCase().includes('gaming')
            ? 'clipping'
            : tpl.category.toLowerCase().includes('ugc')
            ? 'ugc'
            : 'manual',
          platform: tpl.targetPlatform,
          aspectRatio: tpl.aspectRatio,
          targetDuration: `${tpl.defaultDurationSec}s`,
          researchNotes: scriptSummary,
          additionalInstructions: `Applied Template: ${tpl.name} (ID: ${tpl._id}, v${tpl.version})`,
          linkedAssetIds: linkedAssets,
          status: 'planning',
          outputs: [
            {
              id: `out-${Date.now()}`,
              title: `${tpl.name} — Output 01`,
              aspectRatio: tpl.aspectRatio,
              duration: `${tpl.defaultDurationSec}s`,
              script: scriptSummary,
              editingStatus: 'pending',
              reviewStatus: 'pending',
              exportStatus: 'not_exported',
              publishingStatus: 'unpublished',
              createdAt: new Date().toISOString(),
            },
          ],
        });

        tpl.usageCount += 1;
        tpl.lastUsedAt = new Date();
        await tpl.save();
        return NextResponse.json({ data: { project: createdProj, template: tpl } }, { status: 201 });
      }

      // Apply to existing project
      if (!data.projectId || !mongoose.Types.ObjectId.isValid(data.projectId)) {
        return NextResponse.json({ error: 'Valid projectId is required' }, { status: 400 });
      }
      const existingProj = await Project.findOne({ _id: data.projectId, ownerId: ownerFilter });
      if (!existingProj) {
        return NextResponse.json({ error: 'Project not found or unauthorized' }, { status: 404 });
      }

      if (existingProj.researchNotes && !data.confirmOverwrite) {
        return NextResponse.json(
          { error: 'Selected project already has script/research notes. Confirm overwrite to apply template structure.' },
          { status: 409 }
        );
      }

      existingProj.researchNotes = scriptSummary || existingProj.researchNotes;
      existingProj.additionalInstructions = `${existingProj.additionalInstructions ? existingProj.additionalInstructions + '\n' : ''}Applied Template: ${tpl.name} (v${tpl.version})`;
      if (!existingProj.linkedAssetIds) existingProj.linkedAssetIds = [];
      for (const aid of linkedAssets) {
        if (!existingProj.linkedAssetIds.includes(aid)) {
          existingProj.linkedAssetIds.push(aid);
        }
      }
      await existingProj.save();

      tpl.usageCount += 1;
      tpl.lastUsedAt = new Date();
      await tpl.save();
      return NextResponse.json({ data: { project: existingProj, template: tpl } });
    }

    // Standard template update (increments version safely)
    if (data.name !== undefined) tpl.name = data.name;
    if (data.category !== undefined) tpl.category = data.category;
    if (data.purpose !== undefined) tpl.purpose = data.purpose;
    if (data.description !== undefined) tpl.description = data.description;
    if (data.targetPlatform !== undefined) tpl.targetPlatform = data.targetPlatform;
    if (data.defaultDurationSec !== undefined) tpl.defaultDurationSec = data.defaultDurationSec;
    if (data.aspectRatio !== undefined) tpl.aspectRatio = data.aspectRatio;
    if (data.scenes !== undefined) tpl.scenes = data.scenes;
    if (data.placeholders !== undefined) tpl.placeholders = data.placeholders;
    if (data.visualConfig !== undefined) tpl.visualConfig = data.visualConfig;
    if (data.audioConfig !== undefined) tpl.audioConfig = data.audioConfig;
    if (data.exportConfig !== undefined) tpl.exportConfig = data.exportConfig;
    if (data.sharedWorkspaceIds !== undefined) tpl.sharedWorkspaceIds = data.sharedWorkspaceIds;
    if (data.isDraft !== undefined) tpl.isDraft = data.isDraft;

    tpl.version += 1;
    await tpl.save();
    return NextResponse.json({ data: tpl });
  } catch (err: any) {
    console.error('Patch template error:', err);
    return NextResponse.json({ error: 'Failed to update template' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    const deleted = await Template.findOneAndDelete({
      _id: id,
      ownerId: ownerIdFilter(user.userId),
    });
    if (!deleted) {
      return NextResponse.json({ error: 'Template not found or unauthorized' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Delete template error:', err);
    return NextResponse.json({ error: 'Failed to delete template' }, { status: 500 });
  }
}
