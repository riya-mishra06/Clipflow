export const AUDIO_PURPOSE_OPTIONS = [
  'Opening Hook',
  'Main Narration',
  'Product Promotion',
  'Gaming Commentary',
  'Storytelling',
  'Background Music',
  'Transition Effect',
  'Intro',
  'Outro',
  'Call to Action',
  'Dialogue',
  'Dubbing',
  'Reusable Resource',
  'Other',
] as const;

export const MUSIC_CATEGORIES = [
  'Cinematic',
  'Gaming',
  'Energetic',
  'Emotional',
  'Calm',
  'Corporate',
  'Fashion',
  'Promotional',
  'Ambient',
  'Trending',
  'Other',
] as const;

export const SFX_CATEGORIES = [
  'Gaming effects',
  'Transitions',
  'Whoosh',
  'Impact',
  'Clicks',
  'Notifications',
  'Cinematic effects',
  'Environmental sounds',
  'UI sounds',
  'Comedy effects',
  'Other',
] as const;

export const AUDIO_EXPORT_FORMATS = ['mp3', 'wav', 'aac', 'm4a', 'ogg'] as const;
export type AudioFormatOption = (typeof AUDIO_EXPORT_FORMATS)[number];

export const AUDIO_LANGUAGES = [
  'English',
  'Hindi',
  'Gujarati',
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Portuguese',
] as const;

export interface AudioAssetItem {
  _id: string;
  name: string;
  kind: string;
  category: string;
  assetType?: string;
  purpose?: string;
  sourceType?: string;
  description?: string;
  workspaceId?: string;
  mimeType?: string;
  sizeBytes?: number;
  durationMs?: number;
  objectKey?: string;
  externalUrl?: string;
  isFavorite?: boolean;
  tags: string[];
  attachedProjectIds?: string[];
  confirmedOutputRefs?: Array<{ projectId: string; outputId: string; outputTitle?: string }>;
  technicalMetadata?: {
    fileFormat?: string;
    audioFormat?: string;
    language?: string;
    voiceProvider?: string;
  };
  usageRights?: { status: string };
  status: string;
  updatedAt: string;
}

export interface StudioProjectItem {
  _id: string;
  title: string;
  script?: string;
  notes?: string;
  workspaceId?: string;
  outputs?: Array<{ id: string; title: string; script?: string }>;
}

export interface StudioWorkspaceItem {
  _id: string;
  name: string;
  type: string;
}

export function formatDurationMs(ms?: number | null): string {
  if (!ms || ms <= 0) return '0:00';
  const total = Math.round(ms / 1000);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
