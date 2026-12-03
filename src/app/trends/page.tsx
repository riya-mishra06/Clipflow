'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  Search,
  Plus,
  Bookmark,
  GitCompare,
  RefreshCw,
  Sparkles,
  ExternalLink,
  Eye,
  FolderPlus,
  Layers,
  AlertCircle,
  Info,
  Wand2,
  Compass,
  Video,
  Music,
  Users,
  ShoppingBag,
} from 'lucide-react';
import TrendFilterToolbar, {
  DEFAULT_TREND_FILTERS,
  type TrendFilterState,
} from './TrendFilterToolbar';
import { DistributionChart } from './TrendPerformanceCharts';
import TrendDetailDrawer from './TrendDetailDrawer';
import TrendComparisonDrawer from './TrendComparisonDrawer';
import AddTrendModal from './AddTrendModal';
import TrendSubTabs from './TrendSubTabs';
import {
  type TrendTab,
  type TrendResearchItem,
  type CampaignRecord,
  type UgcRecord,
  type WorkspaceOption,
  CONTENT_FORMATS,
  HOOK_CATEGORIES,
  EDITING_STYLES,
  VERIFIED_ROUTES,
  buildContextHref,
  formatCompactNumber,
  formatDuration,
} from './trendConstants';

interface RawReferenceRecord {
  _id: string;
  title?: string;
  category?: string;
  description?: string;
  sourcePlatform?: string;
  sourceUrl?: string;
  creatorName?: string;
  creatorUrl?: string;
  thumbnailUrl?: string;
  durationSec?: number;
  personalNotes?: string;
  tags?: string[];
  workspaceId?: string;
  createdAt?: string;
  updatedAt?: string;
  verifiedMetrics?: {
    views?: number | null;
    likes?: number | null;
    comments?: number | null;
    publishedAt?: string | null;
    dataSource?: 'youtube_api' | 'manual' | 'unavailable';
  };
}

function mapPlatformLabel(raw?: string): string {
  const v = (raw || '').toLowerCase();
  if (v === 'youtube') return 'YouTube Long-form';
  if (v === 'instagram') return 'Instagram Reels';
  if (v === 'tiktok') return 'TikTok';
  return raw && raw.trim() ? raw : 'Other Sources';
}

function mapReferenceToResearchItem(ref: RawReferenceRecord): TrendResearchItem {
  const isYtVerified = ref.verifiedMetrics?.dataSource === 'youtube_api';
  const isManualMetrics = ref.verifiedMetrics?.dataSource === 'manual';
  return {
    id: `ref-${ref._id}`,
    referenceId: ref._id,
    title: ref.title || 'Untitled Reference',
    itemType: 'video',
    originClass: 'saved_reference',
    verificationStatus: isYtVerified ? 'Verified API Data' : 'Saved Reference',
    platform: mapPlatformLabel(ref.sourcePlatform),
    niche: ref.category || 'Custom niche',
    sourceUrl: ref.sourceUrl,
    thumbnailUrl: ref.thumbnailUrl,
    creatorName: ref.creatorName,
    creatorUrl: ref.creatorUrl,
    description: ref.description,
    observations: ref.personalNotes,
    tags: Array.isArray(ref.tags) ? ref.tags : [],
    hashtags: Array.isArray(ref.tags) ? ref.tags.filter((t) => t.startsWith('#')) : [],
    durationSec: typeof ref.durationSec === 'number' ? ref.durationSec : null,
    publishedAt: ref.verifiedMetrics?.publishedAt || ref.createdAt || null,
    lastUpdatedAt: ref.updatedAt || ref.createdAt || null,
    workspaceId: ref.workspaceId,
    views: ref.verifiedMetrics?.views ?? null,
    likes: ref.verifiedMetrics?.likes ?? null,
    comments: ref.verifiedMetrics?.comments ?? null,
    metricsAreUserProvided: isManualMetrics,
  };
}

