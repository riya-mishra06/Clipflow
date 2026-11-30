import { NextResponse } from 'next/server';
import { z } from 'zod';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { Project } from '@/models/Project';
import { Storyboard } from '@/models/Storyboard';
import { Scene } from '@/models/Scene';
import { AIBudget } from '@/models/AIBudget';
import { AIGeneration } from '@/models/AIGeneration';
import { buildLocalStoryboardPlan } from '@/lib/storyboardHelper';
import { sanitizeUntrustedText } from '@/lib/ai/providers/localProvider';
import { invokeGemini, isGeminiConfigured } from '@/lib/ai/providers/geminiProvider';
import { invokeOpenAI, isOpenAIConfigured } from '@/lib/ai/providers/openaiProvider';

export const dynamic = 'force-dynamic';

const GenerateStoryboardSchema = z.object({
  projectId: z.string().optional(),
  title: z.string().trim().min(2).max(140),
  concept: z.string().max(4000).optional().default(''),
  totalDuration: z.number().min(5).max(300).optional().default(30),
  platform: z.string().max(100).optional().default('Instagram Reels & YouTube Shorts'),
  executionMode: z.enum(['local_free', 'manual_assisted', 'direct_api']).default('local_free'),
  approvedPaidExecution: z.boolean().optional().default(false),
  manualJsonText: z.string().optional(),
  characterName: z.string().max(100).optional().default(''),
  productName: z.string().max(100).optional().default(''),
});

