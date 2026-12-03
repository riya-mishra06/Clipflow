export type SettingsSectionId =
  | 'profile'
  | 'security'
  | 'general'
  | 'workspaces'
  | 'ai_providers'
  | 'integrations'
  | 'ai_budget'
  | 'content_defaults'
  | 'publishing_defaults'
  | 'notifications'
  | 'storage'
  | 'privacy'
  | 'billing'
  | 'advanced';

export type PersistenceTag =
  | 'API-Backed'
  | 'Read-Only'
  | 'Session-Only'
  | 'Integration Pending'
  | 'Mixed (API + Session-Only)';

export interface SettingsSectionMeta {
  id: SettingsSectionId;
  title: string;
  description: string;
  persistence: PersistenceTag;
  keywords: string;
}

export const SETTINGS_SECTIONS: SettingsSectionMeta[] = [
  {
    id: 'profile',
    title: '1. My Profile',
    description: 'Manage your persisted display name, handle, bio, timezone, and payout preference.',
    persistence: 'API-Backed',
    keywords: 'profile name handle bio email role timezone payout',
  },
  {
    id: 'security',
    title: '2. Account & Security',
    description: 'Change your password, sign out of your current session, and review security status.',
    persistence: 'Mixed (API + Session-Only)',
    keywords: 'password logout session security 2fa email verification',
  },
  {
    id: 'general',
    title: '3. General Preferences',
    description: 'Persisted language, date/time format, currency, and layout preferences.',
    persistence: 'API-Backed',
    keywords: 'timezone language date format currency landing page appearance layout',
  },
  {
    id: 'workspaces',
    title: '4. Workspace Settings',
    description: 'Inspect loaded workspaces and choose a session-only preferred workspace.',
    persistence: 'Read-Only',
    keywords: 'workspace category members roles open workspace',
  },
  {
    id: 'ai_providers',
    title: '5. AI Providers',
    description: 'Inspect server-configured AI provider flags and models without exposing keys.',
    persistence: 'Read-Only',
    keywords: 'ai providers gemini openai local manual assisted model',
  },
  {
    id: 'integrations',
    title: '6. API & Integrations',
    description: 'Review integration status across social, AI, affiliate, and media services.',
    persistence: 'Read-Only',
    keywords: 'integrations youtube instagram tiktok elevenlabs claude whop cuelinks',
  },
  {
    id: 'ai_budget',
    title: '7. AI Budget & Usage',
    description: 'Configure monthly AI budget (0–500 USD) and review latest 30 AI generations.',
    persistence: 'API-Backed',
    keywords: 'ai budget spending reserved limit history cost usage',
  },
  {
    id: 'content_defaults',
    title: '8. Content Defaults',
    description: 'Persisted creator video aspect ratio, resolution, captions, tone, and brand defaults.',
    persistence: 'API-Backed',
    keywords: 'aspect ratio resolution fps duration export caption language tone brand color',
  },
  {
    id: 'publishing_defaults',
    title: '9. Publishing Defaults',
    description: 'Persisted publishing platforms, account selection, hashtags, and disclosure defaults.',
    persistence: 'API-Backed',
    keywords: 'publishing platforms schedule timezone hashtags disclosure visibility',
  },
  {
    id: 'notifications',
    title: '10. Notifications',
    description: 'Persisted bounty, deadline, job, and budget alert preferences (delivery pending).',
    persistence: 'API-Backed',
    keywords: 'notifications bounty deadline job failure budget alert email push',
  },
  {
    id: 'storage',
    title: '11. Storage & Data',
    description: 'View recorded asset counts and background job health without fabricated quotas.',
    persistence: 'Read-Only',
    keywords: 'storage assets files job health retention cleanup',
  },
  {
    id: 'privacy',
    title: '12. Privacy',
    description: 'Persisted privacy visibility preference; enforcement & deletion pending.',
    persistence: 'Mixed (API + Session-Only)',
    keywords: 'privacy visibility sharing export delete account',
  },
  {
    id: 'billing',
    title: '13. Billing & Subscription',
    description: 'Billing integration status and unverified creator payout preference.',
    persistence: 'Integration Pending',
    keywords: 'billing subscription plan invoice payment payout destination',
  },
  {
    id: 'advanced',
    title: '14. Advanced Settings',
    description: 'API availability diagnostics, per-source retry, and sanitized config export.',
    persistence: 'Read-Only',
    keywords: 'advanced diagnostics health export retry troubleshooting',
  },
];

export type SourceHealthStatus =
  | 'Loading'
  | 'Available'
  | 'No Records'
  | 'Authentication Required'
  | 'Authorization Denied'
  | 'Rate Limited'
  | 'API Error'
  | 'Invalid Response';

