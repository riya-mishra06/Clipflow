export type CalendarTab =
  | 'calendar'
  | 'queue'
  | 'planner'
  | 'drafts'
  | 'history'
  | 'deadlines';

export type CalendarViewMode = 'month' | 'week' | 'day' | 'agenda' | 'timeline';

export type PublishingPlatformId =
  | 'Instagram Reels'
  | 'Instagram Posts'
  | 'Instagram Stories'
  | 'YouTube Shorts'
  | 'YouTube Videos'
  | 'Facebook Posts'
  | 'Facebook Reels'
  | 'TikTok'
  | 'Pinterest'
  | 'X'
  | 'LinkedIn';

export type LocalPostStatus =
  | 'Draft'
  | 'Ready for Review'
  | 'Ready for Manual Publishing'
  | 'Planned'
  | 'Manually Published — User-Reported'
  | 'Cancelled';

export type PlannerStatus =
  | 'Idea'
  | 'Researching'
  | 'Script Ready'
  | 'In Production'
  | 'Editing'
  | 'Ready for Export'
  | 'Ready to Publish'
  | 'Planned'
  | 'Published';

export interface PlatformCapability {
  id: PublishingPlatformId;
  group: 'Instagram' | 'YouTube' | 'TikTok' | 'Facebook' | 'Pinterest' | 'X' | 'LinkedIn';
  socialAccountType: 'instagram' | 'youtube' | 'tiktok' | null;
  officialUrl: string;
  urlHosts: string[];
  aspectHint: string;
  supportsTitle: boolean;
  supportsFirstComment: boolean;
  supportsLocation: boolean;
  note: string;
}

export interface ApiDeadlineMilestone {
  id: string;
  kind: 'project' | 'campaign';
  title: string;
  subtitle: string;
  dueDate: string;
  daysLeft: number;
  urgency: 'urgent' | 'soon' | 'upcoming';
  href: string;
}

export interface SocialChannelRecord {
  _id: string;
  platform: 'instagram' | 'youtube' | 'tiktok';
  category: 'clipping' | 'ugc' | 'brand' | 'personal';
  accountName: string;
  channelOrPageId?: string;
  status: 'connected' | 'expired' | 'revoked';
  settings?: {
    autoPublishEnabled?: boolean;
    defaultHashtags?: string[];
  };
}

export interface PlatformOverride {
  platform: PublishingPlatformId;
  title?: string;
  caption?: string;
  description?: string;
  hashtags?: string;
  mentions?: string;
  cta?: string;
  affiliateLink?: string;
  disclosure?: string;
  scheduledDate?: string; // YYYY-MM-DD
  scheduledTime?: string; // HH:mm
  status: LocalPostStatus;
  publishedUrl?: string;
  publishedAt?: string;
}

export interface LocalPostItem {
  id: string;
  title: string;
  platform: PublishingPlatformId;
  socialAccountId?: string;
  socialAccountName?: string;
  contentSourceType: 'project' | 'asset' | 'ugc' | 'clipping' | 'campaign' | 'affiliate' | 'text';
  projectId?: string;
  projectTitle?: string;
  campaignId?: string;
  campaignTitle?: string;
  productId?: string;
  productTitle?: string;
  affiliateLink?: string;
  assetId?: string;
  mediaUrl?: string;
  mediaType?: 'video' | 'image' | 'none';
  aspectRatio?: string;
  caption: string;
  description?: string;
  hashtags: string;
  mentions?: string;
  cta?: string;
  disclosure?: string;
  aiDisclosure?: boolean;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  timezone: string;
  status: LocalPostStatus;
  priority: 'Low' | 'Medium' | 'High';
  workspaceId?: string;
  notes?: string;
  publishedUrl?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  overrides?: PlatformOverride[];
  isSessionOnly?: boolean;
}

export interface PlannerItem {
  id: string;
  title: string;
  category: string;
  format: string;
  platform: PublishingPlatformId;
  targetDate: string;
  status: PlannerStatus;
  priority: 'Low' | 'Medium' | 'High';
  projectId?: string;
  campaignId?: string;
  productId?: string;
  workspaceId?: string;
  notes?: string;
}

