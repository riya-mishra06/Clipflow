export type CampaignTab = 'discover' | 'my_campaigns' | 'saved' | 'submissions' | 'earnings';

export type PersistedPayoutModel = 'Fixed Per Clip' | 'CPM Views' | 'Hybrid Base + Bonus';

export type ExtendedPayoutModel =
  | PersistedPayoutModel
  | 'Per Approved Video'
  | 'Performance-Based Bonus'
  | 'Commission';

export type PersonalWorkflowStatus =
  | 'Interested'
  | 'Planning to Apply'
  | 'Application Pending'
  | 'Joined'
  | 'In Progress'
  | 'Content Ready'
  | 'Published'
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Completed'
  | 'Rejected'
  | 'Expired'
  | 'Withdrawn';

export type KanbanColumnId =
  | 'Interested'
  | 'Joined'
  | 'Creating Content'
  | 'Ready to Submit'
  | 'Under Review'
  | 'Completed';

export type DataVerificationBadge =
  | 'Existing Clipflow Record'
  | 'User-Provided Data'
  | 'Session-Only Draft'
  | 'Estimated Reward'
  | 'Internally Approved'
  | 'Integration Pending'
  | 'Data Unavailable';

export interface CampaignRecord {
  _id: string;
  title: string;
  brand: string;
  category: string;
  source: string;
  payoutModel: PersistedPayoutModel | string;
  baseRate: number;
  ratePer1kViews?: number;
  estPool?: string;
  aspectRatio: string;
  difficulty: string;
  brief?: string;
  tags: string[];
  rules?: string[];
  deadlineDays?: number;
  deadlineDate?: string;
  spotsRemaining?: number;
  availability?: string;
  createdAt?: string;
  updatedAt?: string;
  // Extended frontend-only research fields (not persisted by current Campaign schema)
  originalUrl?: string;
  campaignType?: string;
  publishingPlatforms?: string[];
  eligibleCountries?: string;
  minFollowers?: number | null;
  totalBudget?: number | null;
  remainingBudget?: number | null;
  minEligibleViews?: number | null;
  maxRewardPerVideo?: number | null;
  maxRewardPerCreator?: number | null;
  currency?: string;
  workspaceId?: string;
  isSessionOnly?: boolean;
}

export interface SubmissionRecord {
  _id: string;
  projectId?: string;
  projectTitle: string;
  campaignId?: string;
  campaignTitle: string;
  videoUrl: string;
  cutVersion: string;
  notes?: string;
  payoutAmount: string;
  status: 'pending_review' | 'approved' | 'rejected' | string;
  createdAt: string;
  isLocalDraft?: boolean;
}

export interface EarningsTransaction {
  _id: string;
  projectTitle: string;
  campaignTitle: string;
  cutVersion: string;
  amount: number;
  amountFormatted: string;
  status: string;
  createdAt: string;
}

export interface EarningsSummaryResponse {
  summary: {
    availableBalance: number;
    lockedEscrow: number;
    lifetimeYield: number;
    approvedCount: number;
    pendingCount: number;
    totalSubmissions: number;
  };
  transactions: EarningsTransaction[];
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
}

export const CAMPAIGN_SOURCES = [
  { id: 'All Sources', label: 'All Sources', group: 'all', note: 'All campaign sources' },
  { id: 'Whop', label: 'Whop', group: 'whop', note: 'Whop ecosystem (live marketplace sync pending)' },
  {
    id: 'Whop Content Rewards',
    label: 'Whop Content Rewards',
    group: 'whop',
    note: 'Whop offering (URL/JSON feed or manual entry; automated sync pending)',
  },
  { id: 'Direct Brand', label: 'Direct Brand', group: 'direct', note: 'Direct sponsor briefs' },
  { id: 'External Platform', label: 'External Platform', group: 'external', note: 'External creator platforms' },
  { id: 'Custom', label: 'Custom / Manual', group: 'custom', note: 'Manually added or custom JSON' },
] as const;

export const CAMPAIGN_TYPES = [
  'Paid Video Clipping',
  'Podcast Clipping',
  'Gaming Clipping',
  'Streamer Highlights',
  'Promotional Content',
  'UGC Content Creation',
  'Product Demonstrations',
  'Sponsored Videos',
  'Brand Collaborations',
  'App Promotions',
  'Social Media Promotions',
  'Custom Content Projects',
];

export const PUBLISHING_PLATFORMS = [
  'Instagram Reels',
  'YouTube Shorts',
  'YouTube Long-form',
  'TikTok',
  'Facebook',
  'X',
  'Other Platforms',
];

export const CAMPAIGN_NICHES = [
  'All',
  'Tech & AI',
  'Gaming',
  'Podcast',
  'Fashion',
  'Beauty & Makeup',
  'Skincare',
  'Fitness',
  'Food',
  'Lifestyle & Fitness',
  'Fintech & Crypto',
  'SaaS & Productivity',
  'Education',
  'Entertainment',
  'Business',
  'Custom',
];

export const PAYMENT_MODEL_FILTERS = [
  'All Models',
  'Fixed Per Clip',
  'CPM Views',
  'Hybrid Base + Bonus',
  'Per Approved Video',
  'Performance-Based Bonus',
  'Commission',
];

export const KANBAN_COLUMNS: Array<{
  id: KanbanColumnId;
  label: string;
  statuses: PersonalWorkflowStatus[];
}> = [
  { id: 'Interested', label: 'Interested', statuses: ['Interested', 'Planning to Apply', 'Application Pending'] },
  { id: 'Joined', label: 'Joined (Self-Tracked)', statuses: ['Joined'] },
  { id: 'Creating Content', label: 'Creating Content', statuses: ['In Progress'] },
  { id: 'Ready to Submit', label: 'Ready to Submit', statuses: ['Content Ready', 'Published'] },
  { id: 'Under Review', label: 'Under Review', statuses: ['Submitted', 'Under Review'] },
  { id: 'Completed', label: 'Completed', statuses: ['Approved', 'Completed', 'Rejected', 'Expired', 'Withdrawn'] },
];

export const VERIFIED_ROUTES = {
  campaigns: '/campaigns',
  campaignsNew: '/campaigns/new',
  campaignsSaved: '/campaigns/saved',
  campaignsSources: '/campaigns/sources',
  aiAssistant: '/ai-assistant',
  trends: '/trends',
  references: '/references',
  assets: '/assets',
  assetsUpload: '/assets/upload',
  projects: '/projects',
  newProject: '/projects/new',
  clipping: '/clipping',
  ugc: '/ugc',
  storyboards: '/storyboards',
  audio: '/audio',
  toolkit: '/toolkit',
  templates: '/templates',
  calendar: '/calendar',
  earnings: '/earnings',
  workspaces: '/workspaces',
} as const;

export const UNAVAILABLE_ROUTES = {
  affiliates: '/affiliates',
  analytics: '/analytics',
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

export function formatCurrency(amount?: number | null, currency = 'USD'): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return 'N/A';
  const symbol = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : currency === 'INR' ? '₹' : '$';
  return `${symbol}${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
