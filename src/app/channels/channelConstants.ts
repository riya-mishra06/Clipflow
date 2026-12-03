export type ChannelsTab =
  | 'accounts'
  | 'integrations'
  | 'health'
  | 'preferences'
  | 'performance'
  | 'security';

export type StoredPlatform = 'youtube' | 'instagram' | 'tiktok';

export type AllPlatformId =
  | 'YouTube'
  | 'YouTube Shorts'
  | 'Instagram'
  | 'Instagram Reels'
  | 'TikTok'
  | 'Facebook'
  | 'Facebook Reels'
  | 'Pinterest'
  | 'X'
  | 'LinkedIn'
  | 'Threads'
  | 'Snapchat'
  | 'Twitch'
  | 'Reddit'
  | 'Other';

export interface StoredChannelAccount {
  _id: string;
  platform: StoredPlatform;
  category: 'clipping' | 'ugc' | 'brand' | 'personal';
  accountName: string;
  channelOrPageId?: string;
  status: 'connected' | 'expired' | 'revoked';
  settings?: {
    autoPublishEnabled: boolean;
    defaultHashtags?: string[];
    scheduleDelayMinutes?: number;
  };
  stats?: {
    subscribers?: string;
    totalViews?: string;
    videoCount?: string;
    lastSyncedAt?: string;
  };
  createdAt: string;
  updatedAt?: string;
}

export interface ManualProfileRecord {
  id: string;
  platform: AllPlatformId;
  accountName: string;
  username: string;
  profileUrl: string;
  category: 'clipping' | 'ugc' | 'brand' | 'personal';
  niche: string;
  workspaceId?: string;
  nickname?: string;
  reportedFollowers?: number | null;
  intendedPurpose?: string;
  notes?: string;
  createdAt: string;
  isManualProfile: true;
}

export interface UnifiedAccountView {
  id: string;
  kind: 'stored' | 'manual';
  platformLabel: string;
  storedPlatform?: StoredPlatform;
  accountName: string;
  handleOrId: string;
  profileUrl?: string;
  category: string;
  workspaceId?: string;
  statusLabel: string;
  authLabel: string;
  autoPublishEnabled?: boolean;
  followersNum: number | null;
  followersDisplay: string;
  totalViewsDisplay: string;
  videoCountDisplay: string;
  lastSyncedAt?: string;
  statsSourceLabel: string;
  createdAt: string;
  storedRecord?: StoredChannelAccount;
  manualRecord?: ManualProfileRecord;
}

export interface SessionPublishingPrefs {
  timezone: string;
  language: string;
  preferredFormat: string;
  preferredDays: string;
  preferredTime: string;
  captionTemplate: string;
  hashtagCollection: string;
  defaultCta: string;
  affiliateDisclosure: string;
  sponsorshipDisclosure: string;
}

export interface ContentTargetItem {
  id: string;
  accountName: string;
  platform: string;
  cadence: 'Daily' | 'Weekly' | 'Monthly';
  targetCount: number;
  format: string;
}

export interface SessionActivityEntry {
  id: string;
  action: string;
  target: string;
  timestamp: string;
  outcome: 'Success' | 'Failed' | 'Session-Only';
  detail?: string;
}

export interface WorkspaceOption {
  _id: string;
  name: string;
}

export interface PlatformCapabilitySpec {
  id: AllPlatformId;
  group: 'Video' | 'Distribution' | 'Creator';
  storedPlatform: StoredPlatform | null;
  accountRecordSupport: 'Existing API Supported' | 'Manual Profile Only';
  publicStatsSync: 'YouTube Data API (Key)' | 'Not Supported';
  oauthStatus: 'Integration Pending';
  directPublish: 'Integration Pending' | 'Not Supported';
  scheduledPublish: 'Integration Pending';
  privateAnalytics: 'Integration Pending';
  manualPublishing: 'Available';
  officialUrl: string;
  docsUrl: string;
  requirementsNote: string;
}

