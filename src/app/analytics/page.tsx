'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  RefreshCw,
  Plus,
  Upload,
  Scale,
  Sparkles,
  Copy,
  Check,
  AlertTriangle,
  Info,
  ExternalLink,
  Download,
} from 'lucide-react';
import {
  type AnalyticsTab,
  type DataSourceHealth,
  type SourceHealthStatus,
  type ManualAnalyticsRecord,
  type DeterministicInsight,
  type WorkspaceRecord,
  type ProjectRecord,
  type ChannelRecord,
  type CampaignRecord,
  type SubmissionRecord,
  type EarningsResponse,
  type AIGenerationRecord,
  type AIBudgetRecord,
  type CalendarMilestone,
  VERIFIED_ROUTES,
  formatCurrencyAmount,
  formatPercent,
  parseNumericString,
} from './analyticsConstants';
import { engagementRateByViews, netProfit } from './analyticsMetrics';
import { BarDistributionChart, TimeSeriesChart } from './AnalyticsCharts';
import AnalyticsFilterToolbar, {
  DEFAULT_ANALYTICS_FILTERS,
  type AnalyticsFilterState,
} from './AnalyticsFilterToolbar';
import {
  ManualAnalyticsModal,
  AnalyticsImportModal,
  AnalyticsComparisonDrawer,
  type ComparableAnalyticsEntity,
} from './ManualAndImportModals';
import {
  ContentAnalyticsView,
  SocialAccountsAnalyticsView,
  AudienceAnalyticsView,
  CampaignAnalyticsView,
  AffiliateAnalyticsView,
  RevenueProfitabilityView,
  AIProductivityView,
  WorkspaceAnalyticsView,
  ReportsAndInsightsView,
} from './AnalyticsSubTabs';

const ANALYTICS_TAB_ITEMS: Array<{ id: AnalyticsTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'content', label: 'Content Analytics' },
  { id: 'social', label: 'Social Accounts' },
  { id: 'audience', label: 'Audience Analytics' },
  { id: 'campaigns', label: 'Campaign Analytics' },
  { id: 'affiliates', label: 'Affiliate Analytics' },
  { id: 'revenue', label: 'Revenue & Profitability' },
  { id: 'ai', label: 'AI & Productivity' },
  { id: 'workspaces', label: 'Workspace Analytics' },
  { id: 'reports', label: 'Reports & Insights' },
];