export interface PlanningReminder {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  dueTime: string;
  module: 'Project' | 'Campaign' | 'Affiliate' | 'Personal';
  priority: 'Low' | 'Medium' | 'High';
  completed: boolean;
}

export interface WorkspaceOption {
  _id: string;
  name: string;
}

export interface ProjectOption {
  _id: string;
  title?: string;
  name?: string;
  workspaceId?: string;
  status?: string;
  campaignId?: string;
  campaignTitle?: string;
}

export interface AssetOption {
  _id: string;
  title?: string;
  originalName?: string;
  fileType?: string;
  mimeType?: string;
  url?: string;
}

export interface CampaignOption {
  _id: string;
  title: string;
  brand: string;
  deadlineDays?: number;
  tags?: string[];
  aspectRatio?: string;
}

export const PLATFORM_CAPABILITIES: PlatformCapability[] = [
  {
    id: 'Instagram Reels',
    group: 'Instagram',
    socialAccountType: 'instagram',
    officialUrl: 'https://www.instagram.com/',
    urlHosts: ['instagram.com'],
    aspectHint: '9:16 vertical recommended',
    supportsTitle: false,
    supportsFirstComment: true,
    supportsLocation: true,
    note: 'Manual publishing workflow (auto-publish API pending)',
  },
  {
    id: 'Instagram Posts',
    group: 'Instagram',
    socialAccountType: 'instagram',
    officialUrl: 'https://www.instagram.com/',
    urlHosts: ['instagram.com'],
    aspectHint: '4:5 or 1:1',
    supportsTitle: false,
    supportsFirstComment: true,
    supportsLocation: true,
    note: 'Manual publishing workflow (auto-publish API pending)',
  },
  {
    id: 'Instagram Stories',
    group: 'Instagram',
    socialAccountType: 'instagram',
    officialUrl: 'https://www.instagram.com/',
    urlHosts: ['instagram.com'],
    aspectHint: '9:16 vertical',
    supportsTitle: false,
    supportsFirstComment: false,
    supportsLocation: true,
    note: 'Manual publishing workflow',
  },
  {
    id: 'YouTube Shorts',
    group: 'YouTube',
    socialAccountType: 'youtube',
    officialUrl: 'https://studio.youtube.com/',
    urlHosts: ['youtube.com', 'youtu.be'],
    aspectHint: '9:16 vertical, <= 60s–180s',
    supportsTitle: true,
    supportsFirstComment: true,
    supportsLocation: false,
    note: 'Manual publishing workflow (YouTube upload API pending)',
  },
  {
    id: 'YouTube Videos',
    group: 'YouTube',
    socialAccountType: 'youtube',
    officialUrl: 'https://studio.youtube.com/',
    urlHosts: ['youtube.com', 'youtu.be'],
    aspectHint: '16:9 landscape',
    supportsTitle: true,
    supportsFirstComment: true,
    supportsLocation: false,
    note: 'Manual publishing workflow (YouTube upload API pending)',
  },
  {
    id: 'TikTok',
    group: 'TikTok',
    socialAccountType: 'tiktok',
    officialUrl: 'https://www.tiktok.com/upload',
    urlHosts: ['tiktok.com'],
    aspectHint: '9:16 vertical',
    supportsTitle: false,
    supportsFirstComment: false,
    supportsLocation: false,
    note: 'Manual publishing workflow (TikTok upload API pending)',
  },
  {
    id: 'Facebook Reels',
    group: 'Facebook',
    socialAccountType: null,
    officialUrl: 'https://business.facebook.com/',
    urlHosts: ['facebook.com', 'fb.watch'],
    aspectHint: '9:16 vertical',
    supportsTitle: true,
    supportsFirstComment: false,
    supportsLocation: true,
    note: 'Manual-only destination (no SocialAccount type in backend)',
  },
  {
    id: 'Facebook Posts',
    group: 'Facebook',
    socialAccountType: null,
    officialUrl: 'https://business.facebook.com/',
    urlHosts: ['facebook.com'],
    aspectHint: '1:1 or 16:9',
    supportsTitle: false,
    supportsFirstComment: false,
    supportsLocation: true,
    note: 'Manual-only destination (no SocialAccount type in backend)',
  },
  {
    id: 'Pinterest',
    group: 'Pinterest',
    socialAccountType: null,
    officialUrl: 'https://www.pinterest.com/pin-creation-tool/',
    urlHosts: ['pinterest.com', 'pin.it'],
    aspectHint: '2:3 vertical',
    supportsTitle: true,
    supportsFirstComment: false,
    supportsLocation: false,
    note: 'Manual-only destination (no SocialAccount type in backend)',
  },
  {
    id: 'X',
    group: 'X',
    socialAccountType: null,
    officialUrl: 'https://x.com/compose/post',
    urlHosts: ['x.com', 'twitter.com'],
    aspectHint: '16:9 or text',
    supportsTitle: false,
    supportsFirstComment: false,
    supportsLocation: false,
    note: 'Manual-only destination (no SocialAccount type in backend)',
  },
  {
    id: 'LinkedIn',
    group: 'LinkedIn',
    socialAccountType: null,
    officialUrl: 'https://www.linkedin.com/feed/',
    urlHosts: ['linkedin.com'],
    aspectHint: '1:1 or 16:9',
    supportsTitle: false,
    supportsFirstComment: false,
    supportsLocation: false,
    note: 'Manual-only destination (no SocialAccount type in backend)',
  },
];

