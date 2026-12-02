import crypto from 'crypto';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Reference, IGeneratedConceptEntry } from '@/models/Reference';
import { Asset } from '@/models/Asset';
import { Project } from '@/models/Project';
import { Template } from '@/models/Template';
import { isGeminiConfigured } from '@/lib/ai/providers/geminiProvider';
import { invokeGeminiJson, isValidAuthenticatedUserId, ownerIdFilter } from '../../_helpers';

export const dynamic = 'force-dynamic';

const GenerateSchema = z.object({
  kind: z.enum([
    'hook',
    'script',
    'storyboard',
    'concept',
    'ugc_concept',
    'affiliate_concept',
    'gaming_concept',
    'motion_concept',
    'ai_image_prompt',
    'ai_video_prompt',
    'cta_variations',
  ]),
  direction: z.string().max(1000).optional().default(''),
  platform: z.string().optional().default('Instagram Reels / YouTube Shorts'),
  tone: z.string().optional().default('High Retention & Original'),
  saveAsAsset: z.boolean().optional().default(false),
  saveAsTemplate: z.boolean().optional().default(false),
  createProject: z.boolean().optional().default(false),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!isGeminiConfigured() || !apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured on the server.' },
        { status: 503 }
      );
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Reference not found' }, { status: 404 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const ref = await Reference.findOne({ _id: id, ownerId: ownerFilter });
    if (!ref) {
      return NextResponse.json({ error: 'Reference not found' }, { status: 404 });
    }

    const body = await req.json();
    const parsed = GenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid generation request' }, { status: 400 });
    }

    const { kind, direction, platform, tone, saveAsAsset, saveAsTemplate, createProject } = parsed.data;
    const latestAnalysis = ref.analysisHistory?.[0];

    const prompt = `You are a creative director. Create an ORIGINAL ${kind.replace(/_/g, ' ')} inspired by the techniques in <REFERENCE_DATA> — never copy copyrighted scripts, brands, or likenesses. Target platform: ${platform}. Tone: ${tone}. Extra direction: ${direction || 'None'}.
Return valid JSON:
{
  "title": string,
  "content": string,
  "structuredPromptJson": {
    "aspectRatio": string,
    "durationSec": number,
    "visualDirection": string,
    "cameraMovement": string,
    "lighting": string,
    "audioDirection": string,
    "cta": string,
    "negativePrompts": string
  }
}

<REFERENCE_DATA>
Title: ${ref.title}
Category: ${ref.category}
Purposes: ${ref.purposes.join(', ')}
Analysis Summary: ${latestAnalysis?.executiveSummary || ref.description || 'N/A'}
Hook Technique: ${latestAnalysis?.hookBreakdown?.attentionTechnique || 'N/A'}
</REFERENCE_DATA>`;

    const { parsed: out, modelUsed } = await invokeGeminiJson(apiKey, [{ text: prompt }], 0.65);

    const concept: IGeneratedConceptEntry = {
      conceptId: `con-${crypto.randomUUID().slice(0, 8)}`,
      kind,
      title: String(out.title || `Original ${kind} from ${ref.title}`).slice(0, 150),
      content: String(out.content || ''),
      structuredPromptJson: out.structuredPromptJson || null,
      provider: modelUsed,
      createdAt: new Date(),
    };

    let createdAssetId: string | undefined;
    let createdTemplateId: string | undefined;
    let createdProjectId: string | undefined;

    if (saveAsAsset) {
      const asset = await Asset.create({
        ownerId: user.userId,
        workspaceId: ref.workspaceId,
        name: concept.title,
        kind: 'text',
        category: 'document',
        assetType: 'text',
        purpose: kind.includes('hook') ? 'Hook' : kind.includes('script') ? 'Script' : 'Reusable Resource',
        sourceType: 'reference_library',
        description: `Original ${kind} inspired by reference "${ref.title}"`,
        folder: 'Reference Concepts',
        mimeType: 'text/plain',
        sizeBytes: Buffer.byteLength(concept.content, 'utf8'),
        textContent: concept.content,
        configJson: concept.structuredPromptJson || null,
        linkedReferenceIds: [String(ref._id)],
        tags: ['original-concept', kind],
        usageRights: { status: 'self_owned' },
        status: 'ready',
        deletedAt: null,
        expireAt: null,
      });
      createdAssetId = String(asset._id);
      concept.savedAssetId = createdAssetId;
    }

    if (saveAsTemplate) {
      const tpl = await Template.create({
        ownerId: user.userId,
        workspaceId: ref.workspaceId,
        name: concept.title,
        category: ref.category,
        purpose: `Template inspired by ${ref.title}`,
        description: concept.content.slice(0, 500),
        targetPlatform: platform,
        aspectRatio: String(out.structuredPromptJson?.aspectRatio || '9:16'),
        defaultDurationSec: Number(out.structuredPromptJson?.durationSec || 30),
        scenes: [
          {
            id: 's-1',
            title: 'Opening Hook & Concept',
            role: 'Opening Hook',
            durationSec: Number(out.structuredPromptJson?.durationSec || 30),
            promptOrScript: concept.content,
          },
        ],
        linkedReferenceIds: [String(ref._id)],
      });
      createdTemplateId = String(tpl._id);
      ref.linkedTemplateIds.push(createdTemplateId);
    }

    if (createProject) {
      const proj = await Project.create({
        ownerId: user.userId,
        workspaceId: ref.workspaceId,
        title: concept.title,
        description: `Original project inspired by reference "${ref.title}"`,
        projectType: 'reference',
        platform,
        aspectRatio: String(out.structuredPromptJson?.aspectRatio || '9:16'),
        researchNotes: concept.content,
        referenceIds: [String(ref._id)],
        linkedAssetIds: createdAssetId ? [createdAssetId] : [],
        status: 'planning',
        outputs: [
          {
            id: `out-${Date.now()}`,
            title: `${concept.title} — Output 01`,
            aspectRatio: String(out.structuredPromptJson?.aspectRatio || '9:16'),
            script: concept.content,
            editingStatus: 'pending',
            reviewStatus: 'pending',
            exportStatus: 'not_exported',
            publishingStatus: 'unpublished',
            createdAt: new Date().toISOString(),
          },
        ],
      });
      createdProjectId = String(proj._id);
      ref.linkedProjectIds.push(createdProjectId);
      ref.usageCount += 1;
      ref.lastUsedAt = new Date();
    }

    ref.generatedConcepts = [concept, ...(ref.generatedConcepts || [])].slice(0, 10);
    await ref.save();

    return NextResponse.json(
      {
        data: {
          concept,
          createdAssetId,
          createdTemplateId,
          createdProjectId,
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error('Generate concept error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to generate concept' },
      { status: 500 }
    );
  }
}