export default function TrendDiscoveryPage() {
  const [activeTab, setActiveTab] = useState<TrendTab>('discover');
  const [filters, setFilters] = useState<TrendFilterState>(DEFAULT_TREND_FILTERS);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Workspace context
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [workspaceId, setWorkspaceId] = useState<string>('');
  const [scopeToWorkspace, setScopeToWorkspace] = useState<boolean>(true);

  // Loaded real backend records (strictly classified)
  const [referenceItems, setReferenceItems] = useState<TrendResearchItem[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [ugcProjects, setUgcProjects] = useState<UgcRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);

  // Session-only research items, saved list, creator watchlist, comparison
  const [manualItems, setManualItems] = useState<TrendResearchItem[]>([]);
  const [savedSessionItems, setSavedSessionItems] = useState<TrendResearchItem[]>([]);
  const [watchlistCreators, setWatchlistCreators] = useState<string[]>([]);
  const [compareItems, setCompareItems] = useState<TrendResearchItem[]>([]);

  // Modals / Drawers
  const [selectedDetailItem, setSelectedDetailItem] = useState<TrendResearchItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);

  const selectedWorkspaceName = workspaces.find((w) => w._id === workspaceId)?.name;

  const loadExistingData = useCallback(async (wsId: string) => {
    setIsLoading(true);
    setLoadError(null);
    const qs = wsId ? `?workspaceId=${encodeURIComponent(wsId)}` : '';

    try {
      const [refRes, campRes, ugcRes] = await Promise.all([
        fetch(`/api/references${qs}`).catch(() => null),
        fetch('/api/campaigns').catch(() => null),
        fetch(`/api/ugc${qs}`).catch(() => null),
      ]);

      if (refRes && refRes.ok) {
        const refJson = await refRes.json().catch(() => ({}));
        const list: RawReferenceRecord[] = Array.isArray(refJson.data) ? refJson.data : [];
        setReferenceItems(list.map(mapReferenceToResearchItem));
      } else if (refRes && refRes.status !== 401) {
        setLoadError(`Reference Library returned status ${refRes.status}.`);
      } else {
        setReferenceItems([]);
      }

      if (campRes && campRes.ok) {
        const campJson = await campRes.json().catch(() => ({}));
        setCampaigns(Array.isArray(campJson.data) ? campJson.data : []);
      }

      if (ugcRes && ugcRes.ok) {
        const ugcJson = await ugcRes.json().catch(() => ({}));
        setUgcProjects(Array.isArray(ugcJson.data) ? ugcJson.data : []);
      }

      setLastRefreshedAt(new Date().toISOString());
    } catch {
      setLoadError('Network error while refreshing existing workspace records.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      let initialWs = '';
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
          initialWs = list[0]?._id || '';
          setWorkspaceId(initialWs);
        }
      } catch {
        // Optional workspace load
      }
      if (!cancelled) {
        await loadExistingData(initialWs);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadExistingData]);

  const handleWorkspaceChange = (nextId: string) => {
    setWorkspaceId(nextId);
    Promise.resolve().then(() => loadExistingData(scopeToWorkspace ? nextId : ''));
  };

  // Combine manual session items + saved references for research filtering
  const allResearchItems = useMemo(
    () => [...manualItems, ...referenceItems],
    [manualItems, referenceItems],
  );

  const hasMetricData = useMemo(
    () => allResearchItems.some((i) => typeof i.views === 'number'),
    [allResearchItems],
  );
  const hasGrowthData = useMemo(
    () => allResearchItems.some((i) => typeof i.growthRate === 'number'),
    [allResearchItems],
  );

  const filteredItems = useMemo(() => {
    const list = allResearchItems.filter((item) => {
      if (scopeToWorkspace && workspaceId && item.workspaceId && item.workspaceId !== workspaceId) {
        return false;
      }
      if (filters.platform !== 'All Platforms' && item.platform !== filters.platform) return false;
      if (filters.niche !== 'All Niches' && item.niche !== filters.niche) return false;
      if (filters.format !== 'All Formats' && item.format !== filters.format) return false;
      if (filters.verification !== 'all' && item.verificationStatus !== filters.verification) {
        return false;
      }
      if (filters.durationRange !== 'all') {
        const d = item.durationSec ?? 0;
        if (filters.durationRange === 'short' && (d <= 0 || d > 60)) return false;
        if (filters.durationRange === 'medium' && (d <= 60 || d > 300)) return false;
        if (filters.durationRange === 'long' && d <= 300) return false;
      }
      if (filters.minViews.trim()) {
        const min = Number(filters.minViews);
        if (Number.isFinite(min) && (item.views ?? -1) < min) return false;
      }
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase();
        const haystack = [
          item.title,
          item.creatorName,
          item.niche,
          item.platform,
          item.audioName,
          item.editingStyle,
          item.sourceUrl,
          ...(item.tags || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (filters.sortBy === 'views') return (b.views ?? -1) - (a.views ?? -1);
      const tA = new Date(a.lastUpdatedAt || a.publishedAt || 0).getTime();
      const tB = new Date(b.lastUpdatedAt || b.publishedAt || 0).getTime();
      return tB - tA;
    });
  }, [allResearchItems, filters, scopeToWorkspace, workspaceId]);

  const platformDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    filteredItems.forEach((i) => counts.set(i.platform, (counts.get(i.platform) || 0) + 1));
    return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
  }, [filteredItems]);

  const nicheDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    filteredItems.forEach((i) => counts.set(i.niche, (counts.get(i.niche) || 0) + 1));
    return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
  }, [filteredItems]);

  const handleToggleSave = (item: TrendResearchItem) => {
    setSavedSessionItems((prev) => {
      const exists = prev.some((p) => p.id === item.id);
      return exists ? prev.filter((p) => p.id !== item.id) : [item, ...prev];
    });
  };

  const handleSaveToReferenceLibrary = async (item: TrendResearchItem) => {
    const platformMap: Record<string, string> = {
      'YouTube Shorts': 'youtube',
      'YouTube Long-form': 'youtube',
      'Instagram Reels': 'instagram',
      TikTok: 'tiktok',
    };
    const res = await fetch('/api/references', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: item.title,
        referenceType: item.sourceUrl ? 'external_url' : 'text',
        category: item.niche || 'Trend Research',
        purposes: ['Trend Research', 'Creative Inspiration'],
        description: item.description || item.observations || `Saved from Trend Discovery (${item.platform})`,
        sourcePlatform: platformMap[item.platform] || 'manual',
        sourceUrl: item.sourceUrl || undefined,
        creatorName: item.creatorName || undefined,
        thumbnailUrl: item.thumbnailUrl || undefined,
        personalNotes: item.observations || '',
        tags: item.tags || [],
        workspaceId: workspaceId || undefined,
        textContent: !item.sourceUrl ? `${item.title}\n${item.observations || ''}` : undefined,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.error || `Reference Library returned ${res.status}`);
    }
    await loadExistingData(scopeToWorkspace ? workspaceId : '');
  };

  const handleAddToCompare = (item: TrendResearchItem) => {
    const nextCount = compareItems.some((p) => p.id === item.id)
      ? compareItems.length
      : Math.min(4, compareItems.length + 1);
    setCompareItems((prev) => {
      if (prev.some((p) => p.id === item.id)) return prev;
      if (prev.length >= 4) return [...prev.slice(1), item];
      return [...prev, item];
    });
    if (nextCount >= 2) {
      setShowCompareDrawer(true);
    }
  };

  const handleToggleWatchlistCreator = (creatorName: string) => {
    setWatchlistCreators((prev) =>
      prev.includes(creatorName) ? prev.filter((c) => c !== creatorName) : [creatorName, ...prev],
    );
  };

  const risingCount = allResearchItems.filter((i) => typeof i.growthRate === 'number' && i.growthRate > 0).length;
  const productCount = allResearchItems.filter((i) => i.itemType === 'product').length + ugcProjects.length;

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      {/* Header */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                Trend Discovery
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400">
                Discover what&apos;s trending, understand what works and turn insights into original content.
              </p>
            </div>
          </div>
          {lastRefreshedAt && (
            <p className="text-[11px] text-zinc-500 pl-11">
              Saved studio records refreshed: {new Date(lastRefreshedAt).toLocaleTimeString()} (Live trend feeds integration pending)
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workspaces.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#121215] px-3 py-1.5">
              <Layers className="w-3.5 h-3.5 text-violet-400" />
              <select
                aria-label="Workspace filter"
                value={workspaceId}
                onChange={(e) => handleWorkspaceChange(e.target.value)}
                className="bg-transparent text-xs text-zinc-200 focus:outline-none"
              >
                {workspaces.map((ws) => (
                  <option key={ws._id} value={ws._id} className="bg-[#121215]">
                    {ws.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setScopeToWorkspace((v) => !v)}
                className={`text-[10px] px-1.5 py-0.5 rounded ${
                  scopeToWorkspace ? 'bg-violet-600 text-white' : 'bg-white/10 text-zinc-300'
                }`}
                title="Toggle between workspace-filtered and general discovery"
              >
                {scopeToWorkspace ? 'Workspace' : 'All'}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('videos')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200 transition"
          >
            <Search className="w-3.5 h-3.5 text-violet-400" />
            Search Trends
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-semibold text-white transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Trend Manually
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200 transition"
          >
            <Bookmark className="w-3.5 h-3.5 text-violet-400" />
            Saved ({savedSessionItems.length})
          </button>

          <button
            type="button"
            onClick={() => setShowCompareDrawer(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200 transition"
          >
            <GitCompare className="w-3.5 h-3.5 text-violet-400" />
            Compare ({compareItems.length})
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => loadExistingData(scopeToWorkspace ? workspaceId : '')}
            title="Refreshes existing saved Reference Library, Campaign, and UGC records"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:bg-white/10 disabled:opacity-50 px-3 py-2 text-xs font-medium text-zinc-200 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>
      </header>

      {/* Error Banner if backend fetch failed */}
      {loadError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-center gap-2 text-xs text-rose-200">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* 6 Clickable Overview KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('videos')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Research &amp; Manual Items</div>
          <div className="text-xl font-bold text-white mt-1">
            {isLoading ? '—' : allResearchItems.length}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Saved refs &amp; manual entries</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('videos')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Rising Trends</div>
          <div className="text-xl font-bold text-white mt-1">{risingCount}</div>
          <div className="text-[10px] text-amber-300/80 mt-1">Historical growth pending</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('saved')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Saved Trends</div>
          <div className="text-xl font-bold text-white mt-1">{savedSessionItems.length}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Session research library</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('discover')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Content Opportunities</div>
          <div className="text-xl font-bold text-white mt-1">{campaigns.length}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Open brand campaigns</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Product &amp; UGC</div>
          <div className="text-xl font-bold text-white mt-1">{productCount}</div>
          <div className="text-[10px] text-zinc-500 mt-1">UGC &amp; manual products</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('creators')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Tracked Creators</div>
          <div className="text-xl font-bold text-white mt-1">{watchlistCreators.length}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Manual watchlist</div>
        </button>
      </section>

      {/* 6 Internal Navigation Tabs */}
      <nav className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {(
          [
            { id: 'discover', label: 'Discover', icon: Compass },
            { id: 'videos', label: 'Trending Videos', icon: Video },
            { id: 'audio_hashtags', label: 'Audio & Hashtags', icon: Music },
            { id: 'creators', label: 'Creators & Competitors', icon: Users },
            { id: 'products', label: 'Product Trends', icon: ShoppingBag },
            { id: 'saved', label: 'Saved & Tracked', icon: Bookmark },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition ${
                isActive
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
        <div className="space-y-6">
          {/* Data Source Transparency Notice */}
          <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex items-start gap-2.5 text-xs text-violet-200">
            <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
            <span>
              <strong>Source Transparency:</strong> Automated live platform trend feeds are not yet connected. This workspace displays your{' '}
              <strong>Saved References</strong>, <strong>Manual Research Items</strong>, <strong>Open Brand Campaigns</strong>, and{' '}
              <strong>UGC Projects</strong> with explicit source labels.
            </span>
          </div>

          {/* Trending Now / Manual Research + Rising Opportunities */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">
                  Manual &amp; Saved Research ({filteredItems.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('videos')}
                  className="text-xs text-violet-300 hover:text-violet-200"
                >
                  View All →
                </button>
              </div>

              {isLoading ? (
                <div className="space-y-2">
                  <div className="h-14 rounded-lg bg-white/5 animate-pulse" />
                  <div className="h-14 rounded-lg bg-white/5 animate-pulse" />
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-6 text-center space-y-2">
                  <p className="text-xs font-medium text-zinc-200">
                    No trend research items yet{selectedWorkspaceName ? ` in ${selectedWorkspaceName}` : ''}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Paste a YouTube or social URL via Add Trend Manually, or save inspirations in the Reference Library.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    + Add Trend Manually
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredItems.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedDetailItem(item)}
                      className="rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 p-3 cursor-pointer flex items-center justify-between gap-3 transition"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                            {item.verificationStatus}
                          </span>
                          <span className="text-[11px] text-zinc-400">{item.platform}</span>
                        </div>
                        <h3 className="text-xs font-semibold text-white truncate mt-1">
                          {item.title}
                        </h3>
                      </div>
                      <span className="text-[11px] text-zinc-400 shrink-0">
                        {formatCompactNumber(item.views)} views
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Rising Opportunities & Recommended AI Opportunities */}
            <section className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">
                  Rising &amp; Personalized Opportunities
                </h2>
                <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  Integration Pending
                </span>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-5 space-y-2">
                <p className="text-xs font-medium text-zinc-200">
                  Automated growth velocity &amp; AI recommendations require future backend integration.
                </p>
                <p className="text-[11px] text-zinc-500 leading-relaxed">
                  You can still analyze any saved reference or URL in the AI Creator Assistant or browse open studio campaigns.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href={buildContextHref(VERIFIED_ROUTES.aiAssistant, { workspaceId })}
                    className="inline-flex items-center gap-1 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Open AI Assistant
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveTab('products')}
                    className="rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
                  >
                    Browse Open Campaigns ({campaigns.length})
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Distribution Charts (Live loaded items only) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DistributionChart
              title="Platform Distribution"
              entries={platformDistribution}
              emptyLabel="Add trends or save references to see platform distribution."
            />
            <DistributionChart
              title="Niche Distribution"
              entries={nicheDistribution}
              emptyLabel="Add trends or save references to see niche distribution."
            />
          </div>

          {/* Discovery Categories: Content Formats, Hooks, Editing Styles */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <section className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Content Formats</h3>
                <p className="text-[11px] text-zinc-500">Research categories (filter or ideate)</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CONTENT_FORMATS.filter((f) => f !== 'All Formats').map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      setFilters((prev) => ({ ...prev, format: fmt }));
                      setActiveTab('videos');
                    }}
                    className="rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2.5 py-1.5 text-[11px] text-zinc-200 transition"
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Hook Research Frameworks</h3>
                <p className="text-[11px] text-zinc-500">Open in AI Assistant to generate hooks</p>
              </div>
              <div className="space-y-2">
                {HOOK_CATEGORIES.map((hk) => (
                  <Link
                    key={hk.id}
                    href={buildContextHref(VERIFIED_ROUTES.aiAssistant, {
                      workspaceId,
                      trendTitle: hk.id,
                      task: 'hook_generation',
                    })}
                    className="block rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 p-2.5 transition"
                  >
                    <div className="text-xs font-medium text-violet-300">{hk.id}</div>
                    <p className="text-[11px] text-zinc-400 mt-0.5">{hk.description}</p>
                  </Link>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Editing Style Categories</h3>
                <p className="text-[11px] text-zinc-500">Jump to Motion &amp; Toolkit to build</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {EDITING_STYLES.map((style) => (
                  <Link
                    key={style}
                    href={buildContextHref(VERIFIED_ROUTES.toolkit, {
                      workspaceId,
                      style,
                    })}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2.5 py-1.5 text-[11px] text-zinc-200 transition"
                  >
                    <Wand2 className="w-3 h-3 text-violet-400" />
                    {style}
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: TRENDING VIDEOS & RESEARCH ITEMS */}
      {activeTab === 'videos' && (
        <div className="space-y-4">
          <TrendFilterToolbar
            filters={filters}
            onChange={setFilters}
            hasMetricData={hasMetricData}
            hasGrowthData={hasGrowthData}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            workspaceName={selectedWorkspaceName}
            totalMatching={filteredItems.length}
          />

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-56 rounded-xl bg-[#121215] border border-white/10 animate-pulse" />
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
              <Video className="w-8 h-8 text-zinc-500 mx-auto" />
              <p className="text-sm font-medium text-zinc-200">No matching videos or research items</p>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Add a trend manually (including YouTube URL inspection) or adjust your active filters.
              </p>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="mt-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-medium text-white"
              >
                + Add Trend Manually
              </button>
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                  : 'space-y-3'
              }
            >
              {filteredItems.map((item) => {
                const isSaved = savedSessionItems.some((s) => s.id === item.id);
                const isCompared = compareItems.some((c) => c.id === item.id);

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/40 transition overflow-hidden flex ${
                      viewMode === 'list' ? 'flex-col sm:flex-row' : 'flex-col justify-between'
                    }`}
                  >
                    {item.thumbnailUrl && (
                      <div
                        className={
                          viewMode === 'list'
                            ? 'sm:w-52 h-36 sm:h-auto shrink-0 bg-[#0c0e13]'
                            : 'h-40 w-full bg-[#0c0e13]'
                        }
                      >
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
                            {item.verificationStatus}
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            {item.platform} · {formatDuration(item.durationSec)}
                          </span>
                        </div>

                        <h3 className="text-sm font-semibold text-white line-clamp-2">
                          {item.title}
                        </h3>

                        <p className="text-xs text-zinc-400">
                          {item.creatorName ? `${item.creatorName} · ` : ''}
                          {item.niche}
                        </p>

                        <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                          <div className="rounded bg-[#0c0e13] px-2 py-1">
                            <span className="text-zinc-500 block text-[10px]">Views</span>
                            <span className="text-zinc-200 font-medium">
                              {formatCompactNumber(item.views)}
                            </span>
                          </div>
                          <div className="rounded bg-[#0c0e13] px-2 py-1">
                            <span className="text-zinc-500 block text-[10px]">Likes</span>
                            <span className="text-zinc-200 font-medium">
                              {formatCompactNumber(item.likes)}
                            </span>
                          </div>
                          <div className="rounded bg-[#0c0e13] px-2 py-1">
                            <span className="text-zinc-500 block text-[10px]">Comments</span>
                            <span className="text-zinc-200 font-medium">
                              {formatCompactNumber(item.comments)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => setSelectedDetailItem(item)}
                          className="inline-flex items-center gap-1 rounded-md bg-violet-600 hover:bg-violet-500 px-2.5 py-1 text-[11px] font-medium text-white"
                        >
                          <Eye className="w-3 h-3" />
                          Details
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleSave(item)}
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] ${
                            isSaved
                              ? 'border-violet-500 bg-violet-500/20 text-violet-200'
                              : 'border-white/10 bg-[#0c0e13] text-zinc-300'
                          }`}
                        >
                          <Bookmark className="w-3 h-3" />
                          {isSaved ? 'Saved' : 'Save'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAddToCompare(item)}
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] ${
                            isCompared
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                              : 'border-white/10 bg-[#0c0e13] text-zinc-300'
                          }`}
                        >
                          <GitCompare className="w-3 h-3" />
                          Compare
                        </button>

                        <Link
                          href={buildContextHref(VERIFIED_ROUTES.newProject, {
                            workspaceId,
                            title: item.title,
                            sourceUrl: item.sourceUrl,
                            referenceId: item.referenceId,
                          })}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2.5 py-1 text-[11px] text-zinc-200"
                        >
                          <FolderPlus className="w-3 h-3 text-violet-400" />
                          Project
                        </Link>

                        {item.sourceUrl && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2 py-1 text-[11px] text-zinc-300"
                            title="Watch original"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TABS 3-6 */}
      {(activeTab === 'audio_hashtags' ||
        activeTab === 'creators' ||
        activeTab === 'products' ||
        activeTab === 'saved') && (
        <TrendSubTabs
          activeSubTab={activeTab}
          items={filteredItems}
          savedItems={savedSessionItems}
          watchlistCreators={watchlistCreators}
          campaigns={campaigns}
          ugcProjects={ugcProjects}
          workspaceId={workspaceId}
          onSelectDetail={setSelectedDetailItem}
          onToggleWatchlistCreator={handleToggleWatchlistCreator}
          onRemoveSavedItem={(id) =>
            setSavedSessionItems((prev) => prev.filter((item) => item.id !== id))
          }
          onOpenAddModal={() => setShowAddModal(true)}
          onOpenCompare={(itemsToCompare) => {
            setCompareItems(itemsToCompare);
            setShowCompareDrawer(true);
          }}
        />
      )}

      {/* Drawers & Modals */}
      <TrendDetailDrawer
        item={selectedDetailItem}
        workspaceId={workspaceId}
        isSaved={
          selectedDetailItem
            ? savedSessionItems.some((s) => s.id === selectedDetailItem.id)
            : false
        }
        onClose={() => setSelectedDetailItem(null)}
        onToggleSave={handleToggleSave}
        onSaveToReferenceLibrary={handleSaveToReferenceLibrary}
        onAddToCompare={handleAddToCompare}
      />

      <TrendComparisonDrawer
        open={showCompareDrawer}
        items={compareItems}
        workspaceId={workspaceId}
        onClose={() => setShowCompareDrawer(false)}
        onRemoveItem={(id) => setCompareItems((prev) => prev.filter((i) => i.id !== id))}
        onClearAll={() => setCompareItems([])}
      />

      <AddTrendModal
        open={showAddModal}
        workspaceId={workspaceId}
        onClose={() => setShowAddModal(false)}
        onAddSessionTrend={(newItem) => {
          setManualItems((prev) => [newItem, ...prev]);
          setSavedSessionItems((prev) => [newItem, ...prev]);
        }}
        onSaveToReferenceLibrary={handleSaveToReferenceLibrary}
      />
    </div>
  );
}
