export const TEMPLATE_CATEGORIES = [
  'Video Templates',
  'Gaming Templates',
  'UGC Templates',
  'Affiliate Templates',
  'Faceless Content Templates',
  'Podcast Clipping Templates',
  'Educational Templates',
  'Product Promotion Templates',
  'Script Templates',
  'Storyboard Templates',
  'Motion Graphics Templates',
  'Caption Templates',
  'Audio Templates',
  'Thumbnail Templates',
  'Overlay Templates',
  'Brand Templates',
  'Export Templates',
  'Custom Templates',
] as const;

export const PLATFORM_PROFILES = [
  { label: 'Instagram Reels (1080×1920)', platform: 'Instagram Reels', resolution: '1080x1920', aspectRatio: '9:16', fps: 30 },
  { label: 'YouTube Shorts (1080×1920)', platform: 'YouTube Shorts', resolution: '1080x1920', aspectRatio: '9:16', fps: 30 },
  { label: 'TikTok (1080×1920)', platform: 'TikTok', resolution: '1080x1920', aspectRatio: '9:16', fps: 30 },
  { label: 'Instagram Feed (1080×1350)', platform: 'Instagram Feed', resolution: '1080x1350', aspectRatio: '4:5', fps: 30 },
  { label: 'YouTube Video (1920×1080)', platform: 'YouTube Videos', resolution: '1920x1080', aspectRatio: '16:9', fps: 30 },
  { label: 'HD Vertical (720×1280)', platform: 'Facebook Reels', resolution: '720x1280', aspectRatio: '9:16', fps: 30 },
] as const;

export const STARTER_STRUCTURES: Record<
  string,
  Array<{ title: string; role: string; durationSec: number }>
> = {
  'Gaming Templates': [
    { title: 'Opening Hook', role: 'Opening Hook', durationSec: 3 },
    { title: 'Gameplay Highlight', role: 'Main Content', durationSec: 15 },
    { title: 'Reaction / Commentary', role: 'Supporting Scene', durationSec: 8 },
    { title: 'Follow CTA & Outro', role: 'Call to Action', durationSec: 4 },
  ],
  'UGC Templates': [
    { title: 'Attention Hook', role: 'Opening Hook', durationSec: 3 },
    { title: 'Problem Statement', role: 'Introduction', durationSec: 5 },
    { title: 'Product Demo & Benefits', role: 'Product Demonstration', durationSec: 16 },
    { title: 'Review & CTA', role: 'Call to Action', durationSec: 6 },
  ],
  'Affiliate Templates': [
    { title: 'Product Hook', role: 'Opening Hook', durationSec: 3 },
    { title: 'Product Showcase & Offer', role: 'Product Demonstration', durationSec: 18 },
    { title: 'Shopping CTA', role: 'Call to Action', durationSec: 5 },
  ],
  'Faceless Content Templates': [
    { title: 'Opening Hook', role: 'Opening Hook', durationSec: 3 },
    { title: 'Supporting Footage + Narration', role: 'Main Content', durationSec: 22 },
    { title: 'CTA', role: 'Call to Action', durationSec: 5 },
  ],
  'Podcast Clipping Templates': [
    { title: 'Speaker Hook Statement', role: 'Opening Hook', durationSec: 4 },
    { title: 'Main Discussion Clip', role: 'Main Content', durationSec: 25 },
    { title: 'Outro', role: 'Outro', durationSec: 4 },
  ],
  'Educational Templates': [
    { title: 'Topic Intro', role: 'Introduction', durationSec: 4 },
    { title: 'Explanation & Examples', role: 'Main Content', durationSec: 20 },
    { title: 'Summary & CTA', role: 'Call to Action', durationSec: 6 },
  ],
};

export interface TemplateScene {
  id: string;
  title: string;
  role: string;
  durationSec: number;
  promptOrScript?: string;
  notes?: string;
}

export interface TemplatePlaceholder {
  id: string;
  name: string;
  expectedAssetType: string;
  required: boolean;
  defaultAssetId?: string;
  instructions?: string;
}

export interface TemplateRecord {
  _id: string;
  name: string;
  category: string;
  contentType: string;
  purpose: string;
  description: string;
  tags: string[];
  workspaceId?: string;
  targetPlatform: string;
  defaultDurationSec: number;
  aspectRatio: string;
  scenes: TemplateScene[];
  placeholders: TemplatePlaceholder[];
  visualConfig?: Record<string, any>;
  audioConfig?: Record<string, any>;
  exportConfig?: Record<string, any>;
  version: number;
  usageCount: number;
  isFavorite: boolean;
  isDraft: boolean;
  updatedAt: string;
}

export interface PresetAssetItem {
  _id: string;
  name: string;
  purpose?: string;
  description?: string;
  workspaceId?: string;
  tags: string[];
  configJson?: Record<string, any> | null;
  updatedAt: string;
}

export interface ExportRecordItem {
  _id: string;
  name: string;
  purpose: string;
  workspaceId?: string;
  projectId?: string;
  outputId?: string;
  outputTitle?: string;
  sourceAssetId?: string;
  templateId?: string;
  templateVersion?: number;
  batchId?: string;
  targetPlatform: string;
  format: string;
  exportConfig?: Record<string, any>;
  technicalMetadata?: {
    resolution?: string;
    durationSec?: number;
    sizeBytes?: number;
    videoCodec?: string;
    audioCodec?: string;
  };
  status: 'queued' | 'preparing' | 'processing' | 'validating' | 'completed' | 'failed' | 'cancelled';
  error?: string;
  generatedAssetId?: string;
  createdAt: string;
  completedAt?: string | null;
}

export interface StudioAssetItem {
  _id: string;
  name: string;
  kind: string;
  assetType?: string;
  category: string;
  mimeType?: string;
  sizeBytes?: number;
  durationMs?: number;
  objectKey?: string;
  technicalMetadata?: { resolution?: string; fileFormat?: string };
}

export interface StudioProjectItem {
  _id: string;
  title: string;
  aspectRatio?: string;
  platform?: string;
  outputs?: Array<{ id: string; title: string; aspectRatio?: string }>;
}

export interface StudioWorkspaceItem {
  _id: string;
  name: string;
  type: string;
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}