export interface DataSourceHealth {
  key: string;
  label: string;
  endpoint: string;
  status: SourceHealthStatus;
  statusCode: number | null;
  recordCount: number | null;
  errorMessage?: string;
}

export interface UserSettingsRecord {
  email: string;
  displayName: string;
  handle: string;
  bio: string;
  timeZone: string;
  payoutDestination: string;
  role: string;
  createdAt?: string;
  notifications: {
    bountyApproved: boolean;
    deadlineAlert: boolean;
  };
}

export interface AIProviderRegistry {
  local?: { available: boolean; costUsd?: number };
  manualAssisted?: { available: boolean; costUsd?: number };
  gemini?: { available: boolean; model?: string };
  openai?: { available: boolean; model?: string };
}

export interface AIBudgetRecord {
  monthlyLimitUsd: number;
  reservedUsd: number;
  spentUsd: number;
  periodKey: string;
}

export interface AIGenerationRecord {
  _id: string;
  taskType: string;
  provider?: string;
  model?: string;
  status: string;
  actualCostUsd?: number;
  estimatedCostUsd?: number;
  createdAt: string;
}

export interface WorkspaceRecord {
  _id: string;
  name: string;
  category?: string;
}

export interface ChannelRecord {
  _id: string;
  platform: string;
  accountName: string;
  status: string;
}

export interface JobHealthSummary {
  healthy: boolean;
  activeWorkersCount: number;
  activeHeavyJobs: number;
  queuedJobsForUser: number;
}

export interface SessionPreferences {
  language: string;
  dateFormat: string;
  timeFormat: string;
  preferredCurrency: string;
  defaultLandingPage: string;
  preferredWorkspaceId: string;
  appearanceLabel: string;
  layoutDensity: 'Comfortable' | 'Compact';
  reducedMotionPref: boolean;
  // Content Defaults
  aspectRatio: '9:16' | '16:9' | '1:1' | '4:5';
  resolution: '1080p' | '720p' | '4K';
  frameRate: '30fps' | '60fps';
  defaultDurationSec: string;
  exportFormat: 'MP4' | 'MOV';
  captionStyle: string;
  subtitleLanguage: string;
  contentLanguage: string;
  aiWritingTone: string;
  scriptFormat: string;
  thumbnailPreference: string;
  audioPreference: string;
  brandPrimaryColor: string;
  contentCategory: string;
  // Publishing Defaults
  preferredPlatforms: string[];
  defaultSocialAccountId: string;
  postingTimezone: string;
  preferredPostingDays: string[];
  preferredPostingTime: string;
  defaultCaptionTemplate: string;
  defaultHashtags: string;
  defaultDisclosureText: string;
  defaultVisibility: 'Public' | 'Unlisted' | 'Private';
  manualPublishOnly: boolean;
  // Extended Notifications
  notifyJobComplete: boolean;
  notifyJobFailed: boolean;
  notifyBudgetAlert: boolean;
  notifySocialIssue: boolean;
  notifyCampaignReminders: boolean;
  notifyPublishingReminders: boolean;
  notifyLearningReminders: boolean;
  notifySubscriptionReminders: boolean;
  notifyChannelInApp: boolean;
  // Privacy drafts
  profileVisibility: 'Private' | 'Workspace';
  aiProcessingNoteAccepted: boolean;
}

export const DEFAULT_SESSION_PREFERENCES: SessionPreferences = {
  language: 'English',
  dateFormat: 'YYYY-MM-DD',
  timeFormat: '24-hour',
  preferredCurrency: 'USD',
  defaultLandingPage: '/',
  preferredWorkspaceId: '',
  appearanceLabel: 'Studio Obsidian (Default)',
  layoutDensity: 'Comfortable',
  reducedMotionPref: false,
  aspectRatio: '9:16',
  resolution: '1080p',
  frameRate: '60fps',
  defaultDurationSec: '30',
  exportFormat: 'MP4',
  captionStyle: 'High-Contrast Pop',
  subtitleLanguage: 'English',
  contentLanguage: 'English',
  aiWritingTone: 'Clear & Practical',
  scriptFormat: 'Hook / Value / CTA',
  thumbnailPreference: 'High-Contrast Text',
  audioPreference: 'Voiceover + Subtle Bed',
  brandPrimaryColor: '#8b5cf6',
  contentCategory: 'Educational Content',
  preferredPlatforms: ['YouTube', 'Instagram'],
  defaultSocialAccountId: '',
  postingTimezone: 'UTC',
  preferredPostingDays: ['Mon', 'Wed', 'Fri'],
  preferredPostingTime: '18:00',
  defaultCaptionTemplate: '',
  defaultHashtags: '#creator',
  defaultDisclosureText: '#ad',
  defaultVisibility: 'Public',
  manualPublishOnly: true,
  notifyJobComplete: true,
  notifyJobFailed: true,
  notifyBudgetAlert: true,
  notifySocialIssue: true,
  notifyCampaignReminders: true,
  notifyPublishingReminders: true,
  notifyLearningReminders: false,
  notifySubscriptionReminders: true,
  notifyChannelInApp: true,
  profileVisibility: 'Private',
  aiProcessingNoteAccepted: false,
};