const ImportedStoryboardJsonSchema = z.object({
  hook: z.string().optional().default(''),
  cta: z.string().optional().default(''),
  scenes: z
    .array(
      z.object({
        purpose: z.string().min(1),
        duration: z.number().min(1).max(120),
        script: z.string().optional().default(''),
        visualDescription: z.string().optional().default(''),
        generationPrompt: z.string().optional().default(''),
        cameraMovement: z.string().optional().default('Static'),
      })
    )
    .min(1)
    .max(25),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`ai-storyboard:${user.userId}:${ip}`, 15, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many storyboard generation requests. Retry in ${rate.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const validation = GenerateStoryboardSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || 'Invalid storyboard generation request' },
        { status: 400 }
      );
    }

    const v = validation.data;
    await connectDB();

    const promptPack = [
      `[SYSTEM]\nYou are a short-form video storyboard director. Return ONLY valid JSON: { "hook": string, "cta": string, "scenes": [{ "purpose": string, "duration": number, "script": string, "visualDescription": string, "generationPrompt": string, "cameraMovement": string }] }. Sum of scene durations must be <= ${v.totalDuration}s.`,
      `[REQUEST]\nTitle: ${sanitizeUntrustedText(v.title, 200)}\nPlatform: ${v.platform}\nTarget Duration: ${v.totalDuration}s`,
      v.concept ? `[CONCEPT]\n<<<UNTRUSTED_DATA>>>\n${sanitizeUntrustedText(v.concept, 2000)}\n<<<UNTRUSTED_DATA>>>` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    if (v.executionMode === 'manual_assisted' && !v.manualJsonText?.trim()) {
      const gen = await AIGeneration.create({
        userId: user.userId,
        taskType: 'storyboard_generation',
        provider: 'manual-assisted',
        aiModel: 'external-subscription-prompt-pack',
        mode: 'manual_assisted',
        promptTemplateKey: 'storyboard_generation_v1',
        promptVersion: '1.0.0',
        analysisCoverage: 'text_only',
        promptPreview: promptPack,
        output: { summary: 'Manual storyboard prompt pack ready.', promptPack },
        status: 'awaiting_manual_import',
      });
      return NextResponse.json({ data: { generation: gen, promptPack } }, { status: 200 });
    }

    let planScenes: Array<{
      purpose: string;
      duration: number;
      script: string;
      visualDescription: string;
      generationPrompt: string;
      cameraMovement: string;
    }> = [];
    let hook = '';
    let cta = '';
    let sourceMode: 'rule_based' | 'manual_imported' | 'llm_generated' = 'rule_based';

    if (v.manualJsonText?.trim()) {
      const cleaned = v.manualJsonText.trim().replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      const parsed = ImportedStoryboardJsonSchema.safeParse(JSON.parse(cleaned));
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || 'Invalid imported storyboard JSON' },
          { status: 400 }
        );
      }
      hook = parsed.data.hook;
      cta = parsed.data.cta;
      planScenes = parsed.data.scenes;
      sourceMode = 'manual_imported';
    } else if (v.executionMode === 'direct_api') {
      if (!v.approvedPaidExecution) {
        return NextResponse.json(
          { error: 'Explicit user approval is required before calling external paid AI APIs.' },
          { status: 402 }
        );
      }
      const now = new Date();
      const periodKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
      const budget = await AIBudget.findOneAndUpdate(
        { userId: user.userId, periodKey },
        { $setOnInsert: { userId: user.userId, periodKey, monthlyLimitUsd: 0, reservedUsd: 0, spentUsd: 0 } },
        { upsert: true, new: true }
      );
      if (budget.monthlyLimitUsd <= 0 || budget.spentUsd + budget.reservedUsd >= budget.monthlyLimitUsd) {
        return NextResponse.json(
          { error: 'AI monthly budget limit ($0.00 or exhausted) blocks external paid API calls.' },
          { status: 402 }
        );
      }
      if (!isGeminiConfigured() && !isOpenAIConfigured()) {
        return NextResponse.json(
          { error: 'No external AI provider API key configured. Use local_free or manual_assisted.' },
          { status: 400 }
        );
      }
      const res = isGeminiConfigured()
        ? await invokeGemini(
            'multimodal_analysis',
            {
              promptText: promptPack,
              platform: v.platform,
              tone: 'High Retention',
              transcriptText: '',
              transcriptSegments: [],
              documentExcerpts: [],
              websiteExcerpts: [],
              imageParts: [],
              videoSummaries: [],
              analysisCoverage: 'text_only',
              inputDescriptors: [],
            }
          )
        : await invokeOpenAI('multimodal_analysis', {
            promptText: promptPack,
            platform: v.platform,
            tone: 'High Retention',
            transcriptText: '',
            transcriptSegments: [],
            documentExcerpts: [],
            websiteExcerpts: [],
            imageParts: [],
            videoSummaries: [],
            analysisCoverage: 'text_only',
            inputDescriptors: [],
          });
      const parsed = ImportedStoryboardJsonSchema.safeParse(res.output);
      if (!parsed.success) {
        return NextResponse.json({ error: 'LLM returned invalid storyboard JSON structure' }, { status: 422 });
      }
      hook = parsed.data.hook;
      cta = parsed.data.cta;
      planScenes = parsed.data.scenes;
      sourceMode = 'llm_generated';
    } else {
      const localPlan = buildLocalStoryboardPlan({
        title: v.title,
        concept: v.concept,
        totalDuration: v.totalDuration,
        platform: v.platform,
        productName: v.productName,
        characterName: v.characterName,
      });
      hook = localPlan.hook;
      cta = localPlan.cta;
      planScenes = localPlan.scenes;
      sourceMode = 'rule_based';
    }

    let project = null;
    if (v.projectId && mongoose.Types.ObjectId.isValid(v.projectId)) {
      project = await Project.findOne({ _id: v.projectId, ownerId: user.userId });
    }
    if (!project) {
      project = await Project.create({
        title: v.title,
        kind: 'original',
        status: 'active',
        ownerId: user.userId,
        targetPlatform: v.platform,
        aspectRatio: '9:16 Vertical',
        targetDuration: `${v.totalDuration}s`,
        resolution: '1080x1920',
      });
    }

    const latest = await Storyboard.findOne({ projectId: project._id }).sort({ version: -1 });
    const nextVersion = latest ? latest.version + 1 : 1;

    const storyboard = await Storyboard.create({
      userId: user.userId,
      projectId: project._id,
      title: v.title,
      concept: v.concept,
      script: planScenes.map((s, idx) => `[Scene ${idx + 1} · ${s.duration}s] ${s.script}`).join('\n'),
      hook,
      cta,
      totalDuration: v.totalDuration,
      characterProfile: { name: v.characterName, appearance: '', wardrobe: '', voiceTone: '', referenceAssetIds: [] },
      productProfile: { name: v.productName, category: '', keyBenefits: [], ctaText: cta, referenceAssetIds: [] },
      version: nextVersion,
      approvalStatus: 'DRAFT',
      sourceMode,
    });

    let cursor = 0;
    const createdScenes = await Scene.insertMany(
      planScenes.map((sc, idx) => {
        const dur = Math.max(1, Number(sc.duration) || 3);
        const start = cursor;
        const end = cursor + dur;
        cursor = end;
        return {
          projectId: project._id,
          storyboardId: storyboard._id,
          userId: user.userId,
          sceneNumber: idx + 1,
          startTime: start,
          endTime: end,
          duration: dur,
          purpose: sc.purpose,
          script: sc.script,
          visualDescription: sc.visualDescription,
          generationPrompt: sc.generationPrompt,
          cameraMovement: sc.cameraMovement,
          status: 'PENDING',
          version: 1,
        };
      })
    );

    return NextResponse.json({ data: storyboard, scenes: createdScenes, sourceMode }, { status: 201 });
  } catch (err: any) {
    console.error('AI Storyboard generation error:', err);
    return NextResponse.json({ error: err?.message || 'Storyboard generation failed' }, { status: 500 });
  }
}
