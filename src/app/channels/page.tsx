'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Plus,
  RefreshCw,
  Calendar,
  GitCompare,
  AlertCircle,
  CheckCircle2,
  Eye,
  ExternalLink,
  Layers,
  Shield,
  Sliders,
  BarChart3,
  Activity,
  Globe,
} from 'lucide-react';
import ChannelFilterToolbar, {
  DEFAULT_CHANNEL_FILTERS,
  type ChannelFilterState,
} from './ChannelFilterToolbar';
import ConnectAccountModal from './ConnectAccountModal';
import AccountDetailDrawer from './AccountDetailDrawer';
import AccountComparisonDrawer from './AccountComparisonDrawer';
import {
  PlatformsIntegrationsView,
  PermissionsHealthView,
  PublishingPreferencesView,
  AccountPerformanceView,
  ActivitySecurityView,
} from './ChannelWorkflowTabs';
import {
  type ChannelsTab,
  type StoredChannelAccount,
  type ManualProfileRecord,
  type UnifiedAccountView,
  type SessionPublishingPrefs,
  type ContentTargetItem,
  type SessionActivityEntry,
  type WorkspaceOption,
  VERIFIED_ROUTES,
  buildSafeHref,
  toUnifiedStoredAccount,
  toUnifiedManualProfile,
} from './channelConstants';

