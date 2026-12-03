'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Cpu,
  RefreshCw,
  Download,
  Copy,
  Check,
  AlertTriangle,
  Activity,
  Ban,
} from 'lucide-react';
import {
  type JobsTab,
  type DataSourceHealth,
  type SourceHealthStatus,
  type JobApiRecord,
  type WorkerHealthResponse,
  type ClipJobRecord,
  type UgcRecord,
  type AIGenerationRecord,
  type AIBudgetRecord,
  type ProjectRecord,
  type WorkspaceRecord,
  JOBS_TAB_ITEMS,
  VERIFIED_ROUTES,
  getStatusMeta,
  getJobCategory,
  sanitizeErrorText,
  formatDuration,
} from './jobsConstants';
import { exportJobsCsv, exportJobsJson } from './jobsExport';
import JobsFilterToolbar, {
  DEFAULT_JOBS_FILTERS,
  type JobsFilterState,
} from './JobsFilterToolbar';
import { RetryConfirmationModal, CancelConfirmationModal } from './JobsActionModals';
import {
  JobProgressBar,
  ActiveJobsView,
  CompletedJobsView,
  FailedJobsView,
  ResourcesTabView,
  LogsDiagnosticsTabView,
} from './JobsSubViews';

const INITIAL_SOURCES: DataSourceHealth[] = [
  { key: 'jobs', label: 'Jobs Queue (Max 100)', endpoint: '/api/jobs', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'stats', label: 'Job Aggregate Stats', endpoint: '/api/jobs/stats', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'health', label: 'Worker Health', endpoint: '/api/jobs/health', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'aiHistory', label: 'AI History (Max 30)', endpoint: '/api/ai/history', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'aiBudget', label: 'AI Budget', endpoint: '/api/ai/budget', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'clipping', label: 'Clipping Pipeline', endpoint: '/api/clipping', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'ugc', label: 'UGC Studio', endpoint: '/api/ugc', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'projects', label: 'Projects', endpoint: '/api/projects', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'workspaces', label: 'Workspaces', endpoint: '/api/workspaces', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
];

function classifyHttp(code: number): SourceHealthStatus {
  if (code === 401) return 'Authentication Required';
  if (code === 403) return 'Authorization Denied';
  if (code === 404) return 'Integration Pending';
  return 'API Error';
}

export default function BackgroundJobsPage() {
  const [activeTab, setActiveTab] = useState<JobsTab>('overview');
  const [filters, setFilters] = useState<JobsFilterState>(DEFAULT_JOBS_FILTERS);
  const [sources, setSources] = useState<DataSourceHealth[]>(INITIAL_SOURCES);

  const [jobs, setJobs] = useState<JobApiRecord[]>([]);
  const [statsMap, setStatsMap] = useState<Record<string, number> | null>(null);
  const [health, setHealth] = useState<WorkerHealthResponse | null>(null);
  const [aiHistory, setAiHistory] = useState<AIGenerationRecord[]>([]);
  const [aiBudget, setAiBudget] = useState<AIBudgetRecord | null>(null);
  const [clipJobs, setClipJobs] = useState<ClipJobRecord[]>([]);
  const [ugcItems, setUgcItems] = useState<UgcRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceRecord[]>([]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedIds, setCopiedIds] = useState(false);
  const [retryTarget, setRetryTarget] = useState<JobApiRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<JobApiRecord | null>(null);
  const [staleWarning, setStaleWarning] = useState<string | null>(null);

  const inFlightRef = useRef(false);
  const errorStreakRef = useRef(0);

  const updateSource = useCallback((key: string, patch: Partial<DataSourceHealth>) => {
    setSources((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  }, []);

  const fetchOneSource = useCallback(
    async (key: string) => {
      const target = INITIAL_SOURCES.find((s) => s.key === key);
      if (!target) return;
      updateSource(key, { status: 'Loading', errorMessage: undefined });

      try {
        const res = await fetch(target.endpoint, { cache: 'no-store' });
        if (!res.ok) {
          updateSource(key, {
            status: classifyHttp(res.status),
            statusCode: res.status,
            recordCount: null,
            lastUpdatedAt: new Date().toISOString(),
            errorMessage: `HTTP ${res.status}`,
          });
          if (key === 'jobs') {
            errorStreakRef.current += 1;
            setStaleWarning(`Last refresh failed (HTTP ${res.status}). Preserving last known records.`);
          }
          return;
        }

        const json = await res.json();
        let count: number | null = null;
        switch (key) {
          case 'jobs': {
            const list = Array.isArray(json?.data) ? json.data : [];
            setJobs(list);
            count = list.length;
            errorStreakRef.current = 0;
            setStaleWarning(null);
            break;
          }
          case 'stats':
            setStatsMap((json?.data || null) as Record<string, number> | null);
            count = json?.data ? Object.keys(json.data).length : 0;
            break;
          case 'health':
            setHealth(json as WorkerHealthResponse);
            count = Array.isArray(json?.activeWorkers) ? json.activeWorkers.length : 0;
            break;
          case 'aiHistory': {
            const list = Array.isArray(json?.data) ? json.data : [];
            setAiHistory(list);
            count = list.length;
            break;
          }
          case 'aiBudget':
            setAiBudget((json?.data || null) as AIBudgetRecord | null);
            count = json?.data ? 1 : 0;
            break;
          case 'clipping': {
            const list = Array.isArray(json?.jobs) ? json.jobs : Array.isArray(json?.sessions) ? json.sessions : [];
            setClipJobs(list);
            count = list.length;
            break;
          }
          case 'ugc': {
            const list = Array.isArray(json?.briefs) ? json.briefs : Array.isArray(json?.projects) ? json.projects : [];
            setUgcItems(list);
            count = list.length;
            break;
          }
          case 'projects': {
            const list = Array.isArray(json?.projects) ? json.projects : Array.isArray(json) ? json : [];
            setProjects(list);
            count = list.length;
            break;
          }
          case 'workspaces': {
            const list = Array.isArray(json?.workspaces) ? json.workspaces : Array.isArray(json) ? json : [];
            setWorkspaces(list);
            count = list.length;
            break;
          }
        }

        updateSource(key, {
          status: count === 0 ? 'No Records' : 'Available',
          statusCode: res.status,
          recordCount: count,
          lastUpdatedAt: new Date().toISOString(),
          errorMessage: undefined,
        });
      } catch (err) {
        updateSource(key, {
          status: 'Invalid Response',
          statusCode: null,
          recordCount: null,
          lastUpdatedAt: new Date().toISOString(),
          errorMessage: err instanceof Error ? err.message : 'Network error',
        });
        if (key === 'jobs') {
          errorStreakRef.current += 1;
          setStaleWarning('Network error during refresh. Preserving last known state.');
        }
      }
    },
    [updateSource],
  );

  const loadAll = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      await Promise.all(INITIAL_SOURCES.map((s) => fetchOneSource(s.key)));
    } finally {
      inFlightRef.current = false;
    }
  }, [fetchOneSource]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      await loadAll();
    });
    return () => {
      cancelled = true;
    };
  }, [loadAll]);

  // Adaptive polling (pauses when hidden, backs off on repeated errors, prevents overlap)
  const hasActiveJobs = useMemo(
    () => jobs.some((j) => getStatusMeta(j.status).isActive),
    [jobs],
  );

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    const scheduleNext = () => {
      if (stopped) return;
      const baseMs = hasActiveJobs ? 8000 : 30000;
      const backoffFactor = Math.min(4, 2 ** errorStreakRef.current);
      timerId = setTimeout(async () => {
        if (stopped) return;
        if (typeof document !== 'undefined' && !document.hidden) {
          await Promise.all([
            fetchOneSource('jobs'),
            fetchOneSource('stats'),
            fetchOneSource('health'),
          ]);
        }
        scheduleNext();
      }, baseMs * backoffFactor);
    };

    scheduleNext();
    return () => {
      stopped = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [hasActiveJobs, fetchOneSource]);

  const invalidDateRange =
    Boolean(filters.startDate) &&
    Boolean(filters.endDate) &&
    filters.startDate > filters.endDate;

  const filteredJobs = useMemo(() => {
    if (invalidDateRange) return [];
    const q = filters.search.trim().toLowerCase();
    return jobs.filter((j) => {
      if (filters.status !== 'All' && j.status !== filters.status) return false;
      if (filters.category !== 'All' && getJobCategory(j.type) !== filters.category) return false;
      if (filters.workspaceId !== 'all' && j.workspaceId !== filters.workspaceId) return false;
      if (filters.projectId !== 'all' && j.projectId !== filters.projectId) return false;
      const createdDay = j.createdAt ? j.createdAt.slice(0, 10) : '';
      if (filters.startDate && createdDay < filters.startDate) return false;
      if (filters.endDate && createdDay > filters.endDate) return false;
      if (q && !`${j._id} ${j.type} ${j.currentStage || ''} ${j.error?.message || ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [jobs, filters, invalidDateRange]);

  const activeJobs = useMemo(
    () => filteredJobs.filter((j) => getStatusMeta(j.status).isActive),
    [filteredJobs],
  );
  const completedJobs = useMemo(
    () => filteredJobs.filter((j) => j.status === 'COMPLETED'),
    [filteredJobs],
  );
  const failedJobs = useMemo(
    () => filteredJobs.filter((j) => j.status === 'FAILED'),
    [filteredJobs],
  );

  // KPI metrics: prefer /api/jobs/stats aggregate counts; fallback to loaded recent 100 only if jobs loaded
  const jobsSource = sources.find((s) => s.key === 'jobs');
  const jobsLoaded = jobsSource?.status === 'Available' || jobsSource?.status === 'No Records';
  const healthSource = sources.find((s) => s.key === 'health');

  const kpi = useMemo(() => {
    const countFromStats = (keys: string[]): number | null => {
      if (!statsMap) return null;
      return keys.reduce((s, k) => s + (statsMap[k] || 0), 0);
    };

    const total = statsMap
      ? Object.values(statsMap).reduce((a, b) => a + b, 0)
      : jobsLoaded
        ? jobs.length
        : null;
    const queued = statsMap
      ? countFromStats(['QUEUED', 'SCHEDULED', 'RETRY_SCHEDULED'])
      : jobsLoaded
        ? jobs.filter((j) => ['QUEUED', 'SCHEDULED', 'RETRY_SCHEDULED'].includes(j.status)).length
        : null;
    const processing = statsMap
      ? countFromStats(['PROCESSING', 'CANCELLING'])
      : jobsLoaded
        ? jobs.filter((j) => ['PROCESSING', 'CANCELLING'].includes(j.status)).length
        : null;
    const completed = statsMap
      ? countFromStats(['COMPLETED'])
      : jobsLoaded
        ? jobs.filter((j) => j.status === 'COMPLETED').length
        : null;
    const failed = statsMap
      ? countFromStats(['FAILED'])
      : jobsLoaded
        ? jobs.filter((j) => j.status === 'FAILED').length
        : null;
    const cancelled = statsMap
      ? countFromStats(['CANCELLED'])
      : jobsLoaded
        ? jobs.filter((j) => j.status === 'CANCELLED').length
        : null;
    const attention = statsMap
      ? countFromStats(['FAILED', 'AWAITING_APPROVAL', 'CANCELLING'])
      : jobsLoaded
        ? jobs.filter((j) => ['FAILED', 'AWAITING_APPROVAL', 'CANCELLING'].includes(j.status)).length
        : null;

    const usdCosts = jobs.filter((j) => typeof j.actualCost === 'number' && (j.currency || 'USD') === 'USD');
    const recordedCostUsd =
      usdCosts.length > 0 ? usdCosts.reduce((s, j) => s + (j.actualCost || 0), 0) : null;

    return { total, queued, processing, completed, failed, cancelled, attention, recordedCostUsd };
  }, [statsMap, jobs, jobsLoaded]);

  const kpiCards: Array<{ label: string; value: string; sub: string; tab: JobsTab }> = [
    {
      label: 'Total Recorded Jobs',
      value: kpi.total != null ? String(kpi.total) : 'Not Available',
      sub: statsMap ? 'All recorded jobs (/api/jobs/stats)' : 'Recent jobs (max 100)',
      tab: 'history',
    },
    {
      label: 'Queued Jobs',
      value: kpi.queued != null ? String(kpi.queued) : 'Not Available',
      sub: 'Queued / Scheduled / Retry Scheduled',
      tab: 'active',
    },
    {
      label: 'Processing Jobs',
      value: kpi.processing != null ? String(kpi.processing) : 'Not Available',
      sub: 'Processing / Cancellation Requested',
      tab: 'active',
    },
    {
      label: 'Completed Jobs',
      value: kpi.completed != null ? String(kpi.completed) : 'Not Available',
      sub: 'Verified terminal COMPLETED',
      tab: 'completed',
    },
    {
      label: 'Failed Jobs',
      value: kpi.failed != null ? String(kpi.failed) : 'Not Available',
      sub: 'Eligible for manual retry',
      tab: 'failed',
    },
    {
      label: 'Cancelled Jobs',
      value: kpi.cancelled != null ? String(kpi.cancelled) : 'Not Available',
      sub: 'Terminal CANCELLED',
      tab: 'history',
    },
    {
      label: 'Jobs Requiring Attention',
      value: kpi.attention != null ? String(kpi.attention) : 'Not Available',
      sub: 'Failed / Awaiting Approval / Cancelling',
      tab: 'failed',
    },
    {
      label: 'Recorded Processing Costs',
      value: kpi.recordedCostUsd != null ? `$${kpi.recordedCostUsd.toFixed(4)} USD` : 'Not Available',
      sub: 'From loaded Job actualCost (USD)',
      tab: 'resources',
    },
  ];

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectedJobs = filteredJobs.filter((j) => selectedIds.includes(j._id));

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <Cpu className="w-6 h-6 text-violet-400" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Background Jobs</h1>
            <span className="text-[11px] rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-violet-200">
              {hasActiveJobs ? 'Polling Active (8s)' : 'Polling Idle (30s)'}
            </span>
          </div>
          <p className="text-sm text-zinc-400 mt-1">
            Monitor content generation, media processing and automated tasks across your creator workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={loadAll} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200 hover:bg-white/5">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Jobs
          </button>
          <button type="button" onClick={() => setActiveTab('active')} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-medium text-white">
            <Activity className="w-3.5 h-3.5" /> View Active Jobs ({activeJobs.length})
          </button>
          <button type="button" onClick={() => exportJobsCsv(filteredJobs)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200 hover:bg-white/5">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button type="button" onClick={() => exportJobsJson(filteredJobs)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200 hover:bg-white/5">
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
        </div>
      </div>

      {staleWarning && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{staleWarning}</span>
        </div>
      )}

      {/* 8 Clickable KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {kpiCards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => setActiveTab(c.tab)}
            className={`text-left rounded-xl border p-4 transition-colors hover:border-violet-500/50 ${
              activeTab === c.tab ? 'border-violet-500/40 bg-[#16171d]' : 'border-white/10 bg-[#121215]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-zinc-400">{c.label}</span>
              <span className="text-[10px] text-violet-300">Open →</span>
            </div>
            <div className="text-xl font-bold font-mono text-white mt-1.5">{c.value}</div>
            <div className="text-[11px] text-zinc-500 mt-1">{c.sub}</div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <JobsFilterToolbar filters={filters} onChange={setFilters} workspaces={workspaces} projects={projects} />

      {/* 7 Internal Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-white/10">
        {JOBS_TAB_ITEMS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === t.id ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Bulk Selection Bar */}
      {selectedJobs.length > 0 && (
        <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-violet-100">{selectedJobs.length} job(s) selected</span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportJobsCsv(selectedJobs, 'clipflow-jobs-selected')}
              className="rounded border border-white/15 px-2.5 py-1 text-white"
            >
              Export Selected CSV
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(selectedJobs.map((j) => j._id).join('\n'));
                setCopiedIds(true);
                setTimeout(() => setCopiedIds(false), 1500);
              }}
              className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1 text-white"
            >
              {copiedIds ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
              {copiedIds ? 'Copied IDs' : 'Copy IDs'}
            </button>
            <button type="button" onClick={() => setSelectedIds([])} className="text-zinc-300 hover:text-white">
              Clear
            </button>
          </div>
        </div>
      )}

      {/* TAB VIEWS */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Source Coverage Strip */}
          <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">Endpoint Coverage (Independent Fetching)</span>
              <button type="button" onClick={() => setActiveTab('logs')} className="text-violet-300 hover:underline">
                View Health Table →
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {sources.map((s) => (
                <div key={s.key} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px]">
                  <span className="text-zinc-200">{s.label}:</span>
                  <span className={s.status === 'Available' || s.status === 'No Records' ? 'text-emerald-300' : 'text-amber-300'}>
                    {s.status}
                  </span>
                  {s.status !== 'Available' && s.status !== 'No Records' && s.status !== 'Loading' && (
                    <button type="button" onClick={() => fetchOneSource(s.key)} className="underline text-violet-300">
                      Retry
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Separated Sources Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-1">
              <div className="font-semibold text-white">1. Queue Jobs (/api/jobs · Max 100)</div>
              <div className="text-zinc-400">Loaded: {jobs.length} · Active: {activeJobs.length} · Failed: {failedJobs.length}</div>
              <div className="text-[11px] text-zinc-500">Genuine MongoDB `Job` queue records</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-1">
              <div className="font-semibold text-white">2. Pipeline Records (Separated)</div>
              <div className="text-zinc-400">ClipJobs: {clipJobs.length} · UGC Projects: {ugcItems.length}</div>
              <div className="text-[11px] text-zinc-500">Counted separately (never double-counted with CLIP_PIPELINE)</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-1">
              <div className="font-semibold text-white">3. Recent AI History (Max 30)</div>
              <div className="text-zinc-400">AIGeneration records: {aiHistory.length}</div>
              <div className="text-[11px] text-zinc-500">Synchronous/manual AI records (not queue jobs)</div>
            </div>
          </div>

          {/* Quick Production Links */}
          <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2 text-xs">
            <div className="font-semibold text-white">Originating &amp; Connected Modules</div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Clipping Studio', href: VERIFIED_ROUTES.clipping },
                { label: 'Audio & Voiceover', href: VERIFIED_ROUTES.audio },
                { label: 'UGC Studio', href: VERIFIED_ROUTES.ugc },
                { label: 'AI Assistant', href: VERIFIED_ROUTES.aiAssistant },
                { label: 'Storyboards', href: VERIFIED_ROUTES.storyboards },
                { label: 'Templates & Exports', href: VERIFIED_ROUTES.templates },
                { label: 'Asset Library', href: VERIFIED_ROUTES.assets },
                { label: 'Projects', href: VERIFIED_ROUTES.projects },
                { label: 'Analytics', href: VERIFIED_ROUTES.analytics },
                { label: 'Finance & Budgets', href: VERIFIED_ROUTES.earnings },
                { label: 'Learning Hub', href: VERIFIED_ROUTES.learning },
                { label: 'Settings', href: VERIFIED_ROUTES.settings },
              ].map((m) => (
                <Link key={m.href} href={m.href} className="rounded-lg border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-zinc-300 hover:text-white">
                  {m.label} →
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'active' && (
        <ActiveJobsView jobs={activeJobs} onCancel={(j) => setCancelTarget(j)} />
      )}

      {activeTab === 'completed' && <CompletedJobsView jobs={completedJobs} />}

      {activeTab === 'failed' && (
        <FailedJobsView jobs={failedJobs} onRetry={(j) => setRetryTarget(j)} />
      )}

      {activeTab === 'history' && (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Recent Job History ({filteredJobs.length} loaded · API max 100)
            </h3>
          </div>

          {filteredJobs.length === 0 ? (
            <p className="text-zinc-500 py-6 text-center">
              No background jobs matched the active filters (or API requires authentication).
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-zinc-500">
                    <th className="py-2 pr-2">Sel</th>
                    <th className="py-2 pr-3">Job Type &amp; ID</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3">Progress</th>
                    <th className="py-2 px-3">Duration</th>
                    <th className="py-2 px-3">Error</th>
                    <th className="py-2 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredJobs.map((j) => {
                    const meta = getStatusMeta(j.status);
                    const canRetry = j.status === 'FAILED' || j.status === 'CANCELLED';
                    const canCancel = !['COMPLETED', 'FAILED', 'CANCELLED'].includes(j.status);
                    return (
                      <tr key={j._id}>
                        <td className="py-2 pr-2">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(j._id)}
                            onChange={() => toggleSelect(j._id)}
                          />
                        </td>
                        <td className="py-2 pr-3">
                          <Link href={`/jobs/${j._id}`} className="font-semibold text-white hover:underline">
                            {j.type}
                          </Link>
                          <div className="text-[10px] font-mono text-zinc-500">{j._id}</div>
                        </td>
                        <td className="py-2 px-3">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-2 px-3 min-w-[140px]">
                          <JobProgressBar job={j} />
                        </td>
                        <td className="py-2 px-3 font-mono text-zinc-300">
                          {formatDuration(j.startedAt, j.completedAt)}
                        </td>
                        <td className="py-2 px-3 text-rose-300 max-w-[200px] truncate">
                          {j.error?.message ? sanitizeErrorText(j.error.message) : '—'}
                        </td>
                        <td className="py-2 pl-3 text-right space-x-2">
                          <Link href={`/jobs/${j._id}`} className="text-violet-300 hover:underline">
                            Open
                          </Link>
                          {canRetry && (
                            <button type="button" onClick={() => setRetryTarget(j)} className="text-emerald-300 hover:underline">
                              Retry
                            </button>
                          )}
                          {canCancel && (
                            <button type="button" onClick={() => setCancelTarget(j)} className="text-rose-300 hover:underline inline-flex items-center gap-0.5">
                              <Ban className="w-3 h-3" /> Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'resources' && (
        <ResourcesTabView
          health={health}
          healthError={
            healthSource && healthSource.status !== 'Available' && healthSource.status !== 'No Records'
              ? healthSource.errorMessage || healthSource.status
              : null
          }
          onRetryHealth={() => fetchOneSource('health')}
          aiBudget={aiBudget}
          aiHistory={aiHistory}
        />
      )}

      {activeTab === 'logs' && (
        <LogsDiagnosticsTabView jobs={filteredJobs} sources={sources} onRetrySource={fetchOneSource} />
      )}

      {/* Confirmation Modals */}
      <RetryConfirmationModal
        job={retryTarget}
        onClose={() => setRetryTarget(null)}
        onRetried={(updated) => {
          setJobs((prev) => prev.map((j) => (j._id === updated._id ? updated : j)));
          loadAll();
        }}
      />

      <CancelConfirmationModal
        job={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onCancelled={(updated) => {
          setJobs((prev) => prev.map((j) => (j._id === updated._id ? updated : j)));
          loadAll();
        }}
      />
    </div>
  );
}