export const COMMON_TIMEZONES = [
  'UTC',
  'Asia/Kolkata',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Australia/Sydney',
];

export const VERIFIED_ROUTES = {
  calendar: '/calendar',
  aiAssistant: '/ai-assistant',
  trends: '/trends',
  campaigns: '/campaigns',
  affiliates: '/affiliates',
  ugc: '/ugc',
  clipping: '/clipping',
  projects: '/projects',
  newProject: '/projects/new',
  assets: '/assets',
  assetsUpload: '/assets/upload',
  references: '/references',
  storyboards: '/storyboards',
  audio: '/audio',
  toolkit: '/toolkit',
  templates: '/templates',
  channels: '/channels',
  earnings: '/earnings',
  workspaces: '/workspaces',
} as const;

export function buildSafeHref(
  basePath: string,
  params: Record<string, string | undefined | null>,
): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v && v.trim()) qs.set(k, v.trim());
  });
  const s = qs.toString();
  return s ? `${basePath}?${s}` : basePath;
}

/**
 * Formats a Date object into YYYY-MM-DD in the specified IANA timezone
 * without shifting days across midnight/DST boundaries.
 */
export function formatDateKeyInTimezone(date: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const y = parts.find((p) => p.type === 'year')?.value || '2026';
    const m = parts.find((p) => p.type === 'month')?.value || '01';
    const d = parts.find((p) => p.type === 'day')?.value || '01';
    return `${y}-${m}-${d}`;
  } catch {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getDaysInMonthUTC(year: number, monthIndex0: number): number {
  return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}

export function validatePublishedUrlForPlatform(
  urlStr: string,
  platformId: PublishingPlatformId,
): { valid: boolean; warning?: string; error?: string } {
  let parsed: URL;
  try {
    parsed = new URL(urlStr.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'URL must start with http:// or https://' };
    }
  } catch {
    return { valid: false, error: 'Invalid URL format.' };
  }
  const cap = PLATFORM_CAPABILITIES.find((c) => c.id === platformId);
  if (cap && cap.urlHosts.length > 0) {
    const host = parsed.hostname.toLowerCase();
    const matches = cap.urlHosts.some((h) => host === h || host.endsWith(`.${h}`));
    if (!matches) {
      return {
        valid: true,
        warning: `URL host (${host}) does not match expected ${cap.group} domains (${cap.urlHosts.join(', ')}).`,
      };
    }
  }
  return { valid: true };
}
