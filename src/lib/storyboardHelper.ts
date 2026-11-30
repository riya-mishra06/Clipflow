import { Scene, IScene } from '@/models/Scene';

export interface GeneratedSceneDraft {
  sceneNumber: number;
  startTime: number;
  endTime: number;
  duration: number;
  purpose: string;
  script: string;
  visualDescription: string;
  generationPrompt: string;
  cameraMovement: string;
}

/**
 * Recomputes sequential sceneNumber (1..N), startTime, and endTime from each scene's duration
 * and persists the updated timings in MongoDB.
 */
export async function recomputeAndPersistScenes(storyboardId: string): Promise<{
  scenes: IScene[];
  totalUsedDuration: number;
}> {
  const scenes = await Scene.find({ storyboardId }).sort({ sceneNumber: 1, createdAt: 1 });
  let cursor = 0;
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const dur = Math.max(1, Number(s.duration) || 1);
    s.sceneNumber = i + 1;
    s.startTime = Number(cursor.toFixed(1));
    cursor += dur;
    s.endTime = Number(cursor.toFixed(1));
    s.duration = dur;
    await s.save();
  }
  return { scenes, totalUsedDuration: Number(cursor.toFixed(1)) };
}

/**
 * Validates that adding or updating scene durations does not exceed the storyboard's totalDuration.
 */
export function validateStoryboardDuration(
  sceneDurations: number[],
  maxTotalDuration: number
): { valid: boolean; totalUsed: number; error?: string } {
  const totalUsed = Number(
    sceneDurations.reduce((acc, d) => acc + Math.max(0, Number(d) || 0), 0).toFixed(1)
  );
  if (totalUsed > maxTotalDuration + 0.01) {
    return {
      valid: false,
      totalUsed,
      error: `Total scene duration (${totalUsed}s) exceeds storyboard limit (${maxTotalDuration}s). Increase storyboard duration or shorten scenes.`,
    };
  }
  return { valid: true, totalUsed };
}

/**
 * Builds a structured, duration-proportional local rule-based storyboard plan ($0 cost).
 * Mirrors the Phase 08 example structure (Hook -> Intro -> Demo -> Benefits -> CTA)
 * scaled cleanly to 10s, 15s, 30s, 60s, or custom durations.
 */
export function buildLocalStoryboardPlan(input: {
  title: string;
  concept?: string;
  totalDuration: number;
  platform?: string;
  productName?: string;
  characterName?: string;
}): {
  hook: string;
  cta: string;
  script: string;
  scenes: GeneratedSceneDraft[];
} {
  const total = Math.max(5, Math.min(300, Math.round(input.totalDuration || 30)));
  const subject = input.productName?.trim() || input.title.trim() || 'the product';
  const creator = input.characterName?.trim() || 'Creator';
  const concept = (input.concept || '').trim();
  const platform = input.platform || 'Instagram Reels & YouTube Shorts';

  // Proportional 5-beat template matching Phase 08 spec (3/5/10/8/4 for 30s)
  const weights = [
    { ratio: 3 / 30, purpose: 'Attention-grabbing hook', camera: 'Tight push-in' },
    { ratio: 5 / 30, purpose: 'Product introduction', camera: 'Eye-level medium shot' },
    { ratio: 10 / 30, purpose: 'Product demonstration', camera: 'Close-up macro pan' },
    { ratio: 8 / 30, purpose: 'Benefits & visual proof', camera: 'Split-screen / handheld' },
    { ratio: 4 / 30, purpose: 'Call to action', camera: 'Slow zoom out' },
  ];

  // For very short durations (< 12s), use 3 beats instead of 5
  const activeWeights = total < 12 ? [weights[0], weights[2], weights[4]] : weights;
  const weightSum = activeWeights.reduce((acc, w) => acc + w.ratio, 0);

  const durations = activeWeights.map((w) =>
    Math.max(1, Math.round((w.ratio / weightSum) * total))
  );
  // Adjust last scene so sum matches totalDuration exactly
  const currentSum = durations.reduce((a, b) => a + b, 0);
  durations[durations.length - 1] = Math.max(1, durations[durations.length - 1] + (total - currentSum));

  const hookLine = concept
    ? `Stop scrolling — here is how ${subject} solves ${concept.slice(0, 60)}.`
    : `Stop scrolling if you haven't tried ${subject} yet.`;
  const ctaLine = `Tap the link below to try ${subject} today.`;

  const scriptByPurpose: Record<string, { script: string; visual: string; prompt: string }> = {
    'Attention-grabbing hook': {
      script: hookLine,
      visual: `${creator} directly addresses camera with expressive reaction and ${subject} in frame.`,
      prompt: `Vertical 9:16 creator hook shot for ${platform}, ${creator} holding ${subject}, crisp natural lighting, shallow depth of field`,
    },
    'Product introduction': {
      script: `Meet ${subject} — designed for fast, everyday results without the usual hassle.`,
      visual: `Clean reveal of ${subject} on a minimalist desk or vanity setup.`,
      prompt: `Clean studio product reveal of ${subject}, soft daylight, sharp focus, modern aesthetic`,
    },
    'Product demonstration': {
      script: `Watch how simple it is to use ${subject} in real time — zero guesswork.`,
      visual: `Hands-on close-up demonstration showing ${subject} in action.`,
      prompt: `Close-up POV demonstration of ${subject} in active use, crisp detail, smooth motion`,
    },
    'Benefits & visual proof': {
      script: `The biggest difference is consistency: cleaner workflow, better results, every single day.`,
      visual: `Before/after or side-by-side visual proof with bold on-screen benefit callouts.`,
      prompt: `Dynamic lifestyle montage showcasing ${subject} benefits, warm natural tones, kinetic caption space`,
    },
    'Call to action': {
      script: ctaLine,
      visual: `${creator} smiles holding ${subject} next to clear CTA text overlay.`,
      prompt: `Final hero shot of ${creator} with ${subject}, clean composition with lower-third CTA safe zone`,
    },
  };

  let cursor = 0;
  const scenes: GeneratedSceneDraft[] = activeWeights.map((w, idx) => {
    const dur = durations[idx];
    const start = cursor;
    const end = cursor + dur;
    cursor = end;
    const tpl = scriptByPurpose[w.purpose];
    return {
      sceneNumber: idx + 1,
      startTime: start,
      endTime: end,
      duration: dur,
      purpose: w.purpose,
      script: tpl.script,
      visualDescription: tpl.visual,
      generationPrompt: tpl.prompt,
      cameraMovement: w.camera,
    };
  });

  return {
    hook: hookLine,
    cta: ctaLine,
    script: scenes.map((s) => `[Scene ${s.sceneNumber} · ${s.duration}s] ${s.script}`).join('\n'),
    scenes,
  };
}