export default function SocialAccountsPage() {
  const [activeTab, setActiveTab] = useState<ChannelsTab>('accounts');
  const [filters, setFilters] = useState<ChannelFilterState>(DEFAULT_CHANNEL_FILTERS);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // API State
  const [storedAccounts, setStoredAccounts] = useState<StoredChannelAccount[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Session-Only State
  const [manualProfiles, setManualProfiles] = useState<ManualProfileRecord[]>([]);
  const [workspaceAssignments, setWorkspaceAssignments] = useState<Record<string, string>>({});
  const [prefs, setPrefs] = useState<SessionPublishingPrefs>({
    timezone: 'UTC',
    language: 'English',
    preferredFormat: '9:16 Short-form',
    preferredDays: 'Mon, Wed, Fri',
    preferredTime: '18:00',
    captionTemplate: '',
    hashtagCollection: '#creator #workflow',
    defaultCta: 'Link in bio',
    affiliateDisclosure: '#ad #affiliate',
    sponsorshipDisclosure: '#sponsored',
  });
  const [targets, setTargets] = useState<ContentTargetItem[]>([]);
  const [activities, setActivities] = useState<SessionActivityEntry[]>([]);

  // Modals & Drawers
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [connectInitialMode, setConnectInitialMode] = useState<'stored' | 'manual'>('stored');
  const [selectedAccount, setSelectedAccount] = useState<UnifiedAccountView | null>(null);
  const [compareAccounts, setCompareAccounts] = useState<UnifiedAccountView[]>([]);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);

  const logActivity = useCallback(
    (action: string, target: string, outcome: SessionActivityEntry['outcome'], detail?: string) => {
      setActivities((prev) => [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          action,
          target,
          timestamp: new Date().toISOString(),
          outcome,
          detail,
        },
        ...prev,
      ]);
    },
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    setAuthRequired(false);
    try {
      const [chanRes, wsRes] = await Promise.all([
        fetch('/api/channels', { cache: 'no-store' }).catch(() => null),
        fetch('/api/workspaces', { cache: 'no-store' }).catch(() => null),
      ]);

      if (!chanRes) {
        setApiError('Network error reaching /api/channels. You can still manage session-only manual profiles.');
      } else if (chanRes.status === 401) {
        setAuthRequired(true);
        setStoredAccounts([]);
      } else if (!chanRes.ok) {
        const j = await chanRes.json().catch(() => ({}));
        setApiError(
          `Channel API returned HTTP ${chanRes.status}: ${j?.error || 'Failed to load stored account records.'} You can still manage session-only manual profiles.`,
        );
        setStoredAccounts([]);
      } else {
        const j = await chanRes.json().catch(() => ({}));
        setStoredAccounts(Array.isArray(j.data) ? j.data : []);
      }

      if (wsRes && wsRes.ok) {
        const wj = await wsRes.json().catch(() => ({}));
        setWorkspaces(Array.isArray(wj.data) ? wj.data : Array.isArray(wj) ? wj : []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadData();
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const unifiedAccounts = useMemo<UnifiedAccountView[]>(() => {
    const stored = storedAccounts.map((ch) =>
      toUnifiedStoredAccount(ch, workspaceAssignments[ch._id]),
    );
    const manual = manualProfiles.map((m) =>
      toUnifiedManualProfile({
        ...m,
        workspaceId: workspaceAssignments[m.id] ?? m.workspaceId,
      }),
    );
    return [...stored, ...manual];
  }, [storedAccounts, manualProfiles, workspaceAssignments]);

  const filteredAccounts = useMemo(() => {
    const list = unifiedAccounts.filter((acc) => {
      if (filters.recordKind !== 'all' && acc.kind !== filters.recordKind) return false;
      if (filters.platform !== 'All') {
        const pLower = filters.platform.toLowerCase();
        if (
          acc.platformLabel.toLowerCase() !== pLower &&
          !pLower.startsWith(acc.platformLabel.toLowerCase())
        ) {
          return false;
        }
      }
      if (filters.category !== 'All' && acc.category !== filters.category) return false;
      if (filters.status !== 'all') {
        if (filters.status === 'manual' && acc.kind !== 'manual') return false;
        if (filters.status !== 'manual' && acc.storedRecord?.status !== filters.status) return false;
      }
      if (filters.workspaceId !== 'all' && acc.workspaceId !== filters.workspaceId) return false;
      if (
        filters.attentionOnly &&
        acc.storedRecord?.status !== 'expired' &&
        acc.storedRecord?.status !== 'revoked'
      ) {
        return false;
      }
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase();
        const hay = [
          acc.accountName,
          acc.handleOrId,
          acc.platformLabel,
          acc.category,
          acc.profileUrl,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (filters.sortBy === 'name') return a.accountName.localeCompare(b.accountName);
      if (filters.sortBy === 'platform') return a.platformLabel.localeCompare(b.platformLabel);
      if (filters.sortBy === 'followers') return (b.followersNum ?? -1) - (a.followersNum ?? -1);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [unifiedAccounts, filters]);

  const groupedAccounts = useMemo(() => {
    if (filters.groupBy === 'none') {
      return [{ groupTitle: '', items: filteredAccounts }];
    }
    const map = new Map<string, UnifiedAccountView[]>();
    filteredAccounts.forEach((acc) => {
      let key = 'Other';
      if (filters.groupBy === 'platform') key = acc.platformLabel;
      else if (filters.groupBy === 'status') key = acc.statusLabel;
      else if (filters.groupBy === 'workspace') {
        const ws = workspaces.find((w) => w._id === acc.workspaceId);
        key = ws ? ws.name : 'Unassigned Workspace';
      }
      const list = map.get(key) || [];
      list.push(acc);
      map.set(key, list);
    });
    return Array.from(map.entries()).map(([groupTitle, items]) => ({ groupTitle, items }));
  }, [filteredAccounts, filters.groupBy, workspaces]);

  const handleSyncYouTube = async (accountId: string) => {
    setSyncingId(accountId);
    setActionBanner(null);
    try {
      const res = await fetch('/api/channels/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelId: accountId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json?.error || `YouTube sync failed (${res.status}).`;
        setActionBanner({ type: 'error', text: msg });
        logActivity('YouTube Public Stats Sync', accountId, 'Failed', msg);
        return;
      }
      setStoredAccounts((prev) => prev.map((c) => (c._id === accountId ? json.data : c)));
      setActionBanner({ type: 'success', text: 'Public YouTube statistics synchronized.' });
      logActivity('YouTube Public Stats Sync', json.data?.accountName || accountId, 'Success');
    } catch {
      setActionBanner({ type: 'error', text: 'Network error during YouTube stats sync.' });
    } finally {
      setSyncingId(null);
    }
  };

  const handleToggleAutoPublish = async (accountId: string, nextVal: boolean) => {
    setActionBanner(null);
    try {
      const res = await fetch(`/api/channels/${accountId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autoPublishEnabled: nextVal }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionBanner({ type: 'error', text: json?.error || `Update failed (${res.status}).` });
        return;
      }
      setStoredAccounts((prev) => prev.map((c) => (c._id === accountId ? json.data : c)));
      setActionBanner({
        type: 'success',
        text: 'Automatic Publishing Preference updated (automation workers remain inactive).',
      });
      logActivity('Preference Updated', json.data?.accountName || accountId, 'Success');
    } catch {
      setActionBanner({ type: 'error', text: 'Network error updating preference.' });
    }
  };

  const handleRemoveAccount = async (acc: UnifiedAccountView) => {
    setActionBanner(null);
    if (acc.kind === 'manual') {
      setManualProfiles((prev) => prev.filter((m) => m.id !== acc.id));
      setActionBanner({ type: 'success', text: `Removed manual profile "${acc.accountName}".` });
      logActivity('Manual Profile Removed', acc.accountName, 'Session-Only');
      return;
    }

    const res = await fetch(`/api/channels/${acc.id}`, { method: 'DELETE' });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setActionBanner({ type: 'error', text: json?.error || `Failed to remove record (${res.status}).` });
      logActivity('Remove Account Record', acc.accountName, 'Failed', json?.error);
      return;
    }
    setStoredAccounts((prev) => prev.filter((c) => c._id !== acc.id));
    setActionBanner({
      type: 'success',
      text: `Removed Clipflow account record "${acc.accountName}". External platform OAuth is unaffected.`,
    });
    logActivity('Removed Account Record', acc.accountName, 'Success');
  };

  const handleAddToCompare = (acc: UnifiedAccountView) => {
    const nextCount = compareAccounts.some((c) => c.id === acc.id)
      ? compareAccounts.length
      : Math.min(4, compareAccounts.length + 1);
    setCompareAccounts((prev) => {
      if (prev.some((c) => c.id === acc.id)) return prev;
      if (prev.length >= 4) return [...prev.slice(1), acc];
      return [...prev, acc];
    });
    if (nextCount >= 2) {
      setShowCompareDrawer(true);
    }
  };

  const attentionCount = storedAccounts.filter(
    (c) => c.status === 'expired' || c.status === 'revoked',
  ).length;
  const syncedYouTubeCount = storedAccounts.filter(
    (c) => c.platform === 'youtube' && Boolean(c.stats?.subscribers),
  ).length;
  const hasFollowerData = unifiedAccounts.some((a) => a.followersNum !== null);
  const existingIdentifiers = unifiedAccounts.map((a) => a.handleOrId.toLowerCase());

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      {/* Header */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center">
            <Users className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Social Accounts
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Manage your social channels, publishing permissions and creator presence across platforms.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setConnectInitialMode('stored');
              setShowConnectModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-semibold text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Connect Account
          </button>

          <button
            type="button"
            onClick={() => {
              setConnectInitialMode('manual');
              setShowConnectModal(true);
            }}
            className="rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            Add Manual Account
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('integrations')}
            className="rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            Manage Integrations
          </button>

          <button
            type="button"
            onClick={() => setShowCompareDrawer(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <GitCompare className="w-3.5 h-3.5 text-violet-400" />
            Compare ({compareAccounts.length})
          </button>

          <Link
            href={VERIFIED_ROUTES.calendar}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <Calendar className="w-3.5 h-3.5 text-violet-400" />
            Open Calendar &amp; Publish
          </Link>

          <button
            type="button"
            disabled={loading}
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:bg-white/10 disabled:opacity-50 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </header>

      {/* API Error / Auth / Action Banners */}
      {apiError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1 text-xs font-medium text-white"
          >
            Retry
          </button>
        </div>
      )}

      {authRequired && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          Authentication required to load persisted Clipflow account records. You can still add session-only manual profiles.
        </div>
      )}

      {actionBanner && (
        <div
          className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
            actionBanner.type === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          {actionBanner.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{actionBanner.text}</span>
        </div>
      )}

      {/* 6 Clickable KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => {
            setFilters(DEFAULT_CHANNEL_FILTERS);
            setActiveTab('accounts');
          }}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Total Accounts</div>
          <div className="text-xl font-bold text-white mt-1">
            {loading ? '—' : apiError && manualProfiles.length === 0 ? 'Unavailable' : unifiedAccounts.length}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Stored + Manual</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilters({ ...DEFAULT_CHANNEL_FILTERS, recordKind: 'stored' });
            setActiveTab('accounts');
          }}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Stored Records</div>
          <div className="text-xl font-bold text-white mt-1">
            {loading ? '—' : apiError ? 'Unavailable' : storedAccounts.length}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">
            {storedAccounts.some((a) => (a as { hasOAuthToken?: boolean }).hasOAuthToken && a.status === 'connected')
              ? 'OAuth Connected — Read Only'
              : 'OAuth not verified'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('integrations')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Publishing-Ready</div>
          <div className="text-xl font-bold text-amber-300 mt-1">0</div>
          <div className="text-[10px] text-zinc-500 mt-1">OAuth sync pending</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilters({ ...DEFAULT_CHANNEL_FILTERS, attentionOnly: true });
            setActiveTab('health');
          }}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Attention Required</div>
          <div className="text-xl font-bold text-rose-300 mt-1">
            {loading ? '—' : apiError ? 'Unavailable' : attentionCount}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Expired / Revoked</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('performance')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Public Stats Synced</div>
          <div className="text-xl font-bold text-white mt-1">{syncedYouTubeCount}</div>
          <div className="text-[10px] text-zinc-500 mt-1">YouTube public API</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilters({ ...DEFAULT_CHANNEL_FILTERS, recordKind: 'manual' });
            setActiveTab('accounts');
          }}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Manual Profiles</div>
          <div className="text-xl font-bold text-white mt-1">{manualProfiles.length}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Session-only</div>
        </button>
      </section>

      {/* 6 Internal Tabs */}
      <nav className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {(
          [
            { id: 'accounts', label: 'My Accounts', icon: Users },
            { id: 'integrations', label: 'Platforms & Integrations', icon: Globe },
            { id: 'health', label: 'Permissions & Health', icon: Shield },
            { id: 'preferences', label: 'Publishing Preferences', icon: Sliders },
            { id: 'performance', label: 'Account Performance', icon: BarChart3 },
            { id: 'security', label: 'Activity & Security', icon: Activity },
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

      {/* TAB 1: MY ACCOUNTS */}
      {activeTab === 'accounts' && (
        <div className="space-y-4">
          <ChannelFilterToolbar
            filters={filters}
            onChange={setFilters}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            workspaces={workspaces}
            hasFollowerData={hasFollowerData}
            totalMatching={filteredAccounts.length}
          />

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-44 rounded-xl bg-[#121215] border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : filteredAccounts.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-3">
              <Users className="w-8 h-8 text-zinc-500 mx-auto" />
              <p className="text-sm font-medium text-zinc-200">
                {apiError
                  ? 'Stored accounts unavailable due to API error'
                  : 'No social accounts or manual profiles match'}
              </p>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Register a stored channel record (YouTube, Instagram, TikTok) or add a session-only manual profile for planning.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setConnectInitialMode('stored');
                    setShowConnectModal(true);
                  }}
                  className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white"
                >
                  + Connect Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConnectInitialMode('manual');
                    setShowConnectModal(true);
                  }}
                  className="rounded-lg border border-white/15 bg-[#1a1b21] px-4 py-2 text-xs text-zinc-200"
                >
                  + Add Manual Profile
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedAccounts.map((grp) => (
                <div key={grp.groupTitle || 'all'} className="space-y-3">
                  {grp.groupTitle && (
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-violet-400" />
                      {grp.groupTitle} ({grp.items.length})
                    </h3>
                  )}

                  <div
                    className={
                      viewMode === 'grid'
                        ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                        : 'space-y-3'
                    }
                  >
                    {grp.items.map((acc) => {
                      const isCompared = compareAccounts.some((c) => c.id === acc.id);
                      const isYt = acc.kind === 'stored' && acc.storedPlatform === 'youtube';

                      return (
                        <div
                          key={acc.id}
                          className={`rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/40 transition p-4 flex ${
                            viewMode === 'list'
                              ? 'flex-col lg:flex-row lg:items-center justify-between gap-4'
                              : 'flex-col justify-between gap-3'
                          }`}
                        >
                          <div className="space-y-2 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
                                {acc.platformLabel}
                              </span>
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded border ${
                                  acc.kind === 'manual'
                                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                    : 'bg-white/5 text-zinc-300 border-white/10'
                                }`}
                              >
                                {acc.statusLabel}
                              </span>
                            </div>

                            <div>
                              <h4 className="text-sm font-semibold text-white">{acc.accountName}</h4>
                              <p className="text-xs text-zinc-400">
                                {acc.handleOrId} · {acc.category}
                              </p>
                            </div>

                            <div className="grid grid-cols-3 gap-2 text-[11px]">
                              <div className="rounded bg-[#0c0e13] px-2 py-1.5">
                                <span className="text-zinc-500 block text-[10px]">Followers</span>
                                <span className="text-zinc-200 font-medium">
                                  {acc.followersDisplay}
                                </span>
                              </div>
                              <div className="rounded bg-[#0c0e13] px-2 py-1.5">
                                <span className="text-zinc-500 block text-[10px]">Views</span>
                                <span className="text-zinc-200 font-medium">
                                  {acc.totalViewsDisplay}
                                </span>
                              </div>
                              <div className="rounded bg-[#0c0e13] px-2 py-1.5">
                                <span className="text-zinc-500 block text-[10px]">Auth</span>
                                {(acc as { hasOAuthToken?: boolean; status?: string }).hasOAuthToken &&
                                (acc as { status?: string }).status === 'connected' ? (
                                  <span className="text-emerald-400 font-medium">OAuth (Read Only)</span>
                                ) : (
                                  <span className="text-amber-300 font-medium">Pending</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                            <button
                              type="button"
                              onClick={() => setSelectedAccount(acc)}
                              className="inline-flex items-center gap-1 rounded-md bg-violet-600 hover:bg-violet-500 px-2.5 py-1 text-[11px] font-medium text-white"
                            >
                              <Eye className="w-3 h-3" />
                              Details
                            </button>

                            {isYt && (
                              <button
                                type="button"
                                disabled={syncingId === acc.id}
                                onClick={() => handleSyncYouTube(acc.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200"
                              >
                                <RefreshCw
                                  className={`w-3 h-3 ${syncingId === acc.id ? 'animate-spin' : ''}`}
                                />
                                Sync Stats
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleAddToCompare(acc)}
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
                              href={buildSafeHref(VERIFIED_ROUTES.calendar, {
                                socialAccountId: acc.id,
                                workspaceId: acc.workspaceId,
                                platform: acc.platformLabel,
                              })}
                              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200"
                            >
                              <Calendar className="w-3 h-3 text-violet-400" />
                              Calendar
                            </Link>

                            {acc.profileUrl && (
                              <a
                                href={acc.profileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2 py-1 text-[11px] text-zinc-300"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'integrations' && (
        <PlatformsIntegrationsView
          accounts={unifiedAccounts}
          onOpenConnect={() => {
            setConnectInitialMode('stored');
            setShowConnectModal(true);
          }}
        />
      )}

      {activeTab === 'health' && (
        <PermissionsHealthView
          accounts={unifiedAccounts}
          syncingId={syncingId}
          onSyncYouTube={handleSyncYouTube}
          onInspectAccount={(acc) => setSelectedAccount(acc)}
        />
      )}

      {activeTab === 'preferences' && (
        <PublishingPreferencesView
          accounts={unifiedAccounts}
          prefs={prefs}
          onChangePrefs={setPrefs}
          targets={targets}
          onAddTarget={(t) => setTargets((prev) => [t, ...prev])}
          onDeleteTarget={(id) => setTargets((prev) => prev.filter((t) => t.id !== id))}
          onToggleAutoPublish={handleToggleAutoPublish}
        />
      )}

      {activeTab === 'performance' && <AccountPerformanceView accounts={unifiedAccounts} />}

      {activeTab === 'security' && <ActivitySecurityView activities={activities} />}

      {/* Modals & Drawers */}
      <ConnectAccountModal
        key={`${showConnectModal}-${connectInitialMode}`}
        open={showConnectModal}
        initialMode={connectInitialMode}
        workspaces={workspaces}
        existingIdentifiers={existingIdentifiers}
        onClose={() => setShowConnectModal(false)}
        onStoredCreated={(account, wsId) => {
          setStoredAccounts((prev) => [account, ...prev]);
          if (wsId) {
            setWorkspaceAssignments((prev) => ({ ...prev, [account._id]: wsId }));
          }
          logActivity('Stored Account Record Added', account.accountName, 'Success');
        }}
        onManualCreated={(profile) => {
          setManualProfiles((prev) => [profile, ...prev]);
          logActivity('Manual Profile Added', profile.accountName, 'Session-Only');
        }}
      />

      <AccountDetailDrawer
        account={selectedAccount}
        workspaces={workspaces}
        syncingId={syncingId}
        onClose={() => setSelectedAccount(null)}
        onAssignWorkspace={(id, wsId) => {
          setWorkspaceAssignments((prev) => ({ ...prev, [id]: wsId }));
          setSelectedAccount((prev) => (prev && prev.id === id ? { ...prev, workspaceId: wsId } : prev));
        }}
        onToggleAutoPublish={handleToggleAutoPublish}
        onSyncYouTube={handleSyncYouTube}
        onRemoveAccount={handleRemoveAccount}
        onAddToCompare={handleAddToCompare}
      />

      <AccountComparisonDrawer
        open={showCompareDrawer}
        accounts={compareAccounts}
        onClose={() => setShowCompareDrawer(false)}
        onRemove={(id) => setCompareAccounts((prev) => prev.filter((a) => a.id !== id))}
        onClearAll={() => setCompareAccounts([])}
      />
    </div>
  );
}