export const PLATFORM_DIRECTORY: PlatformCapabilitySpec[] = [
  {
    id: 'YouTube',
    group: 'Video',
    storedPlatform: 'youtube',
    accountRecordSupport: 'Existing API Supported',
    publicStatsSync: 'YouTube Data API (Key)',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://studio.youtube.com/',
    docsUrl: 'https://developers.google.com/youtube/v3',
    requirementsNote: 'Public stats sync uses YOUTUBE_API_KEY; upload/publish requires future YouTube OAuth.',
  },
  {
    id: 'YouTube Shorts',
    group: 'Video',
    storedPlatform: 'youtube',
    accountRecordSupport: 'Existing API Supported',
    publicStatsSync: 'YouTube Data API (Key)',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://studio.youtube.com/',
    docsUrl: 'https://developers.google.com/youtube/v3',
    requirementsNote: 'Shares YouTube channel record; Shorts upload requires future YouTube OAuth.',
  },
  {
    id: 'Instagram',
    group: 'Video',
    storedPlatform: 'instagram',
    accountRecordSupport: 'Existing API Supported',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://www.instagram.com/',
    docsUrl: 'https://developers.facebook.com/docs/instagram-platform',
    requirementsNote: 'Professional (Business/Creator) IG account linked to Meta app required for future Graph API.',
  },
  {
    id: 'Instagram Reels',
    group: 'Video',
    storedPlatform: 'instagram',
    accountRecordSupport: 'Existing API Supported',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://www.instagram.com/',
    docsUrl: 'https://developers.facebook.com/docs/instagram-platform',
    requirementsNote: 'Shares Instagram account record; Reels publishing requires future Meta OAuth permissions.',
  },
  {
    id: 'TikTok',
    group: 'Video',
    storedPlatform: 'tiktok',
    accountRecordSupport: 'Existing API Supported',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://www.tiktok.com/',
    docsUrl: 'https://developers.tiktok.com/',
    requirementsNote: 'TikTok Content Posting API & OAuth scopes pending future backend integration.',
  },
  {
    id: 'Facebook',
    group: 'Video',
    storedPlatform: null,
    accountRecordSupport: 'Manual Profile Only',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://business.facebook.com/',
    docsUrl: 'https://developers.facebook.com/docs/pages-api',
    requirementsNote: 'Manual profile only in this phase; Facebook Page OAuth pending.',
  },
  {
    id: 'Facebook Reels',
    group: 'Video',
    storedPlatform: null,
    accountRecordSupport: 'Manual Profile Only',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://business.facebook.com/',
    docsUrl: 'https://developers.facebook.com/docs/video-api',
    requirementsNote: 'Manual profile only in this phase.',
  },
  {
    id: 'Pinterest',
    group: 'Distribution',
    storedPlatform: null,
    accountRecordSupport: 'Manual Profile Only',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://www.pinterest.com/',
    docsUrl: 'https://developers.pinterest.com/',
    requirementsNote: 'Manual profile only; Pinterest API integration feasibility pending.',
  },
  {
    id: 'X',
    group: 'Distribution',
    storedPlatform: null,
    accountRecordSupport: 'Manual Profile Only',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://x.com/',
    docsUrl: 'https://developer.x.com/',
    requirementsNote: 'Manual profile only; X API tier & OAuth pending.',
  },
  {
    id: 'LinkedIn',
    group: 'Distribution',
    storedPlatform: null,
    accountRecordSupport: 'Manual Profile Only',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://www.linkedin.com/',
    docsUrl: 'https://learn.microsoft.com/en-us/linkedin/',
    requirementsNote: 'Manual profile only; LinkedIn OAuth pending.',
  },
  {
    id: 'Threads',
    group: 'Distribution',
    storedPlatform: null,
    accountRecordSupport: 'Manual Profile Only',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://www.threads.net/',
    docsUrl: 'https://developers.facebook.com/docs/threads',
    requirementsNote: 'Manual profile only.',
  },
  {
    id: 'Snapchat',
    group: 'Distribution',
    storedPlatform: null,
    accountRecordSupport: 'Manual Profile Only',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Not Supported',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://www.snapchat.com/',
    docsUrl: 'https://developers.snap.com/',
    requirementsNote: 'Manual profile only.',
  },
  {
    id: 'Twitch',
    group: 'Creator',
    storedPlatform: null,
    accountRecordSupport: 'Manual Profile Only',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Not Supported',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://www.twitch.tv/',
    docsUrl: 'https://dev.twitch.tv/',
    requirementsNote: 'Manual profile only.',
  },
  {
    id: 'Reddit',
    group: 'Creator',
    storedPlatform: null,
    accountRecordSupport: 'Manual Profile Only',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Integration Pending',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: 'https://www.reddit.com/',
    docsUrl: 'https://www.reddit.com/dev/api/',
    requirementsNote: 'Manual profile only.',
  },
  {
    id: 'Other',
    group: 'Creator',
    storedPlatform: null,
    accountRecordSupport: 'Manual Profile Only',
    publicStatsSync: 'Not Supported',
    oauthStatus: 'Integration Pending',
    directPublish: 'Not Supported',
    scheduledPublish: 'Integration Pending',
    privateAnalytics: 'Integration Pending',
    manualPublishing: 'Available',
    officialUrl: '',
    docsUrl: '',
    requirementsNote: 'Manual creator profile.',
  },
];