export interface IntegrationDirectoryItem {
  id: string;
  name: string;
  category: string;
  statusLabel: string;
  details: string;
  docsUrl?: string;
  routeHref?: string;
  routeLabel?: string;
}

export const STATIC_INTEGRATION_DIRECTORY: IntegrationDirectoryItem[] = [
  { id: 'int-yt', name: 'YouTube', category: 'Social & Stats', statusLabel: 'Stored Account Record / Public Stats Sync', details: 'POST /api/channels/sync fetches public channel stats. Full OAuth publishing pending.', docsUrl: 'https://developers.google.com/youtube/v3', routeHref: '/channels', routeLabel: 'Social Accounts' },
  { id: 'int-ig', name: 'Instagram', category: 'Social', statusLabel: 'External Integration Pending', details: 'Stored account records only; Meta Graph OAuth publishing pending.', docsUrl: 'https://developers.facebook.com/docs/instagram-api', routeHref: '/channels', routeLabel: 'Social Accounts' },
  { id: 'int-tt', name: 'TikTok', category: 'Social', statusLabel: 'External Integration Pending', details: 'Stored account records only; TikTok Creator API OAuth pending.', docsUrl: 'https://developers.tiktok.com', routeHref: '/channels', routeLabel: 'Social Accounts' },
  { id: 'int-fb', name: 'Facebook', category: 'Social', statusLabel: 'External Integration Pending', details: 'External integration pending.', routeHref: '/calendar', routeLabel: 'Calendar & Publish' },
  { id: 'int-11', name: 'ElevenLabs', category: 'Audio / Voice', statusLabel: 'External Integration Pending', details: 'Audio module frontend ready; verified provider key/webhook integration pending.', docsUrl: 'https://elevenlabs.io/docs', routeHref: '/audio', routeLabel: 'Audio Studio' },
  { id: 'int-cl', name: 'Anthropic Claude', category: 'AI', statusLabel: 'Manual Workflow', details: 'Not registered in orchestrator; use editable prompts manually.', docsUrl: 'https://docs.anthropic.com', routeHref: '/ai-assistant', routeLabel: 'AI Assistant' },
  { id: 'int-whop', name: 'Whop / Content Rewards', category: 'Campaigns', statusLabel: 'External Integration Pending', details: 'Campaign UI & local DB records available; official Whop API sync pending.', routeHref: '/campaigns', routeLabel: 'Campaigns' },
  { id: 'int-aff', name: 'Cuelinks / Wishlink', category: 'Affiliates', statusLabel: 'External Integration Pending', details: 'Affiliates workspace is currently session-only.', routeHref: '/affiliates', routeLabel: 'Affiliates' },
  { id: 'int-media', name: 'Media Processing (Worker)', category: 'Processing', statusLabel: 'Existing Infrastructure (QA Pending)', details: '13 JobType handlers in worker; operational verification pending.', routeHref: '/jobs', routeLabel: 'Background Jobs' },
  { id: 'int-store', name: 'External Cloud Storage', category: 'Storage', statusLabel: 'External Integration Pending', details: 'Local/DB asset metadata exists; cloud bucket sync pending.', routeHref: '/assets', routeLabel: 'Asset Library' },
];

export const VERIFIED_ROUTES = {
  dashboard: '/',
  workspaces: '/workspaces',
  projects: '/projects',
  assets: '/assets',
  references: '/references',
  aiAssistant: '/ai-assistant',
  clipping: '/clipping',
  ugc: '/ugc',
  storyboards: '/storyboards',
  audio: '/audio',
  toolkit: '/toolkit',
  templates: '/templates',
  trends: '/trends',
  campaigns: '/campaigns',
  affiliates: '/affiliates',
  calendar: '/calendar',
  channels: '/channels',
  analytics: '/analytics',
  earnings: '/earnings',
  jobs: '/jobs',
  learning: '/learning',
} as const;
