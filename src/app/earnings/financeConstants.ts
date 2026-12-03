export type FinanceTab =
  | 'overview'
  | 'income'
  | 'expenses'
  | 'budgets'
  | 'ai_costs'
  | 'subscriptions'
  | 'payments'
  | 'profitability'
  | 'goals'
  | 'reports';

export const FINANCE_TAB_ITEMS: Array<{ id: FinanceTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'income', label: 'Income & Earnings' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'budgets', label: 'Budgets' },
  { id: 'ai_costs', label: 'AI Costs' },
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'payments', label: 'Payments & Payouts' },
  { id: 'profitability', label: 'Profitability' },
  { id: 'goals', label: 'Financial Goals' },
  { id: 'reports', label: 'Reports & Transactions' },
];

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

export type SourceHealthStatus =
  | 'Loading'
  | 'Available'
  | 'Partially Available'
  | 'No Records'
  | 'Authentication Required'
  | 'Authorization Denied'
  | 'API Error'
  | 'Invalid Response'
  | 'Session-Only'
  | 'Integration Pending';

export interface DataSourceHealth {
  key: string;
  label: string;
  endpoint?: string;
  status: SourceHealthStatus;
  statusCode: number | null;
  recordCount: number | null;
  lastUpdatedAt: string | null;
  errorMessage?: string;
  note?: string;
}

export const SUPPORTED_CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'] as const;

export const INCOME_CATEGORIES = [
  'Campaign Rewards',
  'Clipping Rewards',
  'Affiliate Commissions',
  'UGC Projects',
  'Brand Sponsorships',
  'YouTube Monetization',
  'Instagram Monetization',
  'TikTok Monetization',
  'Freelance Editing',
  'Digital Product Sales',
  'Other Income',
] as const;
export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];

export const INCOME_STATUSES = [
  'Estimated',
  'Recorded',
  'Pending Review',
  'Internally Approved',
  'Payment Expected',
  'Received — User Reported',
  'Externally Verified',
  'Cancelled',
  'Refunded',
] as const;
export type IncomeStatus = (typeof INCOME_STATUSES)[number];

export interface ManualIncomeRecord {
  id: string;
  title: string;
  category: IncomeCategory;
  sourceName: string;
  platform: string;
  workspaceId?: string;
  projectId?: string;
  campaignId?: string;
  affiliateProduct?: string;
  grossAmount: number;
  fees: number | null;
  feesConfirmedZero?: boolean;
  currency: string;
  incomeDate: string;
  expectedPaymentDate?: string;
  receivedDate?: string;
  paymentStatus: IncomeStatus;
  externalRef?: string;
  notes?: string;
  isCorrectionOrRefund?: boolean;
  verification: 'User-Reported — Not Externally Verified';
  sourceOrigin: 'manual_entry' | 'csv_import' | 'json_import';
  createdAt: string;
}

export const EXPENSE_CATEGORIES = [
  'AI API Usage',
  'AI Tool Subscriptions',
  'Video Editing Software',
  'Design Software',
  'Stock Videos',
  'Stock Images',
  'Music Licensing',
  'Voiceover Services',
  'Cloud Storage',
  'Hosting',
  'Domain Costs',
  'Advertising',
  'Equipment',
  'Internet',
  'Freelancer Payments',
  'Production Expenses',
  'Other Expenses',
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type ExpensePaymentStatus =
  | 'Unpaid'
  | 'Partially Paid'
  | 'Paid — User Reported'
  | 'Overdue'
  | 'Refunded'
  | 'Corrected';

export interface ManualExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  vendor: string;
  amount: number;
  currency: string;
  expenseDate: string;
  dueDate?: string;
  paidDate?: string;
  paymentStatus: ExpensePaymentStatus;
  workspaceId?: string;
  projectId?: string;
  isRecurring: boolean;
  linkedSubscriptionId?: string;
  paymentRef?: string;
  notes?: string;
  isCorrectionOrRefund?: boolean;
  verification: 'User-Reported — Not Externally Verified';
  sourceOrigin: 'manual_entry' | 'csv_import' | 'json_import';
  createdAt: string;
}

export const BUDGET_TYPES = [
  'Overall Monthly Budget',
  'Workspace Budget',
  'Project Budget',
  'AI API Budget',
  'Software Subscription Budget',
  'Advertising Budget',
  'Content Production Budget',
  'Equipment Budget',
  'Custom Category Budget',
] as const;
export type BudgetType = (typeof BUDGET_TYPES)[number];

export type BudgetPeriod = 'Weekly' | 'Monthly' | 'Quarterly' | 'Annual' | 'Custom';

export interface BudgetRecord {
  id: string;
  name: string;
  budgetType: BudgetType;
  allocatedAmount: number;
  currency: string;
  period: BudgetPeriod;
  startDate: string;
  endDate: string;
  workspaceId?: string;
  projectId?: string;
  expenseCategory?: ExpenseCategory;
  warningThresholdPct: number;
  notes?: string;
  archived?: boolean;
  createdAt: string;
}

export const SUBSCRIPTION_CATEGORIES = [
  'AI Tools',
  'Video Editing',
  'Graphic Design',
  'Voice Generation',
  'Stock Media',
  'Cloud Storage',
  'Hosting',
  'Productivity',
  'Automation',
  'Other Software',
] as const;
export type SubscriptionCategory = (typeof SUBSCRIPTION_CATEGORIES)[number];

