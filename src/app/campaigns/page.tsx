'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Compass,
  Plus,
  Calculator,
  RefreshCw,
  Bookmark,
  BookmarkCheck,
  GitCompare,
  FolderPlus,
  Layers,
  Clock,
  AlertCircle,
  Sparkles,
  Eye,
  Briefcase,
  Send,
  DollarSign,
} from 'lucide-react';
import CampaignFilterToolbar, {
  DEFAULT_CAMPAIGN_FILTERS,
  type CampaignFilterState,
} from './CampaignFilterToolbar';
import CampaignCalculatorModal from './CampaignCalculatorModal';
import AddCampaignModal from './AddCampaignModal';
import CampaignComparisonDrawer from './CampaignComparisonDrawer';
import {
  SavedCampaignsView,
  MyCampaignsView,
  SubmissionsTabView,
  EarningsTabView,
  type PersonalCampaignEntry,
} from './CampaignWorkflowTabs';
import {
  type CampaignRecord,
  type SubmissionRecord,
  type EarningsSummaryResponse,
  type WorkspaceOption,
  type ProjectOption,
  type CampaignTab,
  type PersonalWorkflowStatus,
  VERIFIED_ROUTES,
  buildSafeHref,
  formatCurrency,
} from './campaignConstants';

export default function CampaignsDashboardPage() {
  const [activeTab, setActiveTab] = useState<CampaignTab>('discover');
  const [filters, setFilters] = useState<CampaignFilterState>(DEFAULT_CAMPAIGN_FILTERS);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Core loaded records
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savedCampaigns, setSavedCampaigns] = useState<CampaignRecord[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [localSubmissionDrafts, setLocalSubmissionDrafts] = useState<SubmissionRecord[]>([]);
  const [earnings, setEarnings] = useState<EarningsSummaryResponse | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [workspaceId, setWorkspaceId] = useState<string>('');
  const [projects, setProjects] = useState<ProjectOption[]>([]);

  // Loading & error states
  const [loadingCampaigns, setLoadingCampaigns] = useState(true);
  const [loadingPrivate, setLoadingPrivate] = useState(true);
  const [campaignsError, setCampaignsError] = useState<string | null>(null);
  const [privateAuthRequired, setPrivateAuthRequired] = useState(false);
  const [submissionsError, setSubmissionsError] = useState<string | null>(null);
  const [earningsError, setEarningsError] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);

  // Session-only extended data, personal workflow, comparison & modals
  const [extendedByCampaignId, setExtendedByCampaignId] = useState<
    Record<string, Partial<CampaignRecord>>
  >({});
  const [personalEntries, setPersonalEntries] = useState<PersonalCampaignEntry[]>([]);
  const [compareItems, setCompareItems] = useState<CampaignRecord[]>([]);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [calculatorCampaign, setCalculatorCampaign] = useState<CampaignRecord | null>(null);
  const [showCalculator, setShowCalculator] = useState(false);

  const loadAllData = useCallback(async (wsId: string) => {
    setLoadingCampaigns(true);
    setLoadingPrivate(true);
    setCampaignsError(null);
    setSubmissionsError(null);
    setEarningsError(null);

    try {
      const [campRes, savedRes, subRes, earnRes, projRes] = await Promise.all([
        fetch('/api/campaigns', { cache: 'no-store' }).catch(() => null),
        fetch('/api/campaigns/saved', { cache: 'no-store' }).catch(() => null),
        fetch('/api/submissions', { cache: 'no-store' }).catch(() => null),
        fetch('/api/earnings', { cache: 'no-store' }).catch(() => null),
        fetch(`/api/projects${wsId ? `?workspaceId=${encodeURIComponent(wsId)}` : ''}`, {
          cache: 'no-store',
        }).catch(() => null),
      ]);

      if (campRes && campRes.ok) {
        const j = await campRes.json().catch(() => ({}));
        setCampaigns(Array.isArray(j.data) ? j.data : []);
      } else {
        setCampaignsError(`Failed to load campaigns (${campRes?.status || 'network error'}).`);
      }

      if (savedRes && savedRes.ok) {
        const sj = await savedRes.json().catch(() => ({}));
        setSavedIds(new Set(Array.isArray(sj.savedIds) ? sj.savedIds : []));
        setSavedCampaigns(Array.isArray(sj.data) ? sj.data : []);
      }

      if (subRes && subRes.ok) {
        const subJson = await subRes.json().catch(() => ({}));
        setSubmissions(Array.isArray(subJson.data) ? subJson.data : []);
        setPrivateAuthRequired(false);
      } else if (subRes && subRes.status === 401) {
        setPrivateAuthRequired(true);
        setSubmissions([]);
      } else if (subRes) {
        setSubmissionsError(`Submissions unavailable (${subRes.status}).`);
      }

      if (earnRes && earnRes.ok) {
        const earnJson = await earnRes.json().catch(() => null);
        setEarnings(earnJson);
      } else if (earnRes && earnRes.status === 401) {
        setPrivateAuthRequired(true);
        setEarnings(null);
      } else if (earnRes) {
        setEarningsError(`Earnings unavailable (${earnRes.status}).`);
      }

      if (projRes && projRes.ok) {
        const pj = await projRes.json().catch(() => ({}));
        setProjects(Array.isArray(pj.data) ? pj.data : Array.isArray(pj) ? pj : []);
      }

      setLastRefreshedAt(new Date().toISOString());
    } finally {
      setLoadingCampaigns(false);
      setLoadingPrivate(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      let firstWs = '';
      try {
        const wsRes = await fetch('/api/workspaces');
        if (wsRes.ok && !cancelled) {
          const wsJson = await wsRes.json();
          const list: WorkspaceOption[] = Array.isArray(wsJson.data)
            ? wsJson.data
            : Array.isArray(wsJson)
              ? wsJson
              : [];
          setWorkspaces(list);
          firstWs = list[0]?._id || '';
          setWorkspaceId(firstWs);
        }
      } catch {
        // Optional workspace fetch
      }
      if (!cancelled) {
        await loadAllData(firstWs);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadAllData]);

  const enrichedCampaigns = useMemo(() => {
    return campaigns.map((c) => ({
      ...c,
      ...(extendedByCampaignId[c._id] || {}),
    }));
  }, [campaigns, extendedByCampaignId]);

  const filteredCampaigns = useMemo(() => {
    const list = enrichedCampaigns.filter((c) => {
      if (filters.source !== 'All Sources') {
        const src = (c.source || '').toLowerCase();
        if (filters.source === 'Whop' && !src.includes('whop')) return false;
        else if (
          filters.source === 'Whop Content Rewards' &&
          !src.includes('content rewards') &&
          !src.includes('whop')
        ) {
          return false;
        } else if (
          filters.source !== 'Whop' &&
          filters.source !== 'Whop Content Rewards' &&
          !src.includes(filters.source.toLowerCase())
        ) {
          return false;
        }
      }
      if (filters.niche !== 'All' && c.category !== filters.niche) return false;
      if (filters.paymentModel !== 'All Models' && c.payoutModel !== filters.paymentModel) {
        return false;
      }
      if (filters.difficulty !== 'All' && c.difficulty !== filters.difficulty) return false;
      if (
        filters.publishingPlatform !== 'All Platforms' &&
        c.publishingPlatforms &&
        !c.publishingPlatforms.includes(filters.publishingPlatform)
      ) {
        return false;
      }
      if (filters.minReward.trim()) {
        const min = Number(filters.minReward);
        if (Number.isFinite(min) && (c.baseRate ?? 0) < min) return false;
      }
      if (filters.maxDeadlineDays.trim()) {
        const maxD = Number(filters.maxDeadlineDays);
        if (Number.isFinite(maxD) && (c.deadlineDays ?? 999) > maxD) return false;
      }
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase();
        const hay = [c.title, c.brand, c.source, c.category, c.brief, ...(c.tags || [])]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (filters.sortBy === 'reward') return (b.baseRate || 0) - (a.baseRate || 0);
      if (filters.sortBy === 'deadline') return (a.deadlineDays ?? 999) - (b.deadlineDays ?? 999);
      const tA = new Date(a.createdAt || 0).getTime();
      const tB = new Date(b.createdAt || 0).getTime();
      return tB - tA;
    });
  }, [enrichedCampaigns, filters]);

  const upcomingDeadlines = useMemo(() => {
    return enrichedCampaigns
      .filter((c) => typeof c.deadlineDays === 'number' && c.deadlineDays <= 7)
      .sort((a, b) => (a.deadlineDays ?? 99) - (b.deadlineDays ?? 99));
  }, [enrichedCampaigns]);

  const handleToggleSave = async (campaignId: string) => {
    try {
      const res = await fetch('/api/campaigns/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId }),
      });
      if (res.ok) {
        const json = await res.json();
        setSavedIds(new Set(json.savedIds || []));
        const refSaved = await fetch('/api/campaigns/saved', { cache: 'no-store' });
        if (refSaved.ok) {
          const sj = await refSaved.json();
          setSavedCampaigns(Array.isArray(sj.data) ? sj.data : []);
        }
      } else if (res.status === 401) {
        setCampaignsError('Sign in to bookmark campaigns permanently.');
      }
    } catch {
      setCampaignsError('Network error toggling campaign bookmark.');
    }
  };

  const handleTrackInMyCampaigns = (campaign: CampaignRecord) => {
    setPersonalEntries((prev) => {
      if (prev.some((p) => p.campaign._id === campaign._id)) return prev;
      return [{ campaign, status: 'Interested', notes: '', priority: 'Medium' }, ...prev];
    });
    setActiveTab('my_campaigns');
  };

  const handleAddToCompare = (campaign: CampaignRecord) => {
    const nextCount = compareItems.some((c) => c._id === campaign._id)
      ? compareItems.length
      : Math.min(4, compareItems.length + 1);
    setCompareItems((prev) => {
      if (prev.some((c) => c._id === campaign._id)) return prev;
      if (prev.length >= 4) return [...prev.slice(1), campaign];
      return [...prev, campaign];
    });
    if (nextCount >= 2) {
      setShowCompareDrawer(true);
    }
  };

  const pendingSubmissionsCount = submissions.filter((s) => s.status === 'pending_review').length;
  const joinedCount = personalEntries.filter((e) => e.status === 'Joined').length;

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      {/* Header */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center">
              <Compass className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Campaigns</h1>
              <p className="text-xs sm:text-sm text-zinc-400">
                Discover opportunities, create content and earn rewards.
              </p>
            </div>
          </div>
          {lastRefreshedAt && (
            <p className="text-[11px] text-zinc-500 pl-11">
              Last refreshed from Clipflow APIs: {new Date(lastRefreshedAt).toLocaleTimeString()}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workspaces.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#121215] px-3 py-1.5">
              <Layers className="w-3.5 h-3.5 text-violet-400" />
              <select
                aria-label="Workspace context"
                value={workspaceId}
                onChange={(e) => {
                  const next = e.target.value;
                  setWorkspaceId(next);
                  Promise.resolve().then(() => loadAllData(next));
                }}
                className="bg-transparent text-xs text-zinc-200 focus:outline-none"
              >
                {workspaces.map((ws) => (
                  <option key={ws._id} value={ws._id} className="bg-[#121215]">
                    {ws.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className="rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            Discover Campaigns
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-semibold text-white transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Campaign
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('my_campaigns')}
            className="rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            My Campaigns ({personalEntries.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setCalculatorCampaign(null);
              setShowCalculator(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <Calculator className="w-3.5 h-3.5 text-violet-400" />
            Reward Calculator
          </button>

          <button
            type="button"
            onClick={() => setShowCompareDrawer(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <GitCompare className="w-3.5 h-3.5 text-violet-400" />
            Compare ({compareItems.length})
          </button>

          <Link
            href={VERIFIED_ROUTES.campaignsSources}
            className="rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            Sources
          </Link>

          <button
            type="button"
            disabled={loadingCampaigns}
            onClick={() => loadAllData(workspaceId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:bg-white/10 disabled:opacity-50 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingCampaigns ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>
      </header>

      {campaignsError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-center gap-2 text-xs text-rose-200">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{campaignsError}</span>
        </div>
      )}

      {/* 6 Clickable KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('discover')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Available Campaigns</div>
          <div className="text-xl font-bold text-white mt-1">
            {loadingCampaigns ? '—' : campaigns.length}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Open in Clipflow</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('my_campaigns')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Joined (Self-Tracked)</div>
          <div className="text-xl font-bold text-white mt-1">{joinedCount}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Session workflow</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('my_campaigns')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Workspace Projects</div>
          <div className="text-xl font-bold text-white mt-1">
            {loadingPrivate ? '—' : privateAuthRequired ? 'Unavailable' : projects.length}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">In selected workspace</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Pending Submissions</div>
          <div className="text-xl font-bold text-white mt-1">
            {loadingPrivate
              ? '—'
              : privateAuthRequired
                ? 'Unavailable'
                : pendingSubmissionsCount}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Internal review</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('earnings')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Approved (Internal)</div>
          <div className="text-xl font-bold text-emerald-300 mt-1">
            {loadingPrivate
              ? '—'
              : earnings
                ? formatCurrency(earnings.summary.availableBalance)
                : 'Unavailable'}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Reported submissions</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilters((prev) => ({ ...prev, maxDeadlineDays: '7', sortBy: 'deadline' }));
            setActiveTab('discover');
          }}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Upcoming Deadlines</div>
          <div className="text-xl font-bold text-amber-300 mt-1">{upcomingDeadlines.length}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Due within 7 days</div>
        </button>
      </section>

      {/* 5 Internal Navigation Tabs */}
      <nav className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {(
          [
            { id: 'discover', label: 'Discover', icon: Compass },
            { id: 'my_campaigns', label: 'My Campaigns', icon: Briefcase },
            { id: 'saved', label: `Saved Campaigns (${savedIds.size})`, icon: Bookmark },
            { id: 'submissions', label: 'Submissions', icon: Send },
            { id: 'earnings', label: 'Earnings', icon: DollarSign },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition ${
                active
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#121215] text-zinc-300 border border-white/10 hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: DISCOVER */}
      {activeTab === 'discover' && (
        <div className="space-y-5">
          {/* Upcoming Deadlines Compact Strip */}
          {upcomingDeadlines.length > 0 && (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-amber-200">
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>{upcomingDeadlines.length}</strong> campaign
                  {upcomingDeadlines.length === 1 ? '' : 's'} due within 7 days (earliest:{' '}
                  <Link
                    href={`/campaigns/${upcomingDeadlines[0]._id}`}
                    className="underline hover:text-white"
                  >
                    {upcomingDeadlines[0].title}
                  </Link>{' '}
                  — {upcomingDeadlines[0].deadlineDays}d left)
                </span>
              </div>
              <Link href={VERIFIED_ROUTES.calendar} className="text-xs text-violet-300 hover:text-violet-200">
                Open Calendar →
              </Link>
            </div>
          )}

          <CampaignFilterToolbar
            filters={filters}
            onChange={setFilters}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            totalMatching={filteredCampaigns.length}
          />

          {loadingCampaigns ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-60 rounded-xl bg-[#121215] border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : filteredCampaigns.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
              <Compass className="w-8 h-8 text-zinc-500 mx-auto" />
              <p className="text-sm font-medium text-zinc-200">No matching campaigns found</p>
              <p className="text-xs text-zinc-500">
                Adjust your filters, add a campaign manually, or manage ingest sources.
              </p>
              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-medium text-white"
                >
                  + Add Campaign
                </button>
                <Link
                  href={VERIFIED_ROUTES.campaignsSources}
                  className="rounded-lg border border-white/15 bg-[#1a1b21] px-3.5 py-2 text-xs text-zinc-200"
                >
                  Manage Sources
                </Link>
              </div>
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                  : 'space-y-3'
              }
            >
              {filteredCampaigns.map((camp) => {
                const isSaved = savedIds.has(camp._id);
                const isCompared = compareItems.some((c) => c._id === camp._id);

                return (
                  <div
                    key={camp._id}
                    className={`rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/40 transition p-4 flex ${
                      viewMode === 'list'
                        ? 'flex-col lg:flex-row lg:items-center justify-between gap-4'
                        : 'flex-col justify-between gap-3'
                    }`}
                  >
                    <div className="space-y-2.5 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
                            {camp.source}
                          </span>
                          <span className="text-[11px] text-zinc-400">{camp.category}</span>
                        </div>

                        <button
                          type="button"
                          aria-label="Bookmark campaign"
                          onClick={() => handleToggleSave(camp._id)}
                          className="p-1.5 rounded-lg border border-white/10 bg-[#0c0e13] text-zinc-400 hover:text-white"
                        >
                          {isSaved ? (
                            <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Bookmark className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div>
                        <Link
                          href={`/campaigns/${camp._id}`}
                          className="text-sm font-semibold text-white hover:text-violet-300 transition block"
                        >
                          {camp.title}
                        </Link>
                        <p className="text-xs text-zinc-400 mt-0.5">by {camp.brand}</p>
                      </div>

                      {camp.brief && (
                        <p className="text-xs text-zinc-400 line-clamp-2">{camp.brief}</p>
                      )}

                      <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                        <div className="rounded bg-[#0c0e13] px-2 py-1.5">
                          <span className="text-zinc-500 block text-[10px]">Payout</span>
                          <span className="text-zinc-200 font-medium truncate block">
                            {formatCurrency(camp.baseRate, camp.currency)}
                          </span>
                        </div>
                        <div className="rounded bg-[#0c0e13] px-2 py-1.5">
                          <span className="text-zinc-500 block text-[10px]">Pool</span>
                          <span className="text-zinc-200 font-medium truncate block">
                            {camp.estPool || 'N/A'}
                          </span>
                        </div>
                        <div className="rounded bg-[#0c0e13] px-2 py-1.5">
                          <span className="text-zinc-500 block text-[10px]">Deadline</span>
                          <span className="text-amber-300 font-medium">
                            {camp.deadlineDays ? `${camp.deadlineDays}d left` : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                      <Link
                        href={`/campaigns/${camp._id}`}
                        className="inline-flex items-center gap-1 rounded-md bg-violet-600 hover:bg-violet-500 px-2.5 py-1 text-[11px] font-medium text-white"
                      >
                        <Eye className="w-3 h-3" />
                        Details
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setCalculatorCampaign(camp);
                          setShowCalculator(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200 hover:border-violet-500/40"
                      >
                        <Calculator className="w-3 h-3" />
                        Estimate
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAddToCompare(camp)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] ${
                          isCompared
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                            : 'border-white/10 bg-[#0c0e13] text-zinc-300'
                        }`}
                      >
                        <GitCompare className="w-3 h-3" />
                        Compare
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTrackInMyCampaigns(camp)}
                        className="rounded-md border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2.5 py-1 text-[11px] text-zinc-200"
                      >
                        + Workflow
                      </button>

                      <Link
                        href={buildSafeHref(VERIFIED_ROUTES.newProject, {
                          campaignId: camp._id,
                          workspaceId,
                        })}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2.5 py-1 text-[11px] text-zinc-200"
                      >
                        <FolderPlus className="w-3 h-3 text-violet-400" />
                        Project
                      </Link>

                      <Link
                        href={buildSafeHref(VERIFIED_ROUTES.aiAssistant, {
                          campaignId: camp._id,
                          workspaceId,
                          task: 'document_analysis',
                        })}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2 py-1 text-[11px] text-violet-300"
                        title="Analyze with AI"
                      >
                        <Sparkles className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY CAMPAIGNS */}
      {activeTab === 'my_campaigns' && (
        <MyCampaignsView
          entries={personalEntries}
          workspaceId={workspaceId}
          onUpdateStatus={(id, status: PersonalWorkflowStatus) =>
            setPersonalEntries((prev) =>
              prev.map((e) => (e.campaign._id === id ? { ...e, status } : e)),
            )
          }
          onUpdateNotes={(id, notes) =>
            setPersonalEntries((prev) =>
              prev.map((e) => (e.campaign._id === id ? { ...e, notes } : e)),
            )
          }
          onRemoveEntry={(id) =>
            setPersonalEntries((prev) => prev.filter((e) => e.campaign._id !== id))
          }
          onGoToDiscover={() => setActiveTab('discover')}
        />
      )}

      {/* TAB 3: SAVED CAMPAIGNS */}
      {activeTab === 'saved' && (
        <SavedCampaignsView
          savedCampaigns={savedCampaigns}
          loading={loadingCampaigns}
          authRequired={privateAuthRequired}
          workspaceId={workspaceId}
          onToggleSave={handleToggleSave}
          onAddToCompare={handleAddToCompare}
          onTrackInMyCampaigns={handleTrackInMyCampaigns}
        />
      )}

      {/* TAB 4: SUBMISSIONS */}
      {activeTab === 'submissions' && (
        <SubmissionsTabView
          submissions={submissions}
          localDrafts={localSubmissionDrafts}
          campaigns={enrichedCampaigns}
          projects={projects}
          loading={loadingPrivate}
          error={submissionsError}
          onRefresh={() => loadAllData(workspaceId)}
          onAddLocalDraft={(d) => setLocalSubmissionDrafts((prev) => [d, ...prev])}
        />
      )}

      {/* TAB 5: EARNINGS */}
      {activeTab === 'earnings' && (
        <EarningsTabView
          earnings={earnings}
          loading={loadingPrivate}
          error={earningsError}
        />
      )}

      {/* Modals & Drawers */}
      <AddCampaignModal
        open={showAddModal}
        workspaceId={workspaceId}
        onClose={() => setShowAddModal(false)}
        onCreated={(created, extended) => {
          setCampaigns((prev) => [created, ...prev]);
          if (extended) {
            setExtendedByCampaignId((prev) => ({ ...prev, [created._id]: extended }));
          }
        }}
      />

      <CampaignComparisonDrawer
        open={showCompareDrawer}
        items={compareItems}
        workspaceId={workspaceId}
        onClose={() => setShowCompareDrawer(false)}
        onRemoveItem={(id) => setCompareItems((prev) => prev.filter((i) => i._id !== id))}
        onClearAll={() => setCompareItems([])}
        onOpenCalculator={(camp) => {
          setShowCompareDrawer(false);
          setCalculatorCampaign(camp);
          setShowCalculator(true);
        }}
      />

      <CampaignCalculatorModal
        open={showCalculator}
        campaign={calculatorCampaign}
        onClose={() => setShowCalculator(false)}
      />
    </div>
  );
}