export const PERMISSION_CATEGORIES = [
  'Read Profile',
  'Read Statistics',
  'Read Content',
  'Upload Media',
  'Publish Content',
  'Read Analytics',
  'Manage Comments',
] as const;

export const VERIFIED_ROUTES = {
  channels: '/channels',
  calendar: '/calendar',
  projects: '/projects',
  newProject: '/projects/new',
  ugc: '/ugc',
  clipping: '/clipping',
  trends: '/trends',
  aiAssistant: '/ai-assistant',
  campaigns: '/campaigns',
  affiliates: '/affiliates',
  assets: '/assets',
  references: '/references',
  storyboards: '/storyboards',
  audio: '/audio',
  toolkit: '/toolkit',
  templates: '/templates',
  earnings: '/earnings',
  workspaces: '/workspaces',
  settings: '/settings',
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

export function parseNumericStat(val?: string | null): number | null {
  if (!val) return null;
  const cleaned = val.replace(/[^0-9.]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function toUnifiedStoredAccount(
  ch: StoredChannelAccount,
  assignedWorkspaceId?: string,
): UnifiedAccountView {
  const capName =
    ch.platform === 'youtube' ? 'YouTube' : ch.platform === 'instagram' ? 'Instagram' : 'TikTok';
  const statusLabel =
    ch.status === 'expired'
      ? 'Expired — Stored Status'
      : ch.status === 'revoked'
        ? 'Revoked — Stored Status'
        : 'Stored Account Record';

  const subsNum = parseNumericStat(ch.stats?.subscribers);
  return {
    id: ch._id,
    kind: 'stored',
    platformLabel: capName,
    storedPlatform: ch.platform,
    accountName: ch.accountName,
    handleOrId: ch.channelOrPageId || ch.accountName,
    category: ch.category,
    workspaceId: assignedWorkspaceId,
    statusLabel,
    authLabel: 'External Authorization Not Verified',
    autoPublishEnabled: Boolean(ch.settings?.autoPublishEnabled),
    followersNum: subsNum,
    followersDisplay: ch.stats?.subscribers || 'N/A',
    totalViewsDisplay: ch.stats?.totalViews || 'N/A',
    videoCountDisplay: ch.stats?.videoCount || 'N/A',
    lastSyncedAt: ch.stats?.lastSyncedAt,
    statsSourceLabel: ch.stats?.subscribers ? 'Public YouTube Statistics' : 'Data Unavailable',
    createdAt: ch.createdAt,
    storedRecord: ch,
  };
}

export function toUnifiedManualProfile(m: ManualProfileRecord): UnifiedAccountView {
  return {
    id: m.id,
    kind: 'manual',
    platformLabel: m.platform,
    accountName: m.accountName,
    handleOrId: m.username,
    profileUrl: m.profileUrl,
    category: m.category,
    workspaceId: m.workspaceId,
    statusLabel: 'Manual Profile — Not Authenticated',
    authLabel: 'Manual Profile — Not Authenticated',
    followersNum: typeof m.reportedFollowers === 'number' ? m.reportedFollowers : null,
    followersDisplay:
      typeof m.reportedFollowers === 'number' ? m.reportedFollowers.toLocaleString() : 'N/A',
    totalViewsDisplay: 'N/A',
    videoCountDisplay: 'N/A',
    statsSourceLabel:
      typeof m.reportedFollowers === 'number' ? 'User-Reported Statistics' : 'Data Unavailable',
    createdAt: m.createdAt,
    manualRecord: m,
  };
}
