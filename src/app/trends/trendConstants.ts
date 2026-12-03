export type TrendTab =
  | 'discover'
  | 'videos'
  | 'audio_hashtags'
  | 'creators'
  | 'products'
  | 'saved';

export type DataOriginClass =
  | 'verified_trend_api'
  | 'saved_reference'
  | 'user_provided'
  | 'existing_campaign'
  | 'existing_ugc'
  | 'ai_insight';

export type SourceVerificationStatus =
  | 'Verified API Data'
  | 'User-Provided Data'
  | 'Saved Reference'
  | 'AI-Generated Insight'
  | 'Data Unavailable'
  | 'Integration Pending';

export type PlatformSupportLevel = 'supported_inspection' | 'manual_only' | 'integration_pending';

export interface PlatformOption {
  id: string;
  label: string;
  supportLevel: PlatformSupportLevel;
  note: string;
}

export interface HistoricalSnapshot {
  date: string;
  views?: number;
  likes?: number;
  comments?: number;
  engagementRate?: number;
  popularityScore?: number;
}

export interface TrendResearchItem {
  id: string;
  title: string;
  itemType: 'video' | 'topic' | 'audio' | 'hashtag' | 'creator' | 'product';
  originClass: DataOriginClass;
  verificationStatus: SourceVerificationStatus;
  platform: string;
  niche: string;
  format?: string;
  sourceUrl?: string;
  thumbnailUrl?: string;
  creatorName?: string;
  creatorHandle?: string;
  creatorUrl?: string;
  description?: string;
  observations?: string;
  hookText?: string;
  hookCategory?: string;
  editingStyle?: string;
  audioName?: string;
  hashtags?: string[];
  tags?: string[];
  durationSec?: number | null;
  publishedAt?: string | null;
  lastUpdatedAt?: string | null;
  workspaceId?: string;
  referenceId?: string;
  assetId?: string;
  projectId?: string;
  campaignId?: string;
  ugcId?: string;
  // Verified or user-provided metrics (never fabricated)
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
  engagementRate?: number | null;
  growthRate?: number | null;
  metricsAreUserProvided?: boolean;
  historicalSnapshots?: HistoricalSnapshot[];
  isFavorite?: boolean;
  collectionName?: string;
  // Product / Audio specific optional fields
  brand?: string;
  priceLabel?: string;
  affiliateStatus?: string;
  commissionLabel?: string;
  usageRights?: string;
}

export interface CampaignRecord {
  _id: string;
  title: string;
  brand: string;
  category?: string;
  payoutModel?: string;
  baseRate?: number;
  ratePer1kViews?: number;
  estPool?: string;
  aspectRatio?: string;
  difficulty?: string;
  brief?: string;
  tags?: string[];
  availability?: string;
  createdAt?: string;
}

export interface UgcRecord {
  _id: string;
  title?: string;
  productName?: string;
  brand?: string;
  category?: string;
  status?: string;
  productUrl?: string;
  imageUrl?: string;
  workspaceId?: string;
  createdAt?: string;
}

export interface WorkspaceOption {
  _id: string;
  name: string;
}

export const PLATFORM_OPTIONS: PlatformOption[] = [
  { id: 'All Platforms', label: 'All Platforms', supportLevel: 'supported_inspection', note: 'All sources' },
  {
    id: 'YouTube Shorts',
    label: 'YouTube Shorts',
    supportLevel: 'supported_inspection',
    note: 'URL metadata inspection supported; live trend feed pending',
  },
  {
    id: 'YouTube Long-form',
    label: 'YouTube Long-form',
    supportLevel: 'supported_inspection',
    note: 'URL metadata inspection supported; live trend feed pending',
  },
  {
    id: 'Instagram Reels',
    label: 'Instagram Reels',
    supportLevel: 'manual_only',
    note: 'Manual entry & Reference Library only',
  },
  {
    id: 'TikTok',
    label: 'TikTok',
    supportLevel: 'manual_only',
    note: 'Manual entry & Reference Library only',
  },
  {
    id: 'Facebook',
    label: 'Facebook',
    supportLevel: 'integration_pending',
    note: 'Integration pending',
  },
  {
    id: 'Pinterest',
    label: 'Pinterest',
    supportLevel: 'integration_pending',
    note: 'Integration pending',
  },
  {
    id: 'X',
    label: 'X',
    supportLevel: 'integration_pending',
    note: 'Integration pending',
  },
  {
    id: 'Google Trends',
    label: 'Google Trends',
    supportLevel: 'integration_pending',
    note: 'Integration pending',
  },
  {
    id: 'Other Sources',
    label: 'Other Sources',
    supportLevel: 'manual_only',
    note: 'Manual research entry',
  },
];

