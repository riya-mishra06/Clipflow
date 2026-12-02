'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  DollarSign,
  Eye,
  FolderKanban,
  Compass,
  Calendar,
  CheckSquare,
  TrendingUp,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  Plus,
  Sparkles,
  Upload,
  RefreshCw,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Share2,
  Cpu,
  Send,
  Layers,
  Clapperboard,
} from 'lucide-react';

// --- Types matching existing backend API responses ---

interface DashboardStats {
  pipelineValue: number;
  activeProjectsCount: number;
  openCampaignsCount: number;
  vaultAssetsCount: number;
}

interface ProjectRecord {
  _id: string;
  title: string;
  campaignTitle?: string;
  kind?: string;
  status: string;
  aspectRatio?: string;
  targetDuration?: string;
  estPayout?: string;
  deadlineDays?: number;
  updatedAt?: string;
  createdAt?: string;
}

interface CampaignRecord {
  _id: string;
  title: string;
  brand: string;
  category: string;
  baseRate: number;
  ratePer1kViews?: number;
  aspectRatio: string;
  deadlineDays?: number;
}

interface EarningsSummary {
  availableBalance: number;
  lockedEscrow: number;
  lifetimeYield: number;
  approvedCount: number;
  pendingCount: number;
  totalSubmissions: number;
}

interface EarningsTx {
  _id: string;
  projectTitle: string;
  campaignTitle: string;
  amount: number;
  amountFormatted: string;
  status: string;
  createdAt: string;
}

interface CalendarMilestone {
  id: string;
  kind: 'campaign' | 'project';
  title: string;
  subtitle: string;
  dueDate: string;
  daysLeft: number;
  urgency: 'urgent' | 'soon' | 'upcoming';
  href: string;
}

interface JobRecord {
  _id: string;
  type: string;
  status: string;
  projectId?: string;
  createdAt?: string;
  error?: string;
}

interface ChannelRecord {
  _id: string;
  platform: string;
  accountName: string;
  status: string;
}

interface SubmissionRecord {
  _id: string;
  projectTitle: string;
  campaignTitle: string;
  cutVersion: string;
  payoutAmount: string;
  status: string;
  createdAt: string;
}

interface ApiSectionState<T> {
  data: T | null;
  unavailable: boolean;
}

type PerfTab = 'earnings' | 'views' | 'engagement' | 'followers';
type DateRange = 'today' | '7d' | '30d' | 'custom';

