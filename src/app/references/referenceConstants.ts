export const REFERENCE_CATEGORIES = [
  'Gaming',
  'UGC Content',
  'Affiliate Marketing',
  'Faceless Content',
  'Fashion',
  'Beauty and Skincare',
  'Product Advertisements',
  'Podcast Clipping',
  'Educational Content',
  'Entertainment',
  'Motion Graphics',
  'Video Editing',
  'Hooks',
  'Scripts',
  'Storytelling',
  'Captions',
  'Thumbnails',
  'Audio Inspiration',
  'Branding',
  'Competitor Research',
  'AI Prompts',
  'Website Inspiration',
  'Custom',
] as const;

export const REFERENCE_PURPOSES = [
  'Opening hook inspiration',
  'Caption animation',
  'Video editing style',
  'Product demonstration',
  'Storytelling structure',
  'Camera movement',
  'Motion graphics',
  'Transition inspiration',
  'Background music',
  'Voiceover style',
  'Thumbnail design',
  'UGC advertisement inspiration',
  'Affiliate content structure',
  'Competitor research',
  'AI prompt inspiration',
] as const;

export const ANALYSIS_MODES = [
  { id: 'detailed', label: 'Detailed Multimodal Analysis' },
  { id: 'quick', label: 'Quick Analysis' },
  { id: 'hook', label: 'Hook Analysis' },
  { id: 'script', label: 'Script & Storytelling' },
  { id: 'editing', label: 'Editing & Pacing' },
  { id: 'visual', label: 'Visual & Color' },
  { id: 'audio', label: 'Audio & Voiceover' },
  { id: 'motion', label: 'Motion & Captions' },
  { id: 'ugc', label: 'UGC Ad Breakdown' },
  { id: 'affiliate', label: 'Affiliate Conversion' },
  { id: 'competitor', label: 'Competitor Strategy' },
] as const;

export const GENERATION_KINDS = [
  { id: 'hook', label: 'New Original Hook' },
  { id: 'script', label: 'Original Script' },
  { id: 'storyboard', label: 'Storyboard Outline' },
  { id: 'concept', label: 'Original Content Concept' },
  { id: 'ugc_concept', label: 'UGC Product Concept' },
  { id: 'affiliate_concept', label: 'Affiliate Video Concept' },
  { id: 'gaming_concept', label: 'Gaming Highlight Concept' },
  { id: 'motion_concept', label: 'Motion / Caption Concept' },
  { id: 'ai_image_prompt', label: 'Structured AI Image Prompt' },
  { id: 'ai_video_prompt', label: 'Structured AI Video Prompt' },
  { id: 'cta_variations', label: 'CTA Variations' },
] as const;

export interface ReferenceItem {
  _id: string;
  title: string;
  referenceType: 'external_url' | 'upload' | 'text';
  category: string;
  purposes: string[];
  description: string;
  sourcePlatform: string;
  sourceUrl?: string;
  creatorName?: string;
  sourceAssetId?: string;
  thumbnailUrl?: string;
  durationSec?: number;
  textContent?: string;
  transcript?: string;
  personalNotes?: string;
  tags: string[];
  workspaceId?: string;
  collectionIds: string[];
  linkedProjectIds: string[];
  linkedCampaignIds: string[];
  linkedProductIds: string[];
  linkedTemplateIds: string[];
  verifiedMetrics?: {
    views?: number | null;
    likes?: number | null;
    comments?: number | null;
    publishedAt?: string | null;
    dataSource: 'youtube_api' | 'manual' | 'unavailable';
    verificationStatus: 'verified_api' | 'manual' | 'unavailable';
  };
  usageRights?: { status: string; attribution?: string; notes?: string };
  analysisStatus: 'pending' | 'processing' | 'completed' | 'failed';
  analysisError?: string;
  analysisHistory?: any[];
  generatedConcepts?: any[];
  isFavorite: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CollectionItem {
  _id: string;
  name: string;
  description: string;
  workspaceId?: string;
  coverImageUrl?: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}
