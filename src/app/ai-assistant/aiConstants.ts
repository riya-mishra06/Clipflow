import type { UniversalInputItem } from '@/lib/inputDetector';

export type SupportedApiTask =
  | 'multimodal_analysis'
  | 'clip_moment_analysis'
  | 'hook_generation'
  | 'document_analysis'
  | 'website_analysis'
  | 'caption_seo';

export type ExecutionMode = 'local_free' | 'direct_api' | 'manual_assisted';

export type AiTab = 'chat' | 'tools' | 'history' | 'saved';

export type SavedOutputCategory =
  | 'Scripts'
  | 'Hooks'
  | 'Captions'
  | 'Prompts'
  | 'Storyboards'
  | 'UGC'
  | 'Plans'
  | 'Analysis'
  | 'Strategies';

export interface AISuggestionItem {
  title?: string;
  startSec?: number;
  endSec?: number;
  hook?: string;
  caption?: string;
  hashtags?: string[];
  seoKeywords?: string[];
  reason?: string;
  score?: number;
}

export interface AIStructuredOutput {
  summary?: string;
  suggestions?: AISuggestionItem[];
  manualPromptPack?: string;
  raw?: unknown;
  [key: string]: unknown;
}

export interface AIGenerationRecord {
  _id: string;
  taskType: string;
  executionMode: ExecutionMode;
  provider?: string;
  model?: string;
  status: string;
  promptText?: string;
  platform?: string;
  tone?: string;
  projectId?: string;
  clippingSessionId?: string;
  estimatedCostUsd?: number;
  actualCostUsd?: number;
  outputJson?: AIStructuredOutput;
  errorMessage?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AIBudgetInfo {
  monthlyLimitUsd: number;
  reservedUsd: number;
  spentUsd: number;
  periodKey: string;
}

export interface WorkspaceOption {
  _id: string;
  name: string;
}

export interface ResourceOption {
  id: string;
  label: string;
  subtitle?: string;
  kind: 'project' | 'reference' | 'campaign' | 'ugc' | 'clipping';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  taskType?: SupportedApiTask | null;
  toolId?: string;
  toolTitle?: string;
  executionMode?: ExecutionMode;
  provider?: string;
  status?: string;
  generationId?: string;
  inputs?: UniversalInputItem[];
  structuredOutput?: AIStructuredOutput | null;
  manualPromptPack?: string;
  errorMessage?: string;
  isPromptOnly?: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  workspaceId: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface SavedOutputItem {
  id: string;
  title: string;
  category: SavedOutputCategory;
  content: string;
  structuredOutput?: AIStructuredOutput | null;
  taskType?: string;
  platform?: string;
  createdAt: string;
  sourceGenerationId?: string;
  persistence: 'session_draft';
}

export type ToolCategoryId =
  | 'analysis'
  | 'writing'
  | 'visuals'
  | 'ugc'
  | 'strategy'
  | 'audio';

export interface CreativeToolDefinition {
  id: string;
  category: ToolCategoryId;
  title: string;
  description: string;
  supportedApiTask: SupportedApiTask | null;
  defaultSavedCategory: SavedOutputCategory;
  defaultPlatform?: string;
  defaultTone?: string;
  fields: Array<'platform' | 'tone' | 'duration' | 'audience' | 'cta' | 'visualStyle' | 'language'>;
  promptTemplate: string;
}

export const SUPPORTED_API_TASKS: Array<{
  value: SupportedApiTask;
  label: string;
  description: string;
}> = [
  {
    value: 'multimodal_analysis',
    label: 'Multimodal Analysis',
    description: 'Analyze video, audio, images, links, and creative briefs together.',
  },
  {
    value: 'clip_moment_analysis',
    label: 'Clip Moment Analysis',
    description: 'Identify high-retention timestamps, hooks, and cut windows.',
  },
  {
    value: 'hook_generation',
    label: 'Hook Generation',
    description: 'Generate scroll-stopping opening hooks tailored to platform and tone.',
  },
  {
    value: 'caption_seo',
    label: 'Caption & SEO',
    description: 'Generate social captions, hashtags, and searchable keywords.',
  },
  {
    value: 'document_analysis',
    label: 'Document Analysis',
    description: 'Extract actionable takeaways, structure, and briefs from documents.',
  },
  {
    value: 'website_analysis',
    label: 'Website & Landing Analysis',
    description: 'Audit landing pages or product URLs for angles, messaging, and hooks.',
  },
];

export const EXECUTION_MODES: Array<{
  value: ExecutionMode;
  label: string;
  badge: string;
  description: string;
}> = [
  {
    value: 'local_free',
    label: 'Local / Free',
    badge: 'No API Cost',
    description: 'Runs local heuristics and zero-cost extraction without paid provider billing.',
  },
  {
    value: 'direct_api',
    label: 'Direct AI API',
    badge: 'Paid Approval',
    description: 'Executes configured provider models (requires explicit paid-execution approval).',
  },
  {
    value: 'manual_assisted',
    label: 'Manual Assisted',
    badge: 'Prompt + JSON',
    description: 'Generates a structured prompt pack you can run externally and import back as JSON.',
  },
];

export const TOOL_CATEGORIES: Array<{
  id: ToolCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'analysis',
    label: 'A. Content & Video Analysis',
    shortLabel: 'Analysis',
    description: 'Multimodal breakdowns, clip moments, documents, and landing page audits.',
  },
  {
    id: 'writing',
    label: 'B. Writing & Scripts',
    shortLabel: 'Writing',
    description: 'Viral hooks, captions, SEO keywords, and structured creator scripts.',
  },
  {
    id: 'visuals',
    label: 'C. Visual & Prompt Engineering',
    shortLabel: 'Visual Prompts',
    description: 'Image, video, motion, and thumbnail prompt blueprints.',
  },
  {
    id: 'ugc',
    label: 'D. UGC & Product Marketing',
    shortLabel: 'UGC & Ads',
    description: 'Product angles, creator testimonials, and conversion ad briefs.',
  },
  {
    id: 'strategy',
    label: 'E. Strategy & Growth',
    shortLabel: 'Strategy',
    description: 'Content calendars, trend adaptation, and cross-platform repurposing.',
  },
  {
    id: 'audio',
    label: 'F. Audio & Post-Production',
    shortLabel: 'Audio & Post',
    description: 'SFX briefs, pacing rhythm, subtitle styling, and delivery checklists.',
  },
];

export const CREATIVE_TOOLS: CreativeToolDefinition[] = [
  // A. Content & Video Analysis
  {
    id: 'tool-multimodal-analysis',
    category: 'analysis',
    title: 'Multimodal Content Analyzer',
    description: 'Analyze attached videos, images, links, or briefs for key takeaways and creative direction.',
    supportedApiTask: 'multimodal_analysis',
    defaultSavedCategory: 'Analysis',
    defaultPlatform: 'TikTok',
    defaultTone: 'Sharp & Analytical',
    fields: ['platform', 'tone', 'audience'],
    promptTemplate: 'Analyze the attached media and context. Summarize core message, pacing, visual strengths, and actionable next steps.',
  },
  {
    id: 'tool-clip-moments',
    category: 'analysis',
    title: 'Clip Moment Finder',
    description: 'Detect standout timestamps, start/end clip windows, and retention hooks.',
    supportedApiTask: 'clip_moment_analysis',
    defaultSavedCategory: 'Analysis',
    defaultPlatform: 'YouTube Shorts',
    defaultTone: 'High-Retention',
    fields: ['platform', 'duration', 'tone'],
    promptTemplate: 'Identify the strongest short-form clip moments with start/end seconds, opening hooks, and why each moment retains viewers.',
  },
  {
    id: 'tool-document-analysis',
    category: 'analysis',
    title: 'Document & Brief Analyzer',
    description: 'Turn PDFs, scripts, or campaign briefs into structured creator talking points.',
    supportedApiTask: 'document_analysis',
    defaultSavedCategory: 'Analysis',
    defaultPlatform: 'YouTube',
    defaultTone: 'Clear & Structured',
    fields: ['platform', 'audience', 'tone'],
    promptTemplate: 'Extract key messaging pillars, audience objections, and usable video angles from this document or brief.',
  },
  {
    id: 'tool-website-analysis',
    category: 'analysis',
    title: 'Website & Product URL Audit',
    description: 'Inspect a website or product URL to extract value propositions and content angles.',
    supportedApiTask: 'website_analysis',
    defaultSavedCategory: 'Analysis',
    defaultPlatform: 'Instagram Reels',
    defaultTone: 'Conversion-Focused',
    fields: ['platform', 'audience', 'cta'],
    promptTemplate: 'Analyze the target website or product URL and propose high-converting creator angles, hooks, and proof points.',
  },

  // B. Writing & Scripts
  {
    id: 'tool-hook-gen',
    category: 'writing',
    title: 'Viral Hook Generator',
    description: 'Generate curiosity-gap, contrarian, and outcome-driven opening hooks.',
    supportedApiTask: 'hook_generation',
    defaultSavedCategory: 'Hooks',
    defaultPlatform: 'TikTok',
    defaultTone: 'Bold & Punchy',
    fields: ['platform', 'tone', 'audience', 'cta'],
    promptTemplate: 'Generate 8 scroll-stopping 3-second opening hooks with visual framing ideas and retention rationale.',
  },
  {
    id: 'tool-caption-seo',
    category: 'writing',
    title: 'Caption, Hashtag & SEO Builder',
    description: 'Craft platform-native captions, searchable keywords, and balanced hashtag sets.',
    supportedApiTask: 'caption_seo',
    defaultSavedCategory: 'Captions',
    defaultPlatform: 'Instagram Reels',
    defaultTone: 'Engaging & Conversational',
    fields: ['platform', 'tone', 'cta', 'language'],
    promptTemplate: 'Write optimized social captions, searchable SEO keywords, and targeted hashtags for this topic.',
  },
  {
    id: 'tool-short-script',
    category: 'writing',
    title: 'Short-Form Script Blueprint',
    description: 'Configure a 30–60s beat-by-beat creator script prompt (Prompt Builder).',
    supportedApiTask: null,
    defaultSavedCategory: 'Scripts',
    defaultPlatform: 'TikTok',
    defaultTone: 'Fast-Paced',
    fields: ['platform', 'duration', 'tone', 'audience', 'cta'],
    promptTemplate: 'Write a beat-by-beat short-form script with [0-3s Hook], [3-15s Problem/Setup], [15-40s Value/Demo], and [40-50s CTA].',
  },
  {
    id: 'tool-storyboard-script',
    category: 'writing',
    title: 'Storyboard Scene Writer',
    description: 'Structure scene-by-scene shot lists, VO lines, and on-screen text prompts.',
    supportedApiTask: null,
    defaultSavedCategory: 'Storyboards',
    defaultPlatform: 'YouTube Shorts',
    defaultTone: 'Cinematic',
    fields: ['platform', 'duration', 'visualStyle', 'tone'],
    promptTemplate: 'Create a 6-scene storyboard table with Scene #, Shot Type, Visual Action, On-Screen Text, and Voiceover.',
  },

  // C. Visual & Prompt Engineering
  {
    id: 'tool-image-prompt',
    category: 'visuals',
    title: 'AI Image Prompt Engineer',
    description: 'Build detailed lighting, lens, composition, and Studio Obsidian art-direction prompts.',
    supportedApiTask: null,
    defaultSavedCategory: 'Prompts',
    defaultPlatform: 'YouTube',
    defaultTone: 'Editorial',
    fields: ['visualStyle', 'platform', 'tone'],
    promptTemplate: 'Craft a production-ready AI image prompt specifying subject, framing, lens, lighting, color palette, and negative constraints.',
  },
  {
    id: 'tool-video-prompt',
    category: 'visuals',
    title: 'AI Video Generation Prompt',
    description: 'Design camera motion, subject physics, and temporal continuity prompts.',
    supportedApiTask: null,
    defaultSavedCategory: 'Prompts',
    defaultPlatform: 'Instagram Reels',
    defaultTone: 'Dynamic',
    fields: ['duration', 'visualStyle', 'platform'],
    promptTemplate: 'Write a generative video prompt detailing camera movement, subject action, environment lighting, and pacing.',
  },
  {
    id: 'tool-thumbnail-concept',
    category: 'visuals',
    title: 'Thumbnail Concept Director',
    description: 'Plan high-CTR thumbnail focal points, contrast, and 3-word text overlays.',
    supportedApiTask: null,
    defaultSavedCategory: 'Prompts',
    defaultPlatform: 'YouTube',
    defaultTone: 'High-Contrast',
    fields: ['audience', 'visualStyle', 'cta'],
    promptTemplate: 'Propose 3 YouTube thumbnail concepts with foreground subject, emotion, background contrast, and max 3-word overlay text.',
  },

  // D. UGC & Product Marketing
  {
    id: 'tool-ugc-script',
    category: 'ugc',
    title: 'UGC Creator Ad Script',
    description: 'Build authentic problem-agitate-solve UGC scripts with B-roll cues.',
    supportedApiTask: null,
    defaultSavedCategory: 'UGC',
    defaultPlatform: 'TikTok',
    defaultTone: 'Authentic & Relatable',
    fields: ['platform', 'duration', 'audience', 'cta'],
    promptTemplate: 'Create a native-feeling UGC ad script with 3 hook variations, authentic demo beats, social proof, and a soft CTA.',
  },
  {
    id: 'tool-ad-angles',
    category: 'ugc',
    title: 'Paid Ad Creative Angles',
    description: 'Map persona pain points into testable creative angles and objections.',
    supportedApiTask: null,
    defaultSavedCategory: 'UGC',
    defaultPlatform: 'Instagram Reels',
    defaultTone: 'Persuasive',
    fields: ['audience', 'platform', 'cta'],
    promptTemplate: 'Develop 5 distinct paid social creative angles targeting different buyer awareness stages and objections.',
  },

  // E. Strategy & Growth
  {
    id: 'tool-content-calendar',
    category: 'strategy',
    title: 'Content Calendar Planner',
    description: 'Plan a multi-week publishing cadence across pillars and formats.',
    supportedApiTask: null,
    defaultSavedCategory: 'Plans',
    defaultPlatform: 'Multi-Platform',
    defaultTone: 'Strategic',
    fields: ['platform', 'audience', 'tone'],
    promptTemplate: 'Build a 14-day content calendar balancing education, proof, behind-the-scenes, and conversion posts.',
  },
  {
    id: 'tool-repurposing',
    category: 'strategy',
    title: 'Multi-Platform Repurposing Matrix',
    description: 'Turn one flagship video into Shorts, Reels, carousels, and text threads.',
    supportedApiTask: null,
    defaultSavedCategory: 'Strategies',
    defaultPlatform: 'Multi-Platform',
    defaultTone: 'Practical',
    fields: ['platform', 'audience', 'cta'],
    promptTemplate: 'Map one long-form asset into 5 platform-native derivatives with adapted hooks, aspect ratios, and CTAs.',
  },

  // F. Audio & Post-Production
  {
    id: 'tool-audio-brief',
    category: 'audio',
    title: 'SFX & Music Direction Brief',
    description: 'Specify energy curve, riser timing, stem balance, and mood tags.',
    supportedApiTask: null,
    defaultSavedCategory: 'Plans',
    defaultPlatform: 'TikTok',
    defaultTone: 'Energetic',
    fields: ['duration', 'tone', 'visualStyle'],
    promptTemplate: 'Outline an audio & SFX cue sheet with BPM range, beat drops, transition risers, and voiceover ducking notes.',
  },
  {
    id: 'tool-pacing-checklist',
    category: 'audio',
    title: 'Retention Pacing & Cut Checklist',
    description: 'Structure pattern interrupts, subtitle cadence, and visual resets.',
    supportedApiTask: null,
    defaultSavedCategory: 'Plans',
    defaultPlatform: 'YouTube Shorts',
    defaultTone: 'Sharp',
    fields: ['platform', 'duration'],
    promptTemplate: 'Create a post-production pacing checklist specifying cut frequency, B-roll swaps, kinetic caption highlights, and sound hits.',
  },
];

export const CHAT_STARTER_PROMPTS: Array<{
  title: string;
  subtitle: string;
  taskType: SupportedApiTask;
  prompt: string;
  platform: string;
  tone: string;
}> = [
  {
    title: 'Generate 8 viral hooks',
    subtitle: '3-second openers for Reels & TikTok',
    taskType: 'hook_generation',
    prompt: 'Generate 8 high-retention 3-second opening hooks for a creator productivity workflow video.',
    platform: 'TikTok',
    tone: 'Bold & Punchy',
  },
  {
    title: 'Find top clip moments',
    subtitle: 'Timestamped highlights & retention reasons',
    taskType: 'clip_moment_analysis',
    prompt: 'Analyze the attached video or transcript and identify the best 20–45 second clip moments with hooks.',
    platform: 'YouTube Shorts',
    tone: 'High-Retention',
  },
  {
    title: 'Write Caption & SEO pack',
    subtitle: 'Hooks, keywords & targeted hashtags',
    taskType: 'caption_seo',
    prompt: 'Write 3 caption variations, 10 searchable SEO keywords, and a balanced hashtag set for this content.',
    platform: 'Instagram Reels',
    tone: 'Engaging & Conversational',
  },
  {
    title: 'Audit a product or site URL',
    subtitle: 'Extract value props & UGC angles',
    taskType: 'website_analysis',
    prompt: 'Audit the attached website or product URL and recommend 5 high-converting creator angles and hooks.',
    platform: 'TikTok',
    tone: 'Conversion-Focused',
  },
  {
    title: 'Summarize creative brief',
    subtitle: 'Turn docs into actionable talking points',
    taskType: 'document_analysis',
    prompt: 'Extract the core messaging pillars, target audience pain points, and usable video hooks from this document.',
    platform: 'YouTube',
    tone: 'Clear & Structured',
  },
  {
    title: 'Run multimodal breakdown',
    subtitle: 'Analyze video, image & text together',
    taskType: 'multimodal_analysis',
    prompt: 'Perform a full multimodal creative analysis of the attached inputs and suggest concrete edits.',
    platform: 'YouTube Shorts',
    tone: 'Sharp & Analytical',
  },
];

export const VERIFIED_ROUTES = {
  projects: '/projects',
  newProject: '/projects/new',
  templates: '/templates',
  storyboards: '/storyboards',
  ugc: '/ugc',
  clipping: '/clipping',
  references: '/references',
  assets: '/assets',
  toolkit: '/toolkit',
  audio: '/audio',
  calendar: '/calendar',
  campaigns: '/campaigns',
  trends: '/trends',
} as const;

export const UNAVAILABLE_ROUTES = ['/affiliates', '/analytics', '/jobs/[id]'] as const;

export const SAVED_CATEGORIES: SavedOutputCategory[] = [
  'Scripts',
  'Hooks',
  'Captions',
  'Prompts',
  'Storyboards',
  'UGC',
  'Plans',
  'Analysis',
  'Strategies',
];