function formatCurrency(val: number): string {
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function StudioDashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [fetchedAt, setFetchedAt] = useState<number>(0);
  const [dateRange, setDateRange] = useState<DateRange>('7d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [perfTab, setPerfTab] = useState<PerfTab>('earnings');
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);

  const [dashState, setDashState] = useState<
    ApiSectionState<{
      stats: DashboardStats;
      recentProjects: ProjectRecord[];
      recentCampaigns: CampaignRecord[];
    }>
  >({ data: null, unavailable: false });

  const [projectsState, setProjectsState] = useState<ApiSectionState<ProjectRecord[]>>({
    data: null,
    unavailable: false,
  });
  const [earningsState, setEarningsState] = useState<
    ApiSectionState<{ summary: EarningsSummary; transactions: EarningsTx[] }>
  >({ data: null, unavailable: false });
  const [calendarState, setCalendarState] = useState<ApiSectionState<CalendarMilestone[]>>({
    data: null,
    unavailable: false,
  });
  const [jobsState, setJobsState] = useState<ApiSectionState<JobRecord[]>>({
    data: null,
    unavailable: false,
  });
  const [channelsState, setChannelsState] = useState<ApiSectionState<ChannelRecord[]>>({
    data: null,
    unavailable: false,
  });
  const [submissionsState, setSubmissionsState] = useState<ApiSectionState<SubmissionRecord[]>>({
    data: null,
    unavailable: false,
  });

  const fetchDashboardData = useCallback(async () => {
    const safeFetch = async <T,>(url: string): Promise<ApiSectionState<T>> => {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return { data: null, unavailable: true };
        const json = await res.json();
        return { data: json as T, unavailable: false };
      } catch {
        return { data: null, unavailable: true };
      }
    };

    const [dashRes, projRes, earnRes, calRes, jobRes, chanRes, subRes] = await Promise.all([
      safeFetch<{
        stats: DashboardStats;
        recentProjects: ProjectRecord[];
        recentCampaigns: CampaignRecord[];
      }>('/api/dashboard'),
      safeFetch<{ data: ProjectRecord[] }>('/api/projects'),
      safeFetch<{ summary: EarningsSummary; transactions: EarningsTx[] }>('/api/earnings'),
      safeFetch<{ data: CalendarMilestone[] }>('/api/calendar'),
      safeFetch<{ data: JobRecord[] }>('/api/jobs'),
      safeFetch<{ data: ChannelRecord[] }>('/api/channels'),
      safeFetch<{ data: SubmissionRecord[] }>('/api/submissions'),
    ]);

    return { dashRes, projRes, earnRes, calRes, jobRes, chanRes, subRes };
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const res = await fetchDashboardData();
    setDashState(res.dashRes);
    setProjectsState({
      data: res.projRes.data?.data ?? null,
      unavailable: res.projRes.unavailable,
    });
    setEarningsState(res.earnRes);
    setCalendarState({
      data: res.calRes.data?.data ?? null,
      unavailable: res.calRes.unavailable,
    });
    setJobsState({
      data: res.jobRes.data?.data ?? null,
      unavailable: res.jobRes.unavailable,
    });
    setChannelsState({
      data: res.chanRes.data?.data ?? null,
      unavailable: res.chanRes.unavailable,
    });
    setSubmissionsState({
      data: res.subRes.data?.data ?? null,
      unavailable: res.subRes.unavailable,
    });
    setFetchedAt(Date.now());
    setLoading(false);
  }, [fetchDashboardData]);

  useEffect(() => {
    let active = true;
    fetchDashboardData().then((res) => {
      if (!active) return;
      setDashState(res.dashRes);
      setProjectsState({
        data: res.projRes.data?.data ?? null,
        unavailable: res.projRes.unavailable,
      });
      setEarningsState(res.earnRes);
      setCalendarState({
        data: res.calRes.data?.data ?? null,
        unavailable: res.calRes.unavailable,
      });
      setJobsState({
        data: res.jobRes.data?.data ?? null,
        unavailable: res.jobRes.unavailable,
      });
      setChannelsState({
        data: res.chanRes.data?.data ?? null,
        unavailable: res.chanRes.unavailable,
      });
      setSubmissionsState({
        data: res.subRes.data?.data ?? null,
        unavailable: res.subRes.unavailable,
      });
      setFetchedAt(Date.now());
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchDashboardData]);

  // --- Derived Metrics ---

  const allProjects = useMemo(
    () => projectsState.data ?? dashState.data?.recentProjects ?? [],
    [projectsState.data, dashState.data]
  );
  const transactions = useMemo(
    () => earningsState.data?.transactions ?? [],
    [earningsState.data]
  );
  const milestones = useMemo(() => calendarState.data ?? [], [calendarState.data]);
  const jobs = useMemo(() => jobsState.data ?? [], [jobsState.data]);
  const channels = useMemo(() => channelsState.data ?? [], [channelsState.data]);
  const submissions = useMemo(() => submissionsState.data ?? [], [submissionsState.data]);
  const recentCampaigns = useMemo(
    () => dashState.data?.recentCampaigns ?? [],
    [dashState.data]
  );

  const pendingSubmissions = useMemo(
    () => submissions.filter((s) => s.status === 'pending_review'),
    [submissions]
  );
  const failedJobs = useMemo(
    () => jobs.filter((j) => j.status === 'failed'),
    [jobs]
  );
  const activeJobs = useMemo(
    () => jobs.filter((j) => j.status === 'running' || j.status === 'queued'),
    [jobs]
  );
  const disconnectedChannels = useMemo(
    () => channels.filter((c) => c.status !== 'connected'),
    [channels]
  );

  // Project Status Donut breakdown (real project statuses)
  const statusBreakdown = useMemo(() => {
    const counts = {
      draft: 0,
      in_progress: 0,
      under_review: 0,
      ready_to_publish: 0,
      published: 0,
    };

    allProjects.forEach((p) => {
      const s = (p.status || '').toLowerCase();
      if (s === 'planned' || s === 'draft') counts.draft += 1;
      else if (s === 'active' || s === 'in_progress') counts.in_progress += 1;
      else if (s === 'in_review' || s === 'under_review') counts.under_review += 1;
      else if (s === 'ready_to_publish') counts.ready_to_publish += 1;
      else if (s === 'completed' || s === 'published') counts.published += 1;
      else counts.in_progress += 1;
    });

    return [
      { key: 'draft', label: 'Draft', count: counts.draft, color: '#958ea0', filter: 'planned' },
      { key: 'in_progress', label: 'In Progress', count: counts.in_progress, color: '#8b5cf6', filter: 'active' },
      { key: 'under_review', label: 'Under Review', count: counts.under_review, color: '#f59e0b', filter: 'in_review' },
      { key: 'ready_to_publish', label: 'Ready to Publish', count: counts.ready_to_publish, color: '#d0bcff', filter: 'completed' },
      { key: 'published', label: 'Published', count: counts.published, color: '#4edea3', filter: 'completed' },
    ];
  }, [allProjects]);

  const totalProjectsForDonut = statusBreakdown.reduce((acc, s) => acc + s.count, 0);

  // Real Earnings Chart Series filtered by DateRange
  const earningsChartSeries = useMemo(() => {
    if (!transactions.length) return [];
    const now = fetchedAt;
    const dayMs = 24 * 60 * 60 * 1000;

    const filtered = transactions.filter((tx) => {
      const ts = new Date(tx.createdAt).getTime();
      if (Number.isNaN(ts)) return false;
      if (dateRange === 'today') return now > 0 && now - ts <= dayMs;
      if (dateRange === '7d') return now > 0 && now - ts <= 7 * dayMs;
      if (dateRange === '30d') return now > 0 && now - ts <= 30 * dayMs;
      if (dateRange === 'custom') {
        const startTs = customStart ? new Date(customStart).getTime() : 0;
        const endTs = customEnd ? new Date(customEnd).getTime() + dayMs : Infinity;
        return ts >= startTs && ts <= endTs;
      }
      return true;
    });

    const byDate = new Map<string, number>();
    filtered.forEach((tx) => {
      const label = formatShortDate(tx.createdAt);
      byDate.set(label, (byDate.get(label) || 0) + tx.amount);
    });

    return Array.from(byDate.entries())
      .map(([label, value]) => ({ label, value }))
      .reverse();
  }, [transactions, dateRange, customStart, customEnd, fetchedAt]);

  // Prioritized Needs Attention Notifications (Real Data Only)
  const attentionItems = useMemo(() => {
    const items: {
      id: string;
      priority: number;
      tone: 'error' | 'warning' | 'info' | 'success';
      title: string;
      subtitle: string;
      href: string;
      icon: React.ComponentType<{ className?: string }>;
    }[] = [];

    failedJobs.slice(0, 3).forEach((job) => {
      items.push({
        id: `job-${job._id}`,
        priority: 1,
        tone: 'error',
        title: `Failed ${job.type.replace(/_/g, ' ')} job`,
        subtitle: job.error || 'Inspect job queue or retry in Clipping Studio',
        href: job.projectId ? `/clipping/${job.projectId}` : '/assets',
        icon: Cpu,
      });
    });

    disconnectedChannels.slice(0, 2).forEach((ch) => {
      items.push({
        id: `ch-${ch._id}`,
        priority: 2,
        tone: 'error',
        title: `${ch.platform.toUpperCase()} channel disconnected`,
        subtitle: `${ch.accountName} requires reconnection`,
        href: '/channels',
        icon: Share2,
      });
    });

    milestones
      .filter((m) => m.urgency === 'urgent')
      .slice(0, 3)
      .forEach((m) => {
        items.push({
          id: `due-${m.id}`,
          priority: 3,
          tone: 'warning',
          title: `Deadline in ${m.daysLeft}d: ${m.title}`,
          subtitle: m.subtitle,
          href: m.href,
          icon: Clock,
        });
      });

    pendingSubmissions.slice(0, 2).forEach((sub) => {
      items.push({
        id: `sub-${sub._id}`,
        priority: 4,
        tone: 'info',
        title: `Pending submission: ${sub.projectTitle}`,
        subtitle: `${sub.campaignTitle} • ${sub.payoutAmount}`,
        href: `/submissions/${sub._id}`,
        icon: Send,
      });
    });

    transactions
      .filter((t) => t.status === 'approved')
      .slice(0, 2)
      .forEach((tx) => {
        items.push({
          id: `tx-${tx._id}`,
          priority: 5,
          tone: 'success',
          title: `Payout approved: ${tx.amountFormatted}`,
          subtitle: `${tx.projectTitle} • ${tx.campaignTitle}`,
          href: '/earnings',
          icon: DollarSign,
        });
      });

    recentCampaigns.slice(0, 1).forEach((c) => {
      items.push({
        id: `camp-${c._id}`,
        priority: 6,
        tone: 'info',
        title: `New bounty: ${c.title}`,
        subtitle: `${c.brand} • $${c.baseRate}`,
        href: `/campaigns/${c._id}`,
        icon: Compass,
      });
    });

    return items.sort((a, b) => a.priority - b.priority).slice(0, 6);
  }, [failedJobs, disconnectedChannels, milestones, pendingSubmissions, transactions, recentCampaigns]);

  // Production Pipeline Stages (Real Counts)
  const pipelineStages = useMemo(() => {
    const discoveryCount = dashState.data?.stats.openCampaignsCount ?? 0;
    const planningCount = allProjects.filter((p) => p.status === 'planned').length;
    const editingCount = allProjects.filter((p) => p.status === 'active').length;
    const reviewCount =
      allProjects.filter((p) => p.status === 'in_review').length + pendingSubmissions.length;
    const publishingCount = milestones.filter((m) => m.kind === 'project').length;

    return [
      { label: 'Discovery', count: discoveryCount, href: '/campaigns', sub: 'Open campaigns' },
      { label: 'Planning', count: planningCount, href: '/projects?status=planned', sub: 'Planned cuts' },
      { label: 'Editing', count: editingCount, href: '/clipping', sub: 'Active timelines' },
      { label: 'Review', count: reviewCount, href: '/submissions', sub: 'In review' },
      { label: 'Publishing', count: publishingCount, href: '/calendar', sub: 'Scheduled' },
    ];
  }, [dashState.data, allProjects, pendingSubmissions.length, milestones]);

  // SVG Area Chart Geometry for Earnings
  const chartPoints = useMemo(() => {
    if (earningsChartSeries.length === 0) return [];
    const width = 560;
    const height = 160;
    const padX = 24;
    const padY = 20;
    const maxVal = Math.max(...earningsChartSeries.map((d) => d.value), 1);

    return earningsChartSeries.map((d, i) => {
      const x =
        earningsChartSeries.length === 1
          ? width / 2
          : padX + (i / (earningsChartSeries.length - 1)) * (width - padX * 2);
      const y = height - padY - (d.value / maxVal) * (height - padY * 2);
      return { ...d, x, y };
    });
  }, [earningsChartSeries]);

  const anyUnavailable =
    dashState.unavailable &&
    projectsState.unavailable &&
    earningsState.unavailable &&
    calendarState.unavailable;

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Bar: Title + Date Filter + Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-on-surface tracking-tight font-headline">
            Creator Command Center
          </h1>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Live overview of projects, earnings, campaigns, schedule, and alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg bg-surface-container-low border border-outline-variant/40 p-0.5 text-xs">
            {(
              [
                { key: 'today', label: 'Today' },
                { key: '7d', label: 'Last 7 Days' },
                { key: '30d', label: 'Last 30 Days' },
                { key: 'custom', label: 'Custom' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setDateRange(opt.key)}
                className={`px-2.5 py-1.5 rounded-md transition-colors ${
                  dateRange === opt.key
                    ? 'bg-primary-container text-on-primary-container font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {dateRange === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="date"
                aria-label="Start date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-8 px-2 rounded-lg bg-surface-container border border-outline-variant/40 text-on-surface code-timecode text-xs"
              />
              <span className="text-outline">to</span>
              <input
                type="date"
                aria-label="End date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-8 px-2 rounded-lg bg-surface-container border border-outline-variant/40 text-on-surface code-timecode text-xs"
              />
            </div>
          )}

          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="h-9 px-3 rounded-lg bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-xs font-medium text-on-surface flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-primary' : 'text-outline'}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Honest API / DB Unavailable Banner */}
      {!loading && anyUnavailable && (
        <div className="rounded-xl bg-error-container/25 border border-error/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-error shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-on-surface">
                Studio data APIs are currently unavailable
              </div>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Database-backed endpoints could not be reached. Metrics are shown as unavailable rather than mocked.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="h-9 px-3.5 rounded-lg bg-error-container text-on-error-container text-xs font-semibold shrink-0 hover:opacity-90 transition-opacity"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* A. Overview KPI Cards (6 compact clickable cards) */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {/* 1. Total Earnings */}
        <Link
          href="/earnings"
          className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 hover:border-primary/50 hover:bg-surface-container transition-all group flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-on-surface-variant">Total Earnings</span>
            <DollarSign className="w-4 h-4 text-tertiary" />
          </div>
          {loading ? (
            <div className="h-7 w-20 bg-surface-container-high rounded animate-pulse" />
          ) : earningsState.unavailable ? (
            <div className="text-sm font-semibold text-outline">Unavailable</div>
          ) : (
            <div className="text-xl font-bold text-tertiary code-timecode">
              {formatCurrency(earningsState.data?.summary.lifetimeYield ?? 0)}
            </div>
          )}
          <div className="text-[11px] text-outline flex items-center justify-between">
            <span>
              {earningsState.unavailable
                ? 'Earnings API offline'
                : `${formatCurrency(earningsState.data?.summary.lockedEscrow ?? 0)} pending`}
            </span>
            <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
          </div>
        </Link>

        {/* 2. Total Views */}
        <Link
          href="/channels"
          className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 hover:border-primary/50 hover:bg-surface-container transition-all group flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-on-surface-variant">Total Views</span>
            <Eye className="w-4 h-4 text-primary" />
          </div>
          {loading ? (
            <div className="h-7 w-20 bg-surface-container-high rounded animate-pulse" />
          ) : (
            <div className="text-sm font-semibold text-outline">Unavailable</div>
          )}
          <div className="text-[11px] text-outline flex items-center justify-between">
            <span>Analytics API not connected</span>
            <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
          </div>
        </Link>

        {/* 3. Active Projects */}
        <Link
          href="/projects"
          className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 hover:border-primary/50 hover:bg-surface-container transition-all group flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-on-surface-variant">Active Projects</span>
            <FolderKanban className="w-4 h-4 text-brand-violet" />
          </div>
          {loading ? (
            <div className="h-7 w-14 bg-surface-container-high rounded animate-pulse" />
          ) : dashState.unavailable && projectsState.unavailable ? (
            <div className="text-sm font-semibold text-outline">Unavailable</div>
          ) : (
            <div className="text-xl font-bold text-on-surface code-timecode">
              {dashState.data?.stats.activeProjectsCount ?? allProjects.length}
            </div>
          )}
          <div className="text-[11px] text-outline flex items-center justify-between">
            <span>
              {dashState.data
                ? `${formatCurrency(dashState.data.stats.pipelineValue)} est. pipeline`
                : 'Projects workspace'}
            </span>
            <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
          </div>
        </Link>

        {/* 4. Available Campaigns */}
        <Link
          href="/campaigns"
          className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 hover:border-primary/50 hover:bg-surface-container transition-all group flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-on-surface-variant">Available Campaigns</span>
            <Compass className="w-4 h-4 text-primary" />
          </div>
          {loading ? (
            <div className="h-7 w-14 bg-surface-container-high rounded animate-pulse" />
          ) : dashState.unavailable ? (
            <div className="text-sm font-semibold text-outline">Unavailable</div>
          ) : (
            <div className="text-xl font-bold text-on-surface code-timecode">
              {dashState.data?.stats.openCampaignsCount ?? 0}
            </div>
          )}
          <div className="text-[11px] text-outline flex items-center justify-between">
            <span>Open bounties</span>
            <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
          </div>
        </Link>

        {/* 5. Scheduled Content */}
        <Link
          href="/calendar"
          className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 hover:border-primary/50 hover:bg-surface-container transition-all group flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-on-surface-variant">Scheduled Content</span>
            <Calendar className="w-4 h-4 text-secondary" />
          </div>
          {loading ? (
            <div className="h-7 w-14 bg-surface-container-high rounded animate-pulse" />
          ) : calendarState.unavailable ? (
            <div className="text-sm font-semibold text-outline">Unavailable</div>
          ) : (
            <div className="text-xl font-bold text-on-surface code-timecode">
              {milestones.length}
            </div>
          )}
          <div className="text-[11px] text-outline flex items-center justify-between">
            <span>Upcoming milestones</span>
            <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
          </div>
        </Link>

        {/* 6. Pending Tasks */}
        <Link
          href="/submissions"
          className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 hover:border-primary/50 hover:bg-surface-container transition-all group flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-on-surface-variant">Pending Tasks</span>
            <CheckSquare className="w-4 h-4 text-amber-400" />
          </div>
          {loading ? (
            <div className="h-7 w-14 bg-surface-container-high rounded animate-pulse" />
          ) : submissionsState.unavailable && jobsState.unavailable ? (
            <div className="text-sm font-semibold text-outline">Unavailable</div>
          ) : (
            <div className="text-xl font-bold text-on-surface code-timecode">
              {pendingSubmissions.length + activeJobs.length + failedJobs.length}
            </div>
          )}
          <div className="text-[11px] text-outline flex items-center justify-between">
            <span>{pendingSubmissions.length} reviews • {failedJobs.length} failed jobs</span>
            <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
          </div>
        </Link>
      </section>

      {/* B. Performance Analytics (7-col) + C. Project Status Donut (5-col) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* B. Performance Analytics */}
        <div className="lg:col-span-7 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-on-surface font-headline">
                Performance Analytics
              </h2>
              <p className="text-xs text-outline mt-0.5">
                {perfTab === 'earnings'
                  ? 'Verified submission payouts over selected period'
                  : 'Social platform telemetry'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg bg-surface-container p-0.5 border border-outline-variant/30 text-xs">
                {(
                  [
                    { key: 'earnings', label: 'Earnings' },
                    { key: 'views', label: 'Views' },
                    { key: 'engagement', label: 'Engagement' },
                    { key: 'followers', label: 'Follower Growth' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPerfTab(tab.key)}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      perfTab === tab.key
                        ? 'bg-primary-container text-on-primary-container font-semibold'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <Link
                href={perfTab === 'earnings' ? '/earnings' : '/channels'}
                className="text-xs text-primary hover:underline flex items-center gap-0.5 shrink-0"
              >
                <span>View Details</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="h-44 rounded-lg bg-surface-container animate-pulse" />
          ) : perfTab !== 'earnings' ? (
            <div className="h-44 rounded-lg bg-surface-container/60 border border-outline-variant/30 flex flex-col items-center justify-center text-center px-4 gap-2">
              <TrendingUp className="w-6 h-6 text-outline" />
              <div className="text-xs font-semibold text-on-surface">
                {perfTab === 'views'
                  ? 'Views'
                  : perfTab === 'engagement'
                  ? 'Engagement'
                  : 'Follower Growth'}{' '}
                Analytics Unavailable
              </div>
              <p className="text-[11px] text-outline max-w-md">
                No social analytics sync endpoint is connected yet. Connect channels in Social Accounts or switch to Earnings to inspect live payout data.
              </p>
              <Link
                href="/channels"
                className="mt-1 px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-bright text-xs text-primary border border-outline-variant/40 transition-colors"
              >
                Manage Social Channels
              </Link>
            </div>
          ) : earningsState.unavailable ? (
            <div className="h-44 rounded-lg bg-surface-container/60 border border-outline-variant/30 flex flex-col items-center justify-center text-center px-4 gap-2">
              <AlertCircle className="w-6 h-6 text-error" />
              <div className="text-xs font-semibold text-on-surface">Earnings data unavailable</div>
              <button
                type="button"
                onClick={loadAll}
                className="px-3 py-1 rounded-lg bg-surface-container-high text-xs text-primary border border-outline-variant/40"
              >
                Retry
              </button>
            </div>
          ) : chartPoints.length === 0 ? (
            <div className="h-44 rounded-lg bg-surface-container/60 border border-outline-variant/30 flex flex-col items-center justify-center text-center px-4 gap-1.5">
              <DollarSign className="w-6 h-6 text-outline" />
              <div className="text-xs font-semibold text-on-surface">
                No earnings recorded in this date range
              </div>
              <p className="text-[11px] text-outline">
                Submit completed cuts to campaigns to track real payout trends.
              </p>
            </div>
          ) : (
            <div className="relative">
              {hoveredPointIdx !== null && chartPoints[hoveredPointIdx] && (
                <div className="absolute right-2 top-0 z-10 px-2.5 py-1.5 rounded-lg bg-surface-container-high border border-primary/40 text-xs shadow-lg">
                  <div className="text-[10px] text-outline">
                    {chartPoints[hoveredPointIdx].label}
                  </div>
                  <div className="font-bold text-tertiary code-timecode">
                    {formatCurrency(chartPoints[hoveredPointIdx].value)}
                  </div>
                </div>
              )}

              <svg viewBox="0 0 560 160" className="w-full h-44 overflow-visible">
                <defs>
                  <linearGradient id="earnAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Horizontal hairline grid */}
                {[30, 85, 140].map((yLine) => (
                  <line
                    key={yLine}
                    x1="24"
                    y1={yLine}
                    x2="536"
                    y2={yLine}
                    stroke="#494454"
                    strokeOpacity="0.3"
                    strokeDasharray="3 3"
                  />
                ))}

                {chartPoints.length > 1 && (
                  <>
                    <path
                      d={`M ${chartPoints[0].x} 140 ${chartPoints
                        .map((p) => `L ${p.x} ${p.y}`)
                        .join(' ')} L ${chartPoints[chartPoints.length - 1].x} 140 Z`}
                      fill="url(#earnAreaGrad)"
                    />
                    <path
                      d={`M ${chartPoints.map((p) => `${p.x} ${p.y}`).join(' L ')}`}
                      fill="none"
                      stroke="#d0bcff"
                      strokeWidth="2.2"
                    />
                  </>
                )}

                {chartPoints.map((pt, idx) => (
                  <g key={`${pt.label}-${idx}`}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={hoveredPointIdx === idx ? 6 : 4}
                      fill="#8b5cf6"
                      stroke="#d0bcff"
                      strokeWidth="2"
                      className="cursor-pointer transition-all"
                      onMouseEnter={() => setHoveredPointIdx(idx)}
                      onMouseLeave={() => setHoveredPointIdx(null)}
                      onClick={() => router.push('/earnings')}
                    />
                    <text
                      x={pt.x}
                      y="156"
                      textAnchor="middle"
                      className="fill-[#958ea0] text-[10px]"
                    >
                      {pt.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </div>

        {/* C. Project Status Donut Chart */}
        <div className="lg:col-span-5 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-on-surface font-headline">
                Project Status
              </h2>
              <p className="text-xs text-outline mt-0.5">
                Click any status to filter Projects
              </p>
            </div>
            <Link
              href="/projects"
              className="text-xs text-primary hover:underline flex items-center gap-0.5"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          {loading ? (
            <div className="h-44 rounded-lg bg-surface-container animate-pulse" />
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
              {/* Donut SVG */}
              <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                  {totalProjectsForDonut === 0 ? (
                    <circle
                      cx="60"
                      cy="60"
                      r="44"
                      fill="none"
                      stroke="#33353a"
                      strokeWidth="14"
                    />
                  ) : (
                    (() => {
                      const circumference = 2 * Math.PI * 44;
                      let offset = 0;
                      return statusBreakdown.map((seg) => {
                        if (seg.count === 0) return null;
                        const dash = (seg.count / totalProjectsForDonut) * circumference;
                        const currentOffset = offset;
                        offset += dash;
                        return (
                          <circle
                            key={seg.key}
                            cx="60"
                            cy="60"
                            r="44"
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={hoveredSegment === seg.key ? '16' : '14'}
                            strokeDasharray={`${dash} ${circumference - dash}`}
                            strokeDashoffset={-currentOffset}
                            className="cursor-pointer transition-all"
                            onMouseEnter={() => setHoveredSegment(seg.key)}
                            onMouseLeave={() => setHoveredSegment(null)}
                            onClick={() => router.push(`/projects?status=${seg.filter}`)}
                          />
                        );
                      });
                    })()
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold text-on-surface code-timecode">
                    {totalProjectsForDonut}
                  </span>
                  <span className="text-[10px] text-outline uppercase tracking-wider">
                    Projects
                  </span>
                </div>
              </div>

              {/* Clickable Legend */}
              <div className="flex-1 w-full space-y-1.5">
                {statusBreakdown.map((seg) => (
                  <Link
                    key={seg.key}
                    href={`/projects?status=${seg.filter}`}
                    onMouseEnter={() => setHoveredSegment(seg.key)}
                    onMouseLeave={() => setHoveredSegment(null)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                      hoveredSegment === seg.key
                        ? 'bg-surface-container-high text-on-surface'
                        : 'text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span>{seg.label}</span>
                    </span>
                    <span className="font-semibold text-on-surface code-timecode">{seg.count}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Lower 12-Col Grid: 8-Col Left (Pipeline, Opportunities, Recent Projects) + 4-Col Right (Needs Attention, Quick Actions, Schedule) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 8 Columns */}
        <div className="lg:col-span-8 space-y-4">
          {/* F. Production Pipeline */}
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-on-surface font-headline">
                  Production Pipeline
                </h2>
                <p className="text-xs text-outline mt-0.5">
                  Live item counts across workflow stages
                </p>
              </div>
              <Link
                href="/projects"
                className="text-xs text-primary hover:underline flex items-center gap-0.5"
              >
                <span>All Projects</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {pipelineStages.map((stage, idx) => (
                <Link
                  key={stage.label}
                  href={stage.href}
                  className="p-3 rounded-lg bg-surface-container border border-outline-variant/30 hover:border-primary/50 hover:bg-surface-container-high transition-all group flex flex-col justify-between gap-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] text-outline">
                    <span className="code-timecode">0{idx + 1}</span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 group-hover:text-primary transition-all" />
                  </div>
                  <div className="text-lg font-bold text-on-surface code-timecode">
                    {loading ? '—' : stage.count}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-on-surface group-hover:text-primary transition-colors">
                      {stage.label}
                    </div>
                    <div className="text-[10px] text-outline">{stage.sub}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* D. Campaign & Earning Opportunities */}
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-on-surface font-headline">
                  Campaign &amp; Earning Opportunities
                </h2>
                <p className="text-xs text-outline mt-0.5">
                  Open brand bounties, trending formats, and affiliate links
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <Link href="/trends" className="text-on-surface-variant hover:text-primary transition-colors">
                  Trend Discovery
                </Link>
                <Link href="/campaigns" className="text-primary hover:underline flex items-center gap-0.5">
                  <span>Explore All</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[1, 2, 3].map((k) => (
                  <div key={k} className="h-24 rounded-lg bg-surface-container animate-pulse" />
                ))}
              </div>
            ) : recentCampaigns.length === 0 ? (
              <div className="p-6 rounded-lg bg-surface-container/60 border border-outline-variant/30 text-center space-y-2">
                <div className="text-xs font-semibold text-on-surface">
                  {dashState.unavailable ? 'Campaigns API unavailable' : 'No open campaigns yet'}
                </div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <Link
                    href="/campaigns/new"
                    className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                  >
                    Import Campaign
                  </Link>
                  <Link
                    href="/trends"
                    className="px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-xs font-medium border border-outline-variant/40"
                  >
                    Browse Trends
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {recentCampaigns.map((camp) => (
                  <Link
                    key={camp._id}
                    href={`/campaigns/${camp._id}`}
                    className="p-3.5 rounded-lg bg-surface-container border border-outline-variant/30 hover:border-primary/50 hover:bg-surface-container-high transition-all flex flex-col justify-between gap-2 group"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-secondary-container/50 text-secondary font-medium">
                        {camp.category}
                      </span>
                      <span className="text-tertiary font-bold code-timecode">
                        ${camp.baseRate}
                        {camp.ratePer1kViews ? ` + $${camp.ratePer1kViews}/k` : ''}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-on-surface group-hover:text-primary transition-colors line-clamp-1">
                      {camp.title}
                    </div>
                    <div className="text-[11px] text-outline flex items-center justify-between">
                      <span className="truncate">by {camp.brand}</span>
                      <span className="code-timecode shrink-0">
                        {camp.deadlineDays ? `${camp.deadlineDays}d left` : camp.aspectRatio}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent Projects Table */}
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-outline-variant/30 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-on-surface font-headline">
                  Recent Projects
                </h2>
                <p className="text-xs text-outline">Latest active cuts and studio drafts</p>
              </div>
              <Link
                href="/projects/new"
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Project</span>
              </Link>
            </div>

            {loading ? (
              <div className="p-6 space-y-2">
                {[1, 2, 3].map((k) => (
                  <div key={k} className="h-12 rounded-lg bg-surface-container animate-pulse" />
                ))}
              </div>
            ) : allProjects.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-2.5">
                <Clapperboard className="w-8 h-8 text-outline mx-auto opacity-50" />
                <div className="text-xs font-semibold text-on-surface">No projects created yet</div>
                <p className="text-[11px] text-outline max-w-sm mx-auto">
                  Start a new clipping, storyboard, or UGC project to track it here.
                </p>
                <div className="pt-1">
                  <Link
                    href="/projects/new"
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Project</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-outline-variant/30">
                {allProjects.slice(0, 5).map((proj) => (
                  <Link
                    key={proj._id}
                    href={`/projects/${proj._id}`}
                    className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-surface-container transition-colors group"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-primary-container/20 text-primary">
                          {proj.status.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[11px] text-outline code-timecode">
                          {proj.aspectRatio || '9:16'}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-on-surface group-hover:text-primary transition-colors truncate">
                        {proj.title}
                      </div>
                      <div className="text-[11px] text-outline truncate">
                        {proj.campaignTitle || 'Original Studio Project'}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <div className="text-[10px] text-outline uppercase">Est. Yield</div>
                        <div className="text-xs font-bold text-tertiary code-timecode">
                          {proj.estPayout || '$0.00'}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-outline group-hover:text-primary transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Columns */}
        <div className="lg:col-span-4 space-y-4">
          {/* E. Important Notifications — Needs Attention */}
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <h2 className="text-sm font-semibold text-on-surface font-headline">
                  Needs Attention
                </h2>
              </div>
              <Link href="/submissions" className="text-xs text-primary hover:underline">
                View Queue
              </Link>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((k) => (
                  <div key={k} className="h-12 rounded-lg bg-surface-container animate-pulse" />
                ))}
              </div>
            ) : attentionItems.length === 0 ? (
              <div className="p-4 rounded-lg bg-surface-container/60 border border-outline-variant/30 flex items-center gap-2.5 text-xs text-on-surface-variant">
                <CheckCircle2 className="w-4 h-4 text-tertiary shrink-0" />
                <span>All caught up — no urgent alerts right now.</span>
              </div>
            ) : (
              <div className="divide-y divide-outline-variant/30">
                {attentionItems.map((item) => {
                  const Icon = item.icon;
                  const toneColor =
                    item.tone === 'error'
                      ? 'text-error bg-error-container/30'
                      : item.tone === 'warning'
                      ? 'text-amber-400 bg-amber-500/15'
                      : item.tone === 'success'
                      ? 'text-tertiary bg-tertiary-container/25'
                      : 'text-primary bg-primary-container/20';

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2.5 hover:opacity-90 transition-opacity group"
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${toneColor}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-on-surface group-hover:text-primary transition-colors line-clamp-1">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-outline line-clamp-1">{item.subtitle}</div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-outline shrink-0 mt-1 group-hover:text-primary" />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* H. Quick Actions */}
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-on-surface font-headline">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/projects/new"
                className="h-10 px-3 rounded-lg bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container text-xs font-semibold flex items-center gap-2 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Create Project</span>
              </Link>
              <Link
                href="/trends"
                className="h-10 px-3 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface border border-outline-variant/40 text-xs font-medium flex items-center gap-2 transition-colors"
              >
                <TrendingUp className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="truncate">Discover Trends</span>
              </Link>
              <Link
                href="/campaigns"
                className="h-10 px-3 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface border border-outline-variant/40 text-xs font-medium flex items-center gap-2 transition-colors"
              >
                <Compass className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="truncate">Explore Campaigns</span>
              </Link>
              <Link
                href="/ai-assistant"
                className="h-10 px-3 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface border border-outline-variant/40 text-xs font-medium flex items-center gap-2 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="truncate">AI Assistant</span>
              </Link>
              <Link
                href="/assets/upload"
                className="h-10 px-3 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface border border-outline-variant/40 text-xs font-medium flex items-center gap-2 transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="truncate">Upload Asset</span>
              </Link>
              <Link
                href="/calendar"
                className="h-10 px-3 rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface border border-outline-variant/40 text-xs font-medium flex items-center gap-2 transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="truncate">Schedule Content</span>
              </Link>
            </div>
          </div>

          {/* G. Upcoming Schedule */}
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-on-surface font-headline">
                Upcoming Schedule
              </h2>
              <Link
                href="/calendar"
                className="text-xs text-primary hover:underline flex items-center gap-0.5"
              >
                <span>View Calendar</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((k) => (
                  <div key={k} className="h-11 rounded-lg bg-surface-container animate-pulse" />
                ))}
              </div>
            ) : calendarState.unavailable ? (
              <div className="p-3 rounded-lg bg-surface-container/60 border border-outline-variant/30 text-xs text-outline">
                Schedule API unavailable.
              </div>
            ) : milestones.length === 0 ? (
              <div className="p-4 rounded-lg bg-surface-container/60 border border-outline-variant/30 text-xs text-outline text-center">
                No upcoming campaign or project deadlines.
              </div>
            ) : (
              <div className="divide-y divide-outline-variant/30">
                {milestones.slice(0, 5).map((ev) => (
                  <Link
                    key={`${ev.kind}-${ev.id}`}
                    href={ev.href}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 hover:opacity-90 transition-opacity group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Layers className="w-3.5 h-3.5 text-primary shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-on-surface group-hover:text-primary transition-colors truncate">
                          {ev.title}
                        </div>
                        <div className="text-[11px] text-outline truncate">{ev.subtitle}</div>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded code-timecode shrink-0 ${
                        ev.urgency === 'urgent'
                          ? 'bg-error-container/40 text-error font-semibold'
                          : ev.urgency === 'soon'
                          ? 'bg-amber-500/15 text-amber-400 font-medium'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {ev.daysLeft}d
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
