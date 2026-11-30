import { UgcCategory } from '@/models/UgcProject';

export function buildLocalProductAnalysis(input: {
  productName: string;
  category: UgcCategory;
  description: string;
  benefits?: string[];
  audience?: string;
}) {
  const name = input.productName.trim() || 'Your Product';
  const benefits = (input.benefits || []).filter(Boolean);
  const desc = input.description.trim();

  return {
    summary: `Local rule-based product brief analysis for "${name}" (${input.category}). Ready for UGC concept & storyboard generation.`,
    sellingPoints:
      benefits.length > 0
        ? benefits
        : [
            `Solves everyday friction in ${input.category.toLowerCase()}`,
            `Fast visible value for ${input.audience || 'modern short-form buyers'}`,
            desc ? desc.slice(0, 120) : `Clean design and easy daily use`,
          ],
    visualAngles: [
      `Unboxing & first-impression reaction holding ${name}`,
      `Close-up macro texture/detail shot of ${name} in natural daylight`,
      `Real-life before/after or active demonstration`,
    ],
    hookIdeas: [
      `I tested ${name} for 7 days — here is the honest result.`,
      `Stop overpaying for ${input.category.toLowerCase()} until you see ${name}.`,
      `3 reasons ${name} replaced my old routine.`,
    ],
  };
}

export function buildLocalUgcConcept(input: {
  productName: string;
  category: UgcCategory;
  description: string;
  audience: string;
  tone: string;
  platform: string;
  characterName: string;
}) {
  const product = input.productName.trim() || 'this product';
  const creator = input.characterName.trim() || 'Creator';
  const hook = `I tried ${product} so you don't have to guess — watch what happened.`;
  const cta = `Tap the link below to grab ${product} while it's in stock.`;

  const script = [
    `[0-3s Hook] ${hook}`,
    `[3-8s Intro] If you've been looking for better ${input.category.toLowerCase()}, meet ${product}.`,
    `[8-18s Demo] Watch how ${creator} uses ${product} in real time — ${input.description.slice(0, 90) || 'zero complicated steps'}.`,
    `[18-26s Proof] The biggest win for ${input.audience} is how effortless it feels every day.`,
    `[26-30s CTA] ${cta}`,
  ].join('\n');

  return {
    title: `${product} — Authentic 30s ${input.platform} UGC Ad`,
    angle: 'Problem → Real-Time Demo → Social Proof → Direct CTA',
    hook,
    cta,
    adFormat: 'Creator Talking-Head + B-Roll Product Demo (9:16)',
    script,
    variations: [
      {
        label: 'Variation A · Curiosity Hook',
        hook: `Why is everyone switching to ${product} right now?`,
        angle: 'Trend curiosity + rapid hands-on demo',
        cta: `Check the link to try ${product} today.`,
      },
      {
        label: 'Variation B · Problem-Solution',
        hook: `Still struggling with ${input.category.toLowerCase()}? Fix it in 10 seconds.`,
        angle: 'Pain-point callout + before/after payoff',
        cta: `Grab ${product} using the link in bio.`,
      },
      {
        label: 'Variation C · Honest Review',
        hook: `Unfiltered review of ${product} after 1 week of daily use.`,
        angle: 'Skeptic-to-believer authentic testimonial',
        cta: `See current pricing at the link below.`,
      },
    ],
  };
}

export function buildExternalWorkflowPrompts(input: {
  sceneNumber: number;
  purpose: string;
  duration: number;
  visualDescription: string;
  cameraMovement: string;
  characterSummary: string;
  productSummary: string;
}) {
  const consistencyAnchor = [
    input.characterSummary ? `Character consistency: ${input.characterSummary}.` : '',
    input.productSummary ? `Product consistency: ${input.productSummary}.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return {
    googleFlowPrompt: `Vertical 9:16 video clip (${input.duration}s), Scene ${input.sceneNumber} (${input.purpose}). ${input.visualDescription}. Camera movement: ${input.cameraMovement}. ${consistencyAnchor} Natural UGC smartphone lighting, realistic motion, no text overlays.`,
    adobeFireflyPrompt: `Photorealistic 9:16 keyframe image for Scene ${input.sceneNumber} (${input.purpose}): ${input.visualDescription}. ${consistencyAnchor} Soft natural daylight, crisp focus, creator lifestyle aesthetic.`,
  };
}