export const NICHE_OPTIONS = [
  'All Niches',
  'Gaming',
  'Technology & AI',
  'Fashion',
  'Beauty & Makeup',
  'Skincare',
  'Fitness',
  'Food',
  'Travel',
  'Lifestyle',
  'Finance',
  'Education',
  'Entertainment',
  'Motivation',
  'Business',
  'Custom niche',
];

export const CONTENT_FORMATS = [
  'All Formats',
  'Faceless content',
  'Podcast clips',
  'Gaming highlights',
  'UGC videos',
  'Product demonstrations',
  'Before and after',
  'Storytelling',
  'Tutorials',
  'Reaction videos',
  'AI-generated content',
  'Educational shorts',
];

export const HOOK_CATEGORIES = [
  {
    id: 'Curiosity hooks',
    description: 'Open an information gap in the first 2–3 seconds without giving away the payoff.',
  },
  {
    id: 'Question hooks',
    description: 'Direct viewer-targeted questions that trigger immediate self-identification.',
  },
  {
    id: 'Visual pattern interrupts',
    description: 'Unexpected framing, prop movement, or jump-cut contrast at 0:00.',
  },
  {
    id: 'Problem-solution hooks',
    description: 'Name a specific friction point immediately, then tease the fix.',
  },
  {
    id: 'Storytelling hooks',
    description: 'In-medias-res narrative opener anchored by a clear stake or turning point.',
  },
  {
    id: 'Product demonstration hooks',
    description: 'Show the outcome or tactile before/after transformation in frame one.',
  },
];

export const EDITING_STYLES = [
  'Speed ramps',
  'Split-screen videos',
  'Motion graphics',
  'Animated subtitles',
  'Fast-paced cuts',
  'Cinematic editing',
  'Zoom transitions',
  'Loop-based editing',
  'B-roll storytelling',
];

export const PRODUCT_CATEGORIES = [
  'All Categories',
  'Clothing & Fashion',
  'Makeup',
  'Skincare',
  'Haircare',
  'Jewellery',
  'Accessories',
  'Electronics',
  'Home & Lifestyle',
  'Fitness',
  'Food',
  'Other Products',
];

export const TIME_RANGE_OPTIONS = [
  { value: 'all', label: 'Any Time' },
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
];

export const SORT_OPTIONS = [
  { value: 'recent', label: 'Most recent', requiresMetrics: false },
  { value: 'saved', label: 'Recently saved', requiresMetrics: false },
  { value: 'relevant', label: 'Most relevant', requiresMetrics: false },
  { value: 'views', label: 'Most viewed', requiresMetrics: true },
  { value: 'engagement', label: 'Highest engagement', requiresMetrics: true },
  { value: 'growth', label: 'Fastest growing', requiresMetrics: true },
];

export const VERIFIED_ROUTES = {
  aiAssistant: '/ai-assistant',
  references: '/references',
  assets: '/assets',
  assetsUpload: '/assets/upload',
  audio: '/audio',
  toolkit: '/toolkit',
  templates: '/templates',
  newProject: '/projects/new',
  projects: '/projects',
  clipping: '/clipping',
  storyboards: '/storyboards',
  ugc: '/ugc',
  campaigns: '/campaigns',
  calendar: '/calendar',
  workspaces: '/workspaces',
} as const;

export const UNAVAILABLE_ROUTES = {
  affiliates: '/affiliates',
  analytics: '/analytics',
} as const;

export function buildContextHref(
  basePath: string,
  params: Record<string, string | undefined | null>,
): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v && v.trim()) {
      qs.set(k, v.trim());
    }
  });
  const str = qs.toString();
  return str ? `${basePath}?${str}` : basePath;
}

export function formatCompactNumber(val?: number | null): string {
  if (typeof val !== 'number' || Number.isNaN(val)) return 'N/A';
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}K`;
  return String(val);
}

export function formatDuration(sec?: number | null): string {
  if (typeof sec !== 'number' || sec <= 0) return 'N/A';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
