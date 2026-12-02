export type AssetTypeValue =
  | 'video'
  | 'image'
  | 'audio'
  | 'external_link'
  | 'document'
  | 'text'
  | 'subtitle'
  | 'brand'
  | 'motion'
  | 'template'
  | 'other';

export type AssetSourceTypeValue =
  | 'manual_upload'
  | 'external_url'
  | 'cloud_import'
  | 'ai_generation'
  | 'project_output'
  | 'campaign_resource'
  | 'affiliate_product'
  | 'reference_library'
  | 'other';

export type UsageRightsValue =
  | 'self_owned'
  | 'licensed'
  | 'royalty_free'
  | 'permission_granted'
  | 'reference_only'
  | 'unknown';

export const ASSET_TYPE_OPTIONS: { value: AssetTypeValue; label: string; supportNote: string }[] = [
  { value: 'video', label: 'Video', supportNote: 'MP4, WebM, MOV (max 250 MB local)' },
  { value: 'image', label: 'Image', supportNote: 'PNG, JPG, WebP, SVG' },
  { value: 'audio', label: 'Audio', supportNote: 'MP3, WAV, AAC, M4A, OGG' },
  { value: 'external_link', label: 'External Link', supportNote: 'URL reference only (not downloaded)' },
  { value: 'document', label: 'Document', supportNote: 'PDF, DOCX, CSV' },
  { value: 'text', label: 'Text Asset', supportNote: 'Scripts, prompts, hooks, captions, TXT' },
  { value: 'subtitle', label: 'Subtitle', supportNote: 'SRT, VTT, ASS, SSA' },
  { value: 'brand', label: 'Brand Asset', supportNote: 'Logos, watermarks, brand graphics' },
  { value: 'motion', label: 'Motion Asset', supportNote: 'GIF, Lottie JSON, overlays' },
  { value: 'template', label: 'Template / Preset', supportNote: 'JSON presets & templates' },
  { value: 'other', label: 'Other Asset', supportNote: 'ZIP archives, JSON production files' },
];

export const ASSET_PURPOSE_OPTIONS = [
  'Raw Footage',
  'B-Roll',
  'Product Media',
  'Reference Content',
  'Background Music',
  'Voiceover',
  'Sound Effect',
  'Thumbnail',
  'Banner',
  'Branding',
  'Script',
  'Hook',
  'Caption',
  'Subtitle',
  'AI-Generated Content',
  'Animation',
  'Overlay',
  'Template',
  'Final Output',
  'Campaign Resource',
  'Reusable Resource',
  'Other',
];

export const SOURCE_TYPE_LABELS: Record<AssetSourceTypeValue, string> = {
  manual_upload: 'Manual Upload',
  external_url: 'External URL',
  cloud_import: 'Cloud Import',
  ai_generation: 'AI Generation',
  project_output: 'Project Output',
  campaign_resource: 'Campaign Resource',
  affiliate_product: 'Product Asset',
  reference_library: 'Reference Library',
  other: 'Other Source',
};

export const USAGE_RIGHTS_OPTIONS: {
  value: UsageRightsValue;
  label: string;
  tone: 'emerald' | 'indigo' | 'amber' | 'red';
}[] = [
  { value: 'self_owned', label: 'Self-Owned', tone: 'emerald' },
  { value: 'licensed', label: 'Licensed', tone: 'indigo' },
  { value: 'royalty_free', label: 'Royalty-Free', tone: 'emerald' },
  { value: 'permission_granted', label: 'Permission Granted', tone: 'indigo' },
  { value: 'reference_only', label: 'Reference Only', tone: 'amber' },
  { value: 'unknown', label: 'Unknown Rights', tone: 'red' },
];

export const COLLECTION_TABS = [
  { id: 'all', label: 'All Assets' },
  { id: 'uploads', label: 'My Uploads' },
  { id: 'links', label: 'External Links' },
  { id: 'ai_generated', label: 'AI Generated' },
  { id: 'project_assets', label: 'Project Assets' },
  { id: 'campaign_assets', label: 'Campaign Assets' },
  { id: 'product_assets', label: 'Product Assets' },
  { id: 'brand_kit', label: 'Brand Kit' },
  { id: 'shared', label: 'Shared Assets' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'unused', label: 'Unused Assets' },
  { id: 'recent', label: 'Recent (7d)' },
] as const;

export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

export function formatDurationMs(ms?: number | null): string | null {
  if (!ms || ms <= 0) return null;
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
