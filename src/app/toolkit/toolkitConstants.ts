export const MOTION_PURPOSE_OPTIONS = [
  'Opening Hook',
  'Intro',
  'Outro',
  'Branding',
  'Product Highlight',
  'Promotional Offer',
  'Call to Action',
  'Gaming Highlight',
  'Subtitle Animation',
  'Scene Transition',
  'Visual Enhancement',
  'Thumbnail',
  'Social Media Content',
  'Reusable Resource',
  'Other',
] as const;

export const RESOLUTION_PRESETS = [
  { label: 'Vertical 9:16 (1080×1920)', width: 1080, height: 1920, ratio: '9:16' },
  { label: 'Landscape 16:9 (1920×1080)', width: 1920, height: 1080, ratio: '16:9' },
  { label: 'Square 1:1 (1080×1080)', width: 1080, height: 1080, ratio: '1:1' },
  { label: 'Portrait 4:5 (1080×1350)', width: 1080, height: 1350, ratio: '4:5' },
  { label: 'HD Vertical (720×1280)', width: 720, height: 1280, ratio: '9:16' },
  { label: 'HD Landscape (1280×720)', width: 1280, height: 720, ratio: '16:9' },
  { label: '4K Vertical (2160×3840)', width: 2160, height: 3840, ratio: '9:16' },
  { label: '4K Landscape (3840×2160)', width: 3840, height: 2160, ratio: '16:9' },
] as const;

export interface ToolkitCreation {
  _id: string;
  name: string;
  kind: string;
  assetType?: string;
  purpose?: string;
  description?: string;
  workspaceId?: string;
  mimeType?: string;
  sizeBytes?: number;
  durationMs?: number;
  objectKey?: string;
  configJson?: Record<string, any> | null;
  tags: string[];
  attachedProjectIds?: string[];
  confirmedOutputRefs?: Array<{ projectId: string; outputId: string }>;
  technicalMetadata?: {
    width?: number;
    height?: number;
    resolution?: string;
    aspectRatio?: string;
    frameRate?: number;
    fileFormat?: string;
    codec?: string;
    hasAlpha?: boolean;
    renderStatus?: string;
  };
  updatedAt: string;
}

export interface ToolkitMediaOption {
  _id: string;
  name: string;
  durationMs?: number;
  mimeType?: string;
  technicalMetadata?: {
    width?: number;
    height?: number;
    resolution?: string;
  };
}

export interface ToolkitWorkspaceOption {
  _id: string;
  name: string;
  type: string;
}

export interface ToolkitProjectOption {
  _id: string;
  title: string;
  outputs?: Array<{ id: string; title: string }>;
}

export function formatDurationMs(ms?: number | null): string {
  if (!ms || ms <= 0) return '—';
  const sec = Math.round(ms / 1000);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