export type SubscriptionCycle = 'Weekly' | 'Monthly' | 'Quarterly' | 'Annual' | 'Custom';
export type SubscriptionStatus =
  | 'Active'
  | 'Trial'
  | 'Renewal Upcoming'
  | 'Cancelled — User Reported'
  | 'Expired'
  | 'Paused'
  | 'Unknown';

export interface SubscriptionRecord {
  id: string;
  name: string;
  provider: string;
  planName: string;
  category: SubscriptionCategory;
  billingAmount: number;
  currency: string;
  cycle: SubscriptionCycle;
  customCycleDays?: number;
  nextRenewalDate: string;
  trialEndDate?: string;
  status: SubscriptionStatus;
  autoRenew: boolean;
  workspaceId?: string;
  purpose?: string;
  providerUrl?: string;
  createdAt: string;
}

export type PaymentTargetKind = 'income' | 'expense';
export type PaymentSettlementType = 'payment' | 'partial_payment' | 'refund' | 'correction';

export interface ManualPaymentRecord {
  id: string;
  targetKind: PaymentTargetKind;
  targetId: string;
  targetTitle: string;
  settlementType: PaymentSettlementType;
  amount: number;
  currency: string;
  paymentDate: string;
  reference?: string;
  notes?: string;
  overpaymentAcknowledged?: boolean;
  verification: 'User-Reported — Not Externally Verified';
  createdAt: string;
}

export const GOAL_TYPES = [
  'Monthly Income Target',
  'Monthly Profit Target',
  'Affiliate Income Target',
  'Campaign Income Target',
  'UGC Income Target',
  'Workspace Income Target',
  'Expense Reduction Target',
  'AI Cost Reduction Target',
  'Custom Financial Goal',
] as const;
export type FinancialGoalType = (typeof GOAL_TYPES)[number];

export interface FinancialGoalRecord {
  id: string;
  title: string;
  goalType: FinancialGoalType;
  targetAmount: number;
  currency: string;
  startDate: string;
  targetDate: string;
  workspaceId?: string;
  notes?: string;
  createdAt: string;
}

export interface DeterministicFinanceInsight {
  id: string;
  title: string;
  supportingRecord: string;
  metric: string;
  reason: string;
  suggestedAction: string;
  destinationHref?: string;
  destinationLabel?: string;
  severity: 'info' | 'warning';
}

/* API contracts */
export interface EarningsApiTransaction {
  _id: string;
  projectTitle: string;
  campaignTitle: string;
  cutVersion: string;
  amount: number;
  amountFormatted: string;
  status: 'pending_review' | 'approved' | 'changes_requested';
  createdAt: string;
}

export interface EarningsApiResponse {
  summary: {
    availableBalance: number;
    lockedEscrow: number;
    lifetimeYield: number;
    approvedCount: number;
    pendingCount: number;
    totalSubmissions: number;
  };
  transactions: EarningsApiTransaction[];
}

export interface SubmissionApiRecord {
  _id: string;
  projectTitle: string;
  campaignId?: string;
  campaignTitle: string;
  payoutAmount: string;
  status: string;
  createdAt: string;
}

export interface AIBudgetApiRecord {
  monthlyLimitUsd: number;
  reservedUsd: number;
  spentUsd: number;
  periodKey: string;
}

export interface AIGenerationApiRecord {
  _id: string;
  taskType: string;
  provider?: string;
  model?: string;
  status: string;
  actualCostUsd?: number;
  estimatedCostUsd?: number;
  createdAt: string;
}

export interface ProjectApiRecord {
  _id: string;
  title?: string;
  name?: string;
  status?: string;
  workspaceId?: string;
  campaignId?: string;
  estPayout?: string;
  createdAt?: string;
}

export interface WorkspaceApiRecord {
  _id: string;
  name: string;
  category?: string;
}

export interface CampaignApiRecord {
  _id: string;
  title: string;
  brand: string;
  category: string;
  payoutModel: string;
  baseRate: number;
  estPool?: string;
  deadlineDays?: number;
}

export interface SettingsApiRecord {
  displayName?: string;
  payoutDestination?: string;
  timeZone?: string;
}

export const VERIFIED_ROUTES = {
  earnings: '/earnings',
  submissions: '/submissions',
  campaigns: '/campaigns',
  affiliates: '/affiliates',
  ugc: '/ugc',
  clipping: '/clipping',
  projects: '/projects',
  workspaces: '/workspaces',
  analytics: '/analytics',
  aiAssistant: '/ai-assistant',
  calendar: '/calendar',
  channels: '/channels',
  assets: '/assets',
  learning: '/learning',
  settings: '/settings',
} as const;

export function getCurrencyDecimals(currency = 'USD'): number {
  return currency.toUpperCase() === 'JPY' ? 0 : 2;
}

export function formatCurrency(val: number | null | undefined, currency = 'USD'): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 'Not Available';
  const cur = currency.toUpperCase();
  const decimals = getCurrencyDecimals(cur);
  const sym =
    cur === 'INR'
      ? '₹'
      : cur === 'EUR'
        ? '€'
        : cur === 'GBP'
          ? '£'
          : cur === 'JPY'
            ? '¥'
            : cur === 'CAD'
              ? 'CA$'
              : cur === 'AUD'
                ? 'A$'
                : '$';
  const abs = Math.abs(val).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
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

export function buildSafeContextHref(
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