const INITIAL_SOURCES: DataSourceHealth[] = [
  { key: 'dashboard', label: 'Dashboard Summary', endpoint: '/api/dashboard', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'projects', label: 'Projects', endpoint: '/api/projects', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'workspaces', label: 'Workspaces', endpoint: '/api/workspaces', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'channels', label: 'Social Accounts', endpoint: '/api/channels', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'campaigns', label: 'Campaigns', endpoint: '/api/campaigns', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'submissions', label: 'Submissions', endpoint: '/api/submissions', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'earnings', label: 'Earnings', endpoint: '/api/earnings', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'aiHistory', label: 'AI History', endpoint: '/api/ai/history', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'aiBudget', label: 'AI Budget', endpoint: '/api/ai/budget', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'calendar', label: 'Calendar Milestones', endpoint: '/api/calendar', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'assets', label: 'Assets Vault', endpoint: '/api/assets', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'clipping', label: 'Clipping Jobs', endpoint: '/api/clipping', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
  { key: 'ugc', label: 'UGC Briefs', endpoint: '/api/ugc', status: 'Data Unavailable', recordCount: null, lastUpdatedAt: null },
];

function classifyHttpStatus(statusCode: number): SourceHealthStatus {
  if (statusCode === 401) return 'Authentication Required';
  if (statusCode === 403) return 'Authorization Denied';
  if (statusCode === 404) return 'Data Unavailable';
  return 'API Error';
}

function getDateCutoff(filters: AnalyticsFilterState): { start: string | null; end: string | null } {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString().slice(0, 10);

  switch (filters.datePreset) {
    case 'today':
      return { start: todayStr, end: todayStr };
    case '7d':
      return { start: daysAgo(7), end: todayStr };
    case '30d':
      return { start: daysAgo(30), end: todayStr };
    case '90d':
      return { start: daysAgo(90), end: todayStr };
    case 'this_month':
      return { start: `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-01`, end: todayStr };
    case 'prev_month': {
      const firstThis = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const lastPrev = new Date(firstThis.getTime() - 86400000);
      const firstPrev = new Date(Date.UTC(lastPrev.getUTCFullYear(), lastPrev.getUTCMonth(), 1));
      return { start: firstPrev.toISOString().slice(0, 10), end: lastPrev.toISOString().slice(0, 10) };
    }
    case 'this_year':
      return { start: `${now.getUTCFullYear()}-01-01`, end: todayStr };
    case 'custom':
      return {
        start: filters.customStart || null,
        end: filters.customEnd || null,
      };
    case 'all':
    default:
      return { start: null, end: null };
  }
}

export default function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview');
  const [filters, setFilters] = useState<AnalyticsFilterState>(DEFAULT_ANALYTICS_FILTERS);
  const [sources, setSources] = useState<DataSourceHealth[]>(INITIAL_SOURCES);
  const [loadingKeys, setLoadingKeys] = useState<Record<string, boolean>>({});

  // Loaded data slices (independent per endpoint)
  const [workspaces, setWorkspaces] = useState<WorkspaceRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [channels, setChannels] = useState<ChannelRecord[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [earnings, setEarnings] = useState<EarningsResponse | null>(null);
  const [aiHistory, setAiHistory] = useState<AIGenerationRecord[]>([]);
  const [aiBudget, setAiBudget] = useState<AIBudgetRecord | null>(null);
  const [calendarItems, setCalendarItems] = useState<CalendarMilestone[]>([]);
  const [vaultAssetsCount, setVaultAssetsCount] = useState<number | null>(null);

  // Session-only user-reported analytics & comparison state
  const [manualRecords, setManualRecords] = useState<ManualAnalyticsRecord[]>([]);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [editingManual, setEditingManual] = useState<ManualAnalyticsRecord | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareEntities, setCompareEntities] = useState<ComparableAnalyticsEntity[]>([]);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const updateSource = useCallback(
    (key: string, patch: Partial<DataSourceHealth>) => {
      setSources((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
    },
    [],
  );

  const fetchOneSource = useCallback(
    async (key: string) => {
      const target = INITIAL_SOURCES.find((s) => s.key === key);
      if (!target || !target.endpoint) return;
      setLoadingKeys((prev) => ({ ...prev, [key]: true }));
      updateSource(key, { errorMessage: undefined });

      try {
        const res = await fetch(target.endpoint, { cache: 'no-store' });
        if (!res.ok) {
          updateSource(key, {
            status: classifyHttpStatus(res.status),
            recordCount: null,
            lastUpdatedAt: new Date().toISOString(),
            errorMessage: `HTTP ${res.status} (${res.statusText || 'Request failed'})`,
          });
          return;
        }

        const data = await res.json();
        let count: number | null = null;

        switch (key) {
          case 'dashboard': {
            const c = data?.stats?.vaultAssetsCount;
            if (typeof c === 'number') setVaultAssetsCount(c);
            count = 1;
            break;
          }
          case 'projects': {
            const list: ProjectRecord[] = Array.isArray(data?.projects) ? data.projects : Array.isArray(data) ? data : [];
            setProjects(list);
            count = list.length;
            break;
          }
          case 'workspaces': {
            const list: WorkspaceRecord[] = Array.isArray(data?.workspaces) ? data.workspaces : Array.isArray(data) ? data : [];
            setWorkspaces(list);
            count = list.length;
            break;
          }
          case 'channels': {
            const list: ChannelRecord[] = Array.isArray(data?.channels) ? data.channels : Array.isArray(data) ? data : [];
            setChannels(list);
            count = list.length;
            break;
          }
          case 'campaigns': {
            const list: CampaignRecord[] = Array.isArray(data?.campaigns) ? data.campaigns : Array.isArray(data) ? data : [];
            setCampaigns(list);
            count = list.length;
            break;
          }
          case 'submissions': {
            const list: SubmissionRecord[] = Array.isArray(data?.submissions) ? data.submissions : Array.isArray(data) ? data : [];
            setSubmissions(list);
            count = list.length;
            break;
          }
          case 'earnings': {
            setEarnings(data as EarningsResponse);
            count = Array.isArray(data?.submissions) ? data.submissions.length : 1;
            break;
          }
          case 'aiHistory': {
            const list: AIGenerationRecord[] = Array.isArray(data?.generations) ? data.generations : Array.isArray(data) ? data : [];
            setAiHistory(list);
            count = list.length;
            break;
          }
          case 'aiBudget': {
            setAiBudget((data?.budget || data) as AIBudgetRecord);
            count = 1;
            break;
          }
          case 'calendar': {
            const list: CalendarMilestone[] = Array.isArray(data?.milestones)
              ? data.milestones
              : Array.isArray(data?.items)
                ? data.items
                : Array.isArray(data)
                  ? data
                  : [];
            setCalendarItems(list);
            count = list.length;
            break;
          }
          case 'assets': {
            const list = Array.isArray(data?.assets) ? data.assets : Array.isArray(data) ? data : [];
            if (typeof list.length === 'number') setVaultAssetsCount(list.length);
            count = list.length;
            break;
          }
          case 'clipping': {
            const list = Array.isArray(data?.jobs) ? data.jobs : Array.isArray(data) ? data : [];
            count = list.length;
            break;
          }
          case 'ugc': {
            const list = Array.isArray(data?.briefs) ? data.briefs : Array.isArray(data) ? data : [];
            count = list.length;
            break;
          }
        }

        updateSource(key, {
          status: 'Available',
          recordCount: count,
          lastUpdatedAt: new Date().toISOString(),
          errorMessage: undefined,
        });
      } catch (err) {
        updateSource(key, {
          status: 'Invalid Response',
          recordCount: null,
          lastUpdatedAt: new Date().toISOString(),
          errorMessage: err instanceof Error ? err.message : 'Network error',
        });
      } finally {
        setLoadingKeys((prev) => ({ ...prev, [key]: false }));
      }
    },
    [updateSource],
  );

  const loadAllSources = useCallback(async () => {
    await Promise.all(INITIAL_SOURCES.map((s) => fetchOneSource(s.key)));
  }, [fetchOneSource]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      await Promise.all(INITIAL_SOURCES.map((s) => fetchOneSource(s.key)));
    });
    return () => {
      cancelled = true;
    };
  }, [fetchOneSource]);

  // Filtering logic
  const { start: dateStart, end: dateEnd } = useMemo(() => getDateCutoff(filters), [filters]);
  const invalidCustomDateRange =
    filters.datePreset === 'custom' &&
    Boolean(filters.customStart) &&
    Boolean(filters.customEnd) &&
    filters.customStart > filters.customEnd;

  const filteredManualRecords = useMemo(() => {
    if (invalidCustomDateRange) return [];
    const q = filters.search.trim().toLowerCase();
    return manualRecords.filter((r) => {
      if (filters.workspaceId !== 'all' && r.workspaceId !== filters.workspaceId) return false;
      if (filters.platform !== 'All' && r.platform.toLowerCase() !== filters.platform.toLowerCase()) return false;
      if (filters.currency !== 'All' && (r.currency || 'USD') !== filters.currency) return false;
      if (dateStart && r.observationDate < dateStart) return false;
      if (dateEnd && r.observationDate > dateEnd) return false;
      if (q && !`${r.title} ${r.platform} ${r.notes || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [manualRecords, filters, dateStart, dateEnd, invalidCustomDateRange]);

  const filteredProjects = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return projects.filter((p) => {
      if (filters.workspaceId !== 'all' && p.workspaceId !== filters.workspaceId) return false;
      if (q && !`${p.title || p.name || ''} ${p.status || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [projects, filters]);

  const filteredChannels = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return channels.filter((c) => {
      if (filters.platform !== 'All' && c.platform.toLowerCase() !== filters.platform.toLowerCase()) return false;
      if (q && !`${c.accountName} ${c.channelOrPageId || ''} ${c.platform}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [channels, filters]);

  const filteredCampaigns = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (filters.contentCategory !== 'All' && (c.category || '').toLowerCase() !== filters.contentCategory.toLowerCase()) return false;
      if (q && !`${c.title} ${c.brand} ${c.category || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [campaigns, filters]);

  // Derived KPI metrics (strict financial & historical accuracy)
  const kpiSummary = useMemo(() => {
    const manualViews = filteredManualRecords.reduce((s, r) => s + (r.views || 0), 0);
    const manualLikes = filteredManualRecords.reduce((s, r) => s + (r.likes || 0), 0);
    const manualComments = filteredManualRecords.reduce((s, r) => s + (r.comments || 0), 0);
    const manualShares = filteredManualRecords.reduce((s, r) => s + (r.shares || 0), 0);
    const hasAnyInteraction = filteredManualRecords.some(
      (r) => r.likes != null || r.comments != null || r.shares != null,
    );
    const ytCumulativeViews = filteredChannels.reduce(
      (s, c) => s + (parseNumericString(c.stats?.totalViews) || 0),
      0,
    );
    const hasManualViews = filteredManualRecords.some((r) => typeof r.views === 'number');
    const hasYtViews = filteredChannels.some((c) => parseNumericString(c.stats?.totalViews) != null);
    const totalReportedViews = hasManualViews || hasYtViews ? manualViews + ytCumulativeViews : null;

    const hasSubscribers = filteredChannels.some(
      (c) => parseNumericString(c.stats?.subscribers) != null,
    );
    const totalAudience = hasSubscribers
      ? filteredChannels.reduce((s, c) => s + (parseNumericString(c.stats?.subscribers) || 0), 0)
      : null;

    const completedProjects = filteredProjects.filter((p) => p.status === 'completed').length;
    const activeProjects = filteredProjects.filter((p) => p.status !== 'completed').length;

    const engRate = hasAnyInteraction
      ? engagementRateByViews(manualLikes, manualComments, manualShares, manualViews)
      : null;

    // USD-only top KPI earnings (never add /api/submissions or pipelineValue)
    const manualUsdRev = filteredManualRecords
      .filter((r) => (r.currency || 'USD') === 'USD' && typeof r.revenue === 'number')
      .reduce((s, r) => s + (r.revenue || 0), 0);
    const hasManualUsdRev = filteredManualRecords.some(
      (r) => (r.currency || 'USD') === 'USD' && typeof r.revenue === 'number',
    );
    const backendUsdEarned =
      earnings && typeof earnings.summary?.lifetimeYield === 'number'
        ? earnings.summary.lifetimeYield
        : null;
    const recordedEarningsUsd =
      backendUsdEarned != null || hasManualUsdRev ? (backendUsdEarned ?? 0) + manualUsdRev : null;

    // Expenses: AI budget spend + manual USD expenses; never treat missing as 0
    const manualUsdExp = filteredManualRecords
      .filter((r) => (r.currency || 'USD') === 'USD' && typeof r.expenses === 'number')
      .reduce((s, r) => s + (r.expenses || 0), 0);
    const hasManualUsdExp = filteredManualRecords.some(
      (r) => (r.currency || 'USD') === 'USD' && typeof r.expenses === 'number',
    );
    const aiSpendUsd = aiBudget && typeof aiBudget.spentUsd === 'number' ? aiBudget.spentUsd : null;
    const recordedExpensesUsd =
      aiSpendUsd != null || hasManualUsdExp ? (aiSpendUsd ?? 0) + manualUsdExp : null;

    const recordedNetProfitUsd = netProfit(recordedEarningsUsd, recordedExpensesUsd);

    return {
      totalReportedViews,
      hasYtViews,
      totalAudience,
      completedProjects,
      activeProjects,
      engRate,
      recordedEarningsUsd,
      recordedExpensesUsd,
      recordedNetProfitUsd,
    };
  }, [filteredManualRecords, filteredChannels, filteredProjects, earnings, aiBudget]);

  // Dated time-series from manual/imported records ONLY (no fabricated history)
  const timeSeriesPoints = useMemo(() => {
    const byDate = new Map<string, number>();
    filteredManualRecords.forEach((r) => {
      if (typeof r.views === 'number') {
        byDate.set(r.observationDate, (byDate.get(r.observationDate) || 0) + r.views);
      }
    });
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateLabel, value]) => ({ dateLabel, value }));
  }, [filteredManualRecords]);

  // Project status distribution from real projects
  const projectStatusDistribution = useMemo(() => {
    const map = new Map<string, number>();
    filteredProjects.forEach((p) => {
      const k = p.status || 'Unspecified';
      map.set(k, (map.get(k) || 0) + 1);
    });
    return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
  }, [filteredProjects]);

  // Deterministic Rule-Based Insights (pure — uses calendarItems.daysLeft rather than Date.now())
  const deterministicInsights = useMemo<DeterministicInsight[]>(() => {
    const items: DeterministicInsight[] = [];

    const overdueMilestones = calendarItems.filter((c) => c.daysLeft < 0);
    if (overdueMilestones.length > 0) {
      items.push({
        id: 'overdue-deadlines',
        severity: 'warning',
        title: `${overdueMilestones.length} Overdue Calendar Milestone(s)`,
        supportingRecord: overdueMilestones[0].title,
        metric: `${overdueMilestones.length} overdue`,
        dataSource: '/api/calendar',
        reason: 'Calendar milestones have daysLeft < 0.',
        suggestedAction: 'Review overdue deliverables in Calendar & Publish.',
        destinationHref: VERIFIED_ROUTES.calendar,
        destinationLabel: 'Open Calendar & Publish',
      });
    }

    const approachingMilestones = calendarItems.filter(
      (c) => c.kind === 'campaign' && c.daysLeft >= 0 && c.daysLeft <= 7,
    );
    if (approachingMilestones.length > 0) {
      items.push({
        id: 'approaching-campaigns',
        severity: 'info',
        title: `${approachingMilestones.length} Campaign Deadline(s) Within 7 Days`,
        supportingRecord: approachingMilestones[0].title,
        metric: `${approachingMilestones[0].daysLeft}d remaining`,
        dataSource: '/api/calendar',
        reason: 'Campaign milestones have 0 <= daysLeft <= 7.',
        suggestedAction: 'Prioritize active campaign submissions before deadline.',
        destinationHref: VERIFIED_ROUTES.campaigns,
        destinationLabel: 'View Campaigns',
      });
    }

    if (aiBudget && aiBudget.monthlyLimitUsd > 0 && aiBudget.spentUsd / aiBudget.monthlyLimitUsd >= 0.8) {
      const pct = ((aiBudget.spentUsd / aiBudget.monthlyLimitUsd) * 100).toFixed(1);
      items.push({
        id: 'ai-budget-high',
        severity: 'warning',
        title: `AI Budget Utilization at ${pct}%`,
        supportingRecord: 'Monthly AI Budget',
        metric: `${formatCurrencyAmount(aiBudget.spentUsd, 'USD')} / ${formatCurrencyAmount(aiBudget.monthlyLimitUsd, 'USD')}`,
        dataSource: '/api/ai/budget',
        reason: 'aiBudget.spentUsd / monthlyLimitUsd >= 0.80.',
        suggestedAction: 'Monitor remaining AI allowance before launching bulk generations.',
        destinationHref: VERIFIED_ROUTES.aiAssistant,
        destinationLabel: 'Open AI Assistant',
      });
    }

    if (channels.length > 0) {
      items.push({
        id: 'unverified-oauth',
        severity: 'info',
        title: `${channels.length} Stored Social Account Record(s) Without OAuth`,
        supportingRecord: channels[0].accountName,
        metric: `${channels.length} stored`,
        dataSource: '/api/channels',
        reason: 'OAuth publishing and period analytics remain pending.',
        suggestedAction: 'Review connection status and manual stats in Social Accounts.',
        destinationHref: VERIFIED_ROUTES.channels,
        destinationLabel: 'Manage Social Accounts',
      });
    }

    if (kpiSummary.recordedNetProfitUsd != null && kpiSummary.recordedNetProfitUsd < 0) {
      items.push({
        id: 'negative-profit',
        severity: 'warning',
        title: 'Recorded Net Loss Detected (USD)',
        supportingRecord: 'USD Financial Summary',
        metric: formatCurrencyAmount(kpiSummary.recordedNetProfitUsd, 'USD'),
        dataSource: '/api/earnings + Manual Records',
        reason: 'Recorded USD expenses exceed recorded USD earnings.',
        suggestedAction: 'Inspect cost breakdown in Revenue & Profitability.',
        destinationHref: VERIFIED_ROUTES.earnings,
        destinationLabel: 'Open Earnings Module',
      });
    }

    if (items.length === 0) {
      items.push({
        id: 'baseline-status',
        severity: 'info',
        title: 'No Deterministic Risk Alerts Triggered',
        supportingRecord: 'Workspace Baseline',
        metric: '0 alerts',
        dataSource: 'Loaded Sources',
        reason: 'No overdue milestones, high AI spend, or net loss detected in loaded records.',
        suggestedAction: 'Log manual analytics or resolve any unauthenticated sources to expand coverage.',
        destinationHref: VERIFIED_ROUTES.projects,
        destinationLabel: 'View Projects',
      });
    }

    return items;
  }, [calendarItems, aiBudget, channels, kpiSummary.recordedNetProfitUsd]);

  const aiStrategyPrompt = useMemo(() => {
    return [
      'Analyze my current Clipflow Studio creator performance based on verified workspace data:',
      `- Active Projects: ${kpiSummary.activeProjects} | Completed Projects: ${kpiSummary.completedProjects}`,
      `- Reported Views (cumulative + manual): ${kpiSummary.totalReportedViews ?? 'Not Available'}`,
      `- Recorded USD Earnings: ${formatCurrencyAmount(kpiSummary.recordedEarningsUsd, 'USD')}`,
      `- Recorded USD Expenses: ${formatCurrencyAmount(kpiSummary.recordedExpensesUsd, 'USD')}`,
      `- Recorded USD Net Profit: ${formatCurrencyAmount(kpiSummary.recordedNetProfitUsd, 'USD')}`,
      `- Open Campaigns Available: ${filteredCampaigns.length}`,
      'Recommend 3 concrete next steps for content output, campaign selection, and profitability.',
    ].join('\n');
  }, [kpiSummary, filteredCampaigns.length]);

  const handleSaveManual = (rec: ManualAnalyticsRecord) => {
    setManualRecords((prev) => {
      const idx = prev.findIndex((p) => p.id === rec.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = rec;
        return next;
      }
      return [rec, ...prev];
    });
    setEditingManual(null);
  };

  const handleImportConfirmed = (rows: ManualAnalyticsRecord[]) => {
    setManualRecords((prev) => [...rows, ...prev]);
  };

  const handleAddToCompare = (entity: ComparableAnalyticsEntity) => {
    setCompareEntities((prev) => {
      if (prev.some((e) => e.id === entity.id)) return prev;
      if (prev.length >= 4) return prev;
      return [...prev, entity];
    });
    setCompareOpen(true);
  };

  const channelSource = sources.find((s) => s.key === 'channels');
  const submissionsSource = sources.find((s) => s.key === 'submissions');

  const kpiCards: Array<{
    label: string;
    value: string;
    subtext: string;
    targetTab: AnalyticsTab;
    negative?: boolean;
  }> = [
    {
      label: 'Total Reported Views',
      value: kpiSummary.totalReportedViews != null ? kpiSummary.totalReportedViews.toLocaleString() : 'Not Available',
      subtext: kpiSummary.hasYtViews ? 'YouTube lifetime + manual (not period-only)' : 'Manual observations only',
      targetTab: 'content',
    },
    {
      label: 'Total Reported Audience',
      value: kpiSummary.totalAudience != null ? kpiSummary.totalAudience.toLocaleString() : 'Not Available',
      subtext: 'YouTube subscribers snapshot (not unique reach)',
      targetTab: 'audience',
    },
    {
      label: 'Published Content',
      value: String(kpiSummary.completedProjects),
      subtext: 'Completed projects · Calendar integration pending',
      targetTab: 'content',
    },
    {
      label: 'Engagement Rate',
      value: formatPercent(kpiSummary.engRate),
      subtext: 'Manual (likes + comments) / views',
      targetTab: 'content',
    },
    {
      label: 'Recorded Earnings',
      value: formatCurrencyAmount(kpiSummary.recordedEarningsUsd, 'USD'),
      subtext: 'USD only · Excludes pipeline estPayout',
      targetTab: 'revenue',
    },
    {
      label: 'Recorded Expenses',
      value: formatCurrencyAmount(kpiSummary.recordedExpensesUsd, 'USD'),
      subtext: 'USD AI spend + manual expenses',
      targetTab: 'revenue',
    },
    {
      label: 'Recorded Net Profit',
      value: formatCurrencyAmount(kpiSummary.recordedNetProfitUsd, 'USD'),
      subtext: 'USD Earnings minus USD Expenses',
      targetTab: 'revenue',
      negative: kpiSummary.recordedNetProfitUsd != null && kpiSummary.recordedNetProfitUsd < 0,
    },
    {
      label: 'Active Projects',
      value: String(kpiSummary.activeProjects),
      subtext: `Vault assets: ${vaultAssetsCount ?? 'Not Available'}`,
      targetTab: 'workspaces',
    },
  ];

  const healthyCount = sources.filter((s) => s.status === 'Available').length;

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-violet-400" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Analytics</h1>
            <span className="text-[11px] rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-violet-200">
              {healthyCount}/{sources.length} Sources Available
            </span>
          </div>
          <p className="text-sm text-zinc-400 mt-1">
            Understand your content performance, audience growth, campaign results and creator profitability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadAllSources}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200 hover:bg-white/5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Data
          </button>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200 hover:bg-white/5"
          >
            <Scale className="w-3.5 h-3.5" />
            Compare ({compareEntities.length}/4)
          </button>
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200 hover:bg-white/5"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Analytics
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingManual(null);
              setManualModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-medium text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Manual Analytics
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 hover:bg-emerald-500/20"
          >
            <Download className="w-3.5 h-3.5" />
            Export Reports
          </button>
        </div>
      </div>

      {/* 8 Clickable KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {kpiCards.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => setActiveTab(kpi.targetTab)}
            className={`text-left rounded-xl border p-4 transition-colors hover:border-violet-500/50 ${
              activeTab === kpi.targetTab
                ? 'border-violet-500/40 bg-[#16171d]'
                : 'border-white/10 bg-[#121215]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-zinc-400">{kpi.label}</span>
              <span className="text-[10px] text-violet-300">Open →</span>
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <div
                className={`text-xl font-bold ${
                  kpi.negative ? 'text-rose-400' : 'text-white'
                }`}
                style={kpi.negative ? { color: '#fb7185' } : undefined}
              >
                {kpi.value}
              </div>
              {kpi.negative && (
                <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                  Loss
                </span>
              )}
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">{kpi.subtext}</div>
          </button>
        ))}
      </div>

      {/* Global Filter Toolbar */}
      <AnalyticsFilterToolbar
        filters={filters}
        onChange={setFilters}
        workspaces={workspaces}
      />

      {/* 10 Internal Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-white/10">
        {ANALYTICS_TAB_ITEMS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'bg-violet-600 text-white'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Independent Source Health Strip */}
          <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Data Source Coverage (Independent Endpoints)
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className="text-[11px] text-violet-300 hover:underline"
              >
                Full Integration Health →
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {sources.map((src) => {
                const isLoading = Boolean(loadingKeys[src.key]);
                const badgeClass =
                  src.status === 'Available'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                    : isLoading
                      ? 'border-white/10 bg-white/5 text-zinc-300'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-200';
                return (
                  <div
                    key={src.key}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] ${badgeClass}`}
                  >
                    <span>{src.label}</span>
                    <span className="opacity-75">
                      {isLoading
                        ? '...'
                        : src.status === 'Available'
                          ? `(${src.recordCount ?? 0})`
                          : src.status}
                    </span>
                    {!isLoading && src.status !== 'Available' && (
                      <button
                        type="button"
                        onClick={() => fetchOneSource(src.key)}
                        className="underline ml-0.5 text-white"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <TimeSeriesChart
              title="Reported Views Over Time (User-Reported Dates Only)"
              unitLabel="Views"
              dataSource={
                filteredManualRecords.length > 0
                  ? 'User-Reported / Imported Session Observations'
                  : 'No dated time-series snapshots in database'
              }
              points={timeSeriesPoints}
              emptyMessage="Historical data unavailable. Log or import at least 2 dated observations to plot a time series."
            />
            <BarDistributionChart
              title="Projects by Status"
              dataSource="/api/projects"
              items={projectStatusDistribution}
              emptyMessage="No projects matched the active filters."
            />
          </div>

          {/* Deterministic Insights + AI Strategy Prompt Builder */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">
                  Deterministic Rule-Based Insights
                </h3>
                <span className="text-[10px] rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-zinc-300">
                  Rule-Based · Not AI-Generated
                </span>
              </div>
              <div className="space-y-2">
                {deterministicInsights.map((ins) => (
                  <div
                    key={ins.id}
                    className={`rounded-lg border p-3 text-xs space-y-1 ${
                      ins.severity === 'warning'
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-100'
                        : 'border-white/10 bg-[#0c0e13] text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        {ins.severity === 'warning' ? (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Info className="w-3.5 h-3.5 shrink-0 text-violet-300" />
                        )}
                        {ins.title}
                      </span>
                      <Link href={ins.destinationHref} className="underline text-[11px]">
                        {ins.destinationLabel}
                      </Link>
                    </div>
                    <p className="text-[11px] opacity-90">{ins.reason} {ins.suggestedAction}</p>
                    <div className="text-[10px] opacity-70">
                      {ins.dataSource} · {ins.metric}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-violet-400" />
                  <h3 className="text-sm font-semibold text-white">AI Strategy Assistant</h3>
                </div>
                <Link
                  href={VERIFIED_ROUTES.aiAssistant}
                  className="text-xs text-violet-300 hover:underline inline-flex items-center gap-1"
                >
                  Open AI Assistant <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
              <p className="text-xs text-zinc-400">
                Copy this pre-filled context prompt (using only verified session & database metrics) to ask the AI Assistant for strategy recommendations.
              </p>
              <pre className="rounded-lg border border-white/10 bg-[#0c0e13] p-3 text-[11px] text-zinc-300 whitespace-pre-wrap overflow-x-auto">
                {aiStrategyPrompt}
              </pre>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(aiStrategyPrompt);
                    setCopiedPrompt(true);
                    setTimeout(() => setCopiedPrompt(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white"
                >
                  {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedPrompt ? 'Prompt Copied' : 'Copy AI Prompt'}
                </button>
                <span className="inline-flex items-center text-[11px] text-zinc-500">
                  Note: Job detail route (/jobs/[id]) is currently unavailable.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'content' && (
        <ContentAnalyticsView
          manualRecords={filteredManualRecords}
          onOpenManual={() => {
            setEditingManual(null);
            setManualModalOpen(true);
          }}
          onEditManual={(r) => {
            setEditingManual(r);
            setManualModalOpen(true);
          }}
          onDeleteManual={(id) =>
            setManualRecords((prev) => prev.filter((item) => item.id !== id))
          }
          onAddToCompare={handleAddToCompare}
        />
      )}

      {activeTab === 'social' && (
        <SocialAccountsAnalyticsView
          channels={filteredChannels}
          channelError={
            channelSource && channelSource.status !== 'Available'
              ? channelSource.errorMessage || channelSource.status
              : null
          }
          onRetryChannels={() => fetchOneSource('channels')}
          onAddToCompare={handleAddToCompare}
        />
      )}

      {activeTab === 'audience' && (
        <AudienceAnalyticsView channels={filteredChannels} />
      )}

      {activeTab === 'campaigns' && (
        <CampaignAnalyticsView
          campaigns={filteredCampaigns}
          submissions={submissions}
          subError={
            submissionsSource && submissionsSource.status !== 'Available'
              ? submissionsSource.errorMessage || submissionsSource.status
              : null
          }
        />
      )}

      {activeTab === 'affiliates' && (
        <AffiliateAnalyticsView
          manualRecords={filteredManualRecords}
          onOpenManual={() => {
            setEditingManual(null);
            setManualModalOpen(true);
          }}
        />
      )}

      {activeTab === 'revenue' && (
        <RevenueProfitabilityView
          earnings={earnings}
          aiBudget={aiBudget}
          manualRecords={filteredManualRecords}
        />
      )}

      {activeTab === 'ai' && (
        <AIProductivityView
          aiHistory={aiHistory}
          aiBudget={aiBudget}
          projects={filteredProjects}
        />
      )}

      {activeTab === 'workspaces' && (
        <WorkspaceAnalyticsView
          workspaces={workspaces}
          projects={filteredProjects}
          onAddToCompare={handleAddToCompare}
        />
      )}

      {activeTab === 'reports' && (
        <ReportsAndInsightsView
          sources={sources}
          manualRecords={filteredManualRecords}
          projects={filteredProjects}
          campaigns={filteredCampaigns}
          onRetrySource={fetchOneSource}
        />
      )}

      {/* Modals & Drawers */}
      <ManualAnalyticsModal
        key={editingManual ? editingManual.id : manualModalOpen ? 'new-manual' : 'closed-manual'}
        open={manualModalOpen}
        workspaces={workspaces}
        existingRecords={manualRecords}
        editingRecord={editingManual}
        onClose={() => {
          setManualModalOpen(false);
          setEditingManual(null);
        }}
        onSaveRecord={handleSaveManual}
      />

      <AnalyticsImportModal
        open={importModalOpen}
        existingRecords={manualRecords}
        onClose={() => setImportModalOpen(false)}
        onImportConfirmed={handleImportConfirmed}
      />

      <AnalyticsComparisonDrawer
        open={compareOpen}
        entities={compareEntities}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) =>
          setCompareEntities((prev) => prev.filter((e) => e.id !== id))
        }
        onClearAll={() => setCompareEntities([])}
      />
    </div>
  );
}
