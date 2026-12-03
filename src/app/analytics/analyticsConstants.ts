export type AnalyticsTab =
  | 'overview'
  | 'content'
  | 'social'
  | 'audience'
  | 'campaigns'
  | 'affiliates'
  | 'revenue'
  | 'ai'
  | 'workspaces'
  | 'reports';

export type DatePreset =
  | 'today'
  | '7d'
  | '30d'
  | '90d'
  | 'this_month'
  | 'prev_month'
  | 'this_year'
  | 'all'
  | 'custom';

export type ManualRecordType =
  | 'Content Performance'
  | 'Social Account Snapshot'
  | 'Campaign Performance'
  | 'Affiliate Performance'
  | 'Revenue'
  | 'Expense';

export type SourceHealthStatus =
  | 'Available'
  | 'Partially Available'
  | 'Authentication Required'
  | 'Authorization Denied'
  | 'API Error'
  | 'Invalid Response'
  | 'Session-Only'
  | 'Integration Pending'
  | 'Data Unavailable';

export interface DataSourceHealth {
  key: string;
  label: string;
  endpoint?: string;
  status: SourceHealthStatus;
  recordCount: number | null;
  lastUpdatedAt: string | null;
  errorMessage?: string;
}

export interface ManualAnalyticsRecord {
  id: string;
  recordType: ManualRecordType;
  title: string;
  platform: string;
  socialAccount?: string;
  contentUrl?: string;
  workspaceId?: string;
  observationDate: string; // YYYY-MM-DD
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
  shares?: number | null;
  saves?: number | null;
  followers?: number | null;
  clicks?: number | null;
  conversions?: number | null;
  revenue?: number | null;
  expenses?: number | null;
  currency: string;
  notes?: string;
  isCorrectionOrRefund?: boolean;
  verification: 'User-Reported Analytics — Not Platform Verified';
  sourceOrigin: 'manual_entry' | 'csv_import' | 'json_import';
  createdAt: string;
}

export interface DeterministicInsight {
  id: string;
  title: string;
  supportingRecord: string;
  metric: string;
  dataSource: string;
  reason: string;
  suggestedAction: string;
  destinationHref: string;
  destinationLabel: string;
  severity: 'info' | 'warning';
}

export interface WorkspaceRecord {
  _id: string;
  name: string;
  category?: string;
}

export interface ProjectRecord {
  _id: string;
  title?: string;
  name?: string;
  status?: string;
  workspaceId?: string;
  campaignId?: string;
  estPayout?: string;
  deadlineDays?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChannelRecord {
  _id: string;
  platform: 'youtube' | 'instagram' | 'tiktok';
  category: string;
  accountName: string;
  channelOrPageId?: string;
  status: 'connected' | 'expired' | 'revoked';
  settings?: { autoPublishEnabled?: boolean };
  stats?: {
    subscribers?: string;
    totalViews?: string;
    videoCount?: string;
    lastSyncedAt?: string;
  };
  createdAt: string;
}

export interface CampaignRecord {
  _id: string;
  title: string;
  brand: string;
  category: string;
  source: string;
  payoutModel: string;
  baseRate: number;
  ratePer1kViews?: number;
  estPool?: string;
  deadlineDays?: number;
  createdAt?: string;
}

export interface SubmissionRecord {
  _id: string;
  projectTitle: string;
  campaignId?: string;
  campaignTitle: string;
  payoutAmount: string;
  status: string;
  createdAt: string;
}

export interface EarningsResponse {
  summary: {
    availableBalance: number;
    lockedEscrow: number;
    lifetimeYield: number;
    approvedCount: number;
    pendingCount: number;
    totalSubmissions: number;
  };
  transactions: Array<{
    _id: string;
    projectTitle: string;
    campaignTitle: string;
    amount: number;
    status: string;
    createdAt: string;
  }>;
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

export interface AIBudgetRecord {
  monthlyLimitUsd: number;
  reservedUsd: number;
  spentUsd: number;
  periodKey: string;
}

export interface CalendarMilestone {
  id: string;
  kind: 'project' | 'campaign';
  title: string;
  dueDate: string;
  daysLeft: number;
  urgency: string;
  href: string;
}

export const CONTENT_CATEGORIES_FILTER = [
  'All',
  'Instagram Reels',
  'YouTube Shorts',
  'YouTube Videos',
  'TikTok Videos',
  'Facebook Reels',
  'UGC Videos',
  'Campaign Videos',
  'Affiliate Videos',
  'Faceless Videos',
  'AI-Generated Videos',
  'Product Demonstrations',
  'Educational Content',
  'Other',
];

export const VERIFIED_ROUTES = {
  analytics: '/analytics',
  projects: '/projects',
  clipping: '/clipping',
  ugc: '/ugc',
  trends: '/trends',
  references: '/references',
  aiAssistant: '/ai-assistant',
  campaigns: '/campaigns',
  affiliates: '/affiliates',
  calendar: '/calendar',
  channels: '/channels',
  assets: '/assets',
  storyboards: '/storyboards',
  audio: '/audio',
  toolkit: '/toolkit',
  templates: '/templates',
  earnings: '/earnings',
  learning: '/learning',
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

export function formatCurrencyAmount(val: number | null | undefined, currency = 'USD'): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 'Not Available';
  const sym =
    currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  const abs = Math.abs(val).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return val < 0 ? `-${sym}${abs}` : `${sym}${abs}`;
}

export function formatPercent(val: number | null | undefined): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 'Not Available';
  return `${val.toFixed(2)}%`;
}

export function parseNumericString(raw?: string | null): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}
