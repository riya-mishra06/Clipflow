'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  FolderKanban,
  Compass,
  Film,
  Share2,
  Calendar,
  DollarSign,
  ArrowUpRight,
  Settings,
  Check,
  AlertCircle,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Bookmark,
  Wrench,
  GraduationCap,
  Cpu,
  Layers,
  Archive,
  Trash2,
  Clock,
} from 'lucide-react';

interface WorkspaceDetail {
  _id: string;
  name: string;
  type: string;
  description: string;
  icon: string;
  accentColor: string;
  targetPlatforms: string[];
  primaryGoals: string[];
  targetAudience?: string;
  contentNiche?: string;
  preferredLanguage?: string;
  preferredFormat?: string;
  defaultCurrency?: string;
  aiPreferences?: { tone?: string; autoGenerateHooks?: boolean };
  notificationPreferences?: { deadlines?: boolean; failedJobs?: boolean; payouts?: boolean };
  status: 'active' | 'archived';
  metrics: {
    activeProjectsCount: number;
    availableCampaignsCount: number;
    totalAssetsCount: number;
    connectedAccountsCount: number;
    scheduledCount: number;
    totalEarnings: number;
  };
  projects: { _id: string; title: string; status: string; aspectRatio?: string; updatedAt?: string }[];
  assets: { _id: string; name: string; category: string; createdAt?: string }[];
  openCampaigns: { _id: string; title: string; brand: string; baseRate: number }[];
  jobs: { _id: string; type: string; status: string; createdAt?: string }[];
}

export default function WorkspaceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const [workspace, setWorkspace] = useState<WorkspaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'settings'>('overview');
  const [isCurrent, setIsCurrent] = useState(() => {
    if (typeof window === 'undefined' || !id) return false;
    return localStorage.getItem('clipflow_active_workspace_id') === id;
  });

  // Settings form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [contentNiche, setContentNiche] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [preferredFormat, setPreferredFormat] = useState('9:16 Vertical');
  const [defaultCurrency, setDefaultCurrency] = useState('USD');
  const [aiTone, setAiTone] = useState('Engaging & Direct');
  const [autoHooks, setAutoHooks] = useState(true);
  const [notifDeadlines, setNotifDeadlines] = useState(true);
  const [notifFailedJobs, setNotifFailedJobs] = useState(true);
  const [notifPayouts, setNotifPayouts] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    if (!id) return { data: null, error: 'Missing workspace ID' };
    try {
      const res = await fetch(`/api/workspaces/${id}`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { data: null, error: json.error || 'Failed to load workspace' };
      }
      return { data: json.data as WorkspaceDetail, error: null };
    } catch {
      return { data: null, error: 'Unable to reach Workspaces API' };
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    fetchDetail().then((res) => {
      if (!active) return;
      setWorkspace(res.data);
      setError(res.error);
      if (res.data) {
        setName(res.data.name);
        setDescription(res.data.description || '');
        setContentNiche(res.data.contentNiche || '');
        setTargetAudience(res.data.targetAudience || '');
        setPreferredFormat(res.data.preferredFormat || '9:16 Vertical');
        setDefaultCurrency(res.data.defaultCurrency || 'USD');
        setAiTone(res.data.aiPreferences?.tone || 'Engaging & Direct');
        setAutoHooks(res.data.aiPreferences?.autoGenerateHooks ?? true);
        setNotifDeadlines(res.data.notificationPreferences?.deadlines ?? true);
        setNotifFailedJobs(res.data.notificationPreferences?.failedJobs ?? true);
        setNotifPayouts(res.data.notificationPreferences?.payouts ?? true);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchDetail, id]);

  const handleSetActive = () => {
    if (!workspace) return;
    localStorage.setItem('clipflow_active_workspace_id', workspace._id);
    setIsCurrent(true);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await fetch(`/api/workspaces/${workspace._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          contentNiche: contentNiche.trim(),
          targetAudience: targetAudience.trim(),
          preferredFormat,
          defaultCurrency,
          aiPreferences: { tone: aiTone, autoGenerateHooks: autoHooks },
          notificationPreferences: {
            deadlines: notifDeadlines,
            failedJobs: notifFailedJobs,
            payouts: notifPayouts,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save settings');
      setWorkspace((prev) => (prev ? { ...prev, ...json.data } : prev));
      setSaveMessage('Workspace settings saved.');
    } catch (err: unknown) {
      setSaveMessage(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!workspace) return;
    const nextStatus = workspace.status === 'active' ? 'archived' : 'active';
    const res = await fetch(`/api/workspaces/${workspace._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setWorkspace((prev) => (prev ? { ...prev, status: nextStatus } : prev));
    }
  };

  const handleDelete = async () => {
    if (!workspace) return;
    if (!window.confirm(`Delete workspace "${workspace.name}"? Associated projects and assets will be unlinked, not deleted.`)) {
      return;
    }
    const res = await fetch(`/api/workspaces/${workspace._id}?confirm=true`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/workspaces');
    }
  };

  if (loading) {
    return (
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-4">
        <div className="h-20 rounded-xl bg-surface-container-low animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {[1, 2, 3, 4, 5, 6].map((k) => (
            <div key={k} className="h-24 rounded-xl bg-surface-container-low animate-pulse" />
          ))}
        </div>
      </main>
    );
  }

  if (error || !workspace) {
    return (
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-10">
        <div className="rounded-xl bg-error-container/25 border border-error/30 p-6 max-w-lg mx-auto text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-error mx-auto" />
          <div className="text-sm font-semibold text-on-surface">
            {error || 'Workspace not found'}
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <Link
              href="/workspaces"
              className="h-9 px-4 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface border border-outline-variant/40 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Workspaces</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                fetchDetail().then((res) => {
                  setWorkspace(res.data);
                  setError(res.error);
                  setLoading(false);
                });
              }}
              className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  const featureShortcuts = [
    { label: 'Projects', purpose: 'Workspace videos & cuts', href: `/projects?workspaceId=${workspace._id}`, Icon: FolderKanban, available: true },
    { label: 'Asset Library', purpose: 'Media, images & audio', href: `/assets?workspaceId=${workspace._id}`, Icon: Film, available: true },
    { label: 'Campaigns', purpose: 'Brand bounties & briefs', href: '/campaigns', Icon: Compass, available: true },
    { label: 'Calendar & Publish', purpose: 'Deadlines & schedule', href: `/calendar?workspaceId=${workspace._id}`, Icon: Calendar, available: true },
    { label: 'Social Accounts', purpose: 'Connected channels', href: `/channels?workspaceId=${workspace._id}`, Icon: Share2, available: true },
    { label: 'Finance & Budgets', purpose: 'Earnings & payouts', href: `/earnings?workspaceId=${workspace._id}`, Icon: DollarSign, available: true },
    { label: 'AI Assistant', purpose: 'Hooks & script lab', href: `/ai-assistant?workspaceId=${workspace._id}`, Icon: Sparkles, available: true },
    { label: 'Trend Discovery', purpose: 'Niche viral trends', href: '/trends', Icon: TrendingUp, available: true },
    { label: 'Reference Library', purpose: 'Saved inspirations', href: '/references', Icon: Bookmark, available: true },
    { label: 'Motion & Toolkit', purpose: 'Presets & tools', href: '/toolkit', Icon: Wrench, available: true },
    { label: 'Learning Hub', purpose: 'Creator guides', href: '/learning', Icon: GraduationCap, available: true },
    { label: 'Background Jobs', purpose: 'Processing queue (page pending)', href: '#', Icon: Cpu, available: false },
  ];

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Workspace Header */}
      <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-white"
            style={{ backgroundColor: workspace.accentColor || '#8b5cf6' }}
          >
            <Layers className="w-6 h-6" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/workspaces"
                className="text-xs text-outline hover:text-on-surface flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Workspaces</span>
              </Link>
              <span className="text-outline">/</span>
              <span className="text-xs text-primary font-medium">{workspace.type}</span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] uppercase font-semibold ${
                  workspace.status === 'active'
                    ? 'bg-tertiary-container/25 text-tertiary'
                    : 'bg-surface-container-high text-outline'
                }`}
              >
                {workspace.status}
              </span>
            </div>
            <h1 className="text-xl font-semibold text-on-surface font-headline truncate">
              {workspace.name}
            </h1>
            <p className="text-xs text-on-surface-variant max-w-2xl">
              {workspace.description || 'Independent Clipflow creator workspace.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSetActive}
            className={`h-9 px-3 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
              isCurrent
                ? 'bg-primary-container/25 border-primary text-primary'
                : 'bg-surface-container-high border-outline-variant/40 text-on-surface hover:border-primary'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isCurrent ? 'Active Workspace' : 'Set as Active'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab(activeTab === 'overview' ? 'settings' : 'overview')}
            className="h-9 px-3 rounded-lg bg-surface-container-high hover:bg-surface-bright border border-outline-variant/40 text-xs font-medium text-on-surface flex items-center gap-1.5"
          >
            <Settings className="w-3.5 h-3.5 text-primary" />
            <span>{activeTab === 'overview' ? 'Workspace Settings' : 'Back to Overview'}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-outline-variant/30 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'overview'
              ? 'bg-primary-container text-on-primary-container'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'settings'
              ? 'bg-primary-container text-on-primary-container'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Workspace Settings
        </button>
      </div>

      {activeTab === 'overview' ? (
        <div className="space-y-6">
          {/* Overview Metrics (6 clickable cards) */}
          <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            {[
              { label: 'Active Projects', val: workspace.metrics.activeProjectsCount, href: `/projects?workspaceId=${workspace._id}`, Icon: FolderKanban },
              { label: 'Available Campaigns', val: workspace.metrics.availableCampaignsCount, href: '/campaigns', Icon: Compass },
              { label: 'Total Assets', val: workspace.metrics.totalAssetsCount, href: `/assets?workspaceId=${workspace._id}`, Icon: Film },
              { label: 'Connected Accounts', val: workspace.metrics.connectedAccountsCount, href: `/channels?workspaceId=${workspace._id}`, Icon: Share2 },
              { label: 'Scheduled Content', val: workspace.metrics.scheduledCount, href: `/calendar?workspaceId=${workspace._id}`, Icon: Calendar },
              { label: 'Total Earnings', val: `$${workspace.metrics.totalEarnings.toFixed(2)}`, href: `/earnings?workspaceId=${workspace._id}`, Icon: DollarSign },
            ].map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 hover:border-primary/50 hover:bg-surface-container transition-all group space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                  <span>{card.label}</span>
                  <card.Icon className="w-3.5 h-3.5 text-primary" />
                </div>
                <div className="text-xl font-bold text-on-surface code-timecode">{card.val}</div>
              </Link>
            ))}
          </section>

          {/* Workspace Features Shortcuts + Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Module Shortcuts (8-col) */}
            <div className="lg:col-span-8 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-on-surface font-headline">
                  Workspace Tools &amp; Modules
                </h2>
                <p className="text-xs text-outline mt-0.5">
                  Launch existing Clipflow modules scoped to {workspace.name}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {featureShortcuts.map((f) =>
                  f.available ? (
                    <Link
                      key={f.label}
                      href={f.href}
                      className="p-3 rounded-lg bg-surface-container border border-outline-variant/30 hover:border-primary/50 hover:bg-surface-container-high transition-all flex items-start justify-between gap-2 group"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <f.Icon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-on-surface group-hover:text-primary truncate">
                            {f.label}
                          </div>
                          <div className="text-[11px] text-outline truncate">{f.purpose}</div>
                        </div>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-outline group-hover:text-primary shrink-0" />
                    </Link>
                  ) : (
                    <div
                      key={f.label}
                      className="p-3 rounded-lg bg-surface-container/40 border border-outline-variant/20 opacity-60 flex items-start gap-2.5 cursor-not-allowed"
                    >
                      <f.Icon className="w-4 h-4 text-outline shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-on-surface-variant truncate">
                          {f.label}
                        </div>
                        <div className="text-[11px] text-outline truncate">{f.purpose}</div>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Recent Activity (4-col) */}
            <div className="lg:col-span-4 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
              <h2 className="text-sm font-semibold text-on-surface font-headline">
                Recent Workspace Activity
              </h2>

              {workspace.projects.length === 0 &&
              workspace.assets.length === 0 &&
              workspace.openCampaigns.length === 0 ? (
                <div className="p-4 rounded-lg bg-surface-container/60 border border-outline-variant/30 text-xs text-outline text-center">
                  No workspace-specific activity yet. Create a project or upload an asset to begin.
                </div>
              ) : (
                <div className="divide-y divide-outline-variant/30 text-xs">
                  {workspace.projects.slice(0, 3).map((p) => (
                    <Link
                      key={p._id}
                      href={`/projects/${p._id}`}
                      className="py-2.5 first:pt-0 flex items-center justify-between gap-2 hover:text-primary"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-on-surface truncate">Project: {p.title}</div>
                        <div className="text-[11px] text-outline">{p.status}</div>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-outline shrink-0" />
                    </Link>
                  ))}
                  {workspace.assets.slice(0, 2).map((a) => (
                    <Link
                      key={a._id}
                      href={`/assets/${a._id}`}
                      className="py-2.5 flex items-center justify-between gap-2 hover:text-primary"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-on-surface truncate">Asset: {a.name}</div>
                        <div className="text-[11px] text-outline">{a.category}</div>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-outline shrink-0" />
                    </Link>
                  ))}
                  {workspace.openCampaigns.slice(0, 2).map((c) => (
                    <Link
                      key={c._id}
                      href={`/campaigns/${c._id}`}
                      className="py-2.5 last:pb-0 flex items-center justify-between gap-2 hover:text-primary"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-on-surface truncate">
                          Campaign: {c.title}
                        </div>
                        <div className="text-[11px] text-outline">
                          {c.brand} • ${c.baseRate}
                        </div>
                      </div>
                      <Clock className="w-3.5 h-3.5 text-outline shrink-0" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Workspace Settings Tab */
        <form
          onSubmit={handleSaveSettings}
          className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-6 max-w-3xl space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-on-surface font-headline">
              Workspace Settings
            </h2>
            {saveMessage && <span className="text-xs text-tertiary">{saveMessage}</span>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-on-surface-variant mb-1">Workspace Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              />
            </div>
            <div>
              <label className="block text-xs text-on-surface-variant mb-1">Content Niche</label>
              <input
                type="text"
                value={contentNiche}
                onChange={(e) => setContentNiche(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              />
            </div>
            <div>
              <label className="block text-xs text-on-surface-variant mb-1">Target Audience</label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              />
            </div>
            <div>
              <label className="block text-xs text-on-surface-variant mb-1">Default Currency</label>
              <select
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              >
                <option value="USD">USD ($)</option>
                <option value="INR">INR (₹)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-on-surface-variant mb-1">Preferred Format</label>
              <select
                value={preferredFormat}
                onChange={(e) => setPreferredFormat(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              >
                <option value="9:16 Vertical">9:16 Vertical</option>
                <option value="16:9 Landscape">16:9 Landscape</option>
                <option value="1:1 Square">1:1 Square</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-on-surface-variant mb-1">AI Generation Tone</label>
              <input
                type="text"
                value={aiTone}
                onChange={(e) => setAiTone(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-on-surface-variant mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-outline-variant/30 text-xs">
            <label className="flex items-center gap-2 text-on-surface-variant">
              <input
                type="checkbox"
                checked={autoHooks}
                onChange={(e) => setAutoHooks(e.target.checked)}
              />
              <span>Auto-generate AI hooks for new projects</span>
            </label>
            <label className="flex items-center gap-2 text-on-surface-variant">
              <input
                type="checkbox"
                checked={notifDeadlines}
                onChange={(e) => setNotifDeadlines(e.target.checked)}
              />
              <span>Notify on approaching deadlines</span>
            </label>
            <label className="flex items-center gap-2 text-on-surface-variant">
              <input
                type="checkbox"
                checked={notifFailedJobs}
                onChange={(e) => setNotifFailedJobs(e.target.checked)}
              />
              <span>Notify on failed AI/processing jobs</span>
            </label>
            <label className="flex items-center gap-2 text-on-surface-variant">
              <input
                type="checkbox"
                checked={notifPayouts}
                onChange={(e) => setNotifPayouts(e.target.checked)}
              />
              <span>Notify on payout updates</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-outline-variant/30">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleArchiveToggle}
                className="h-9 px-3 rounded-lg bg-surface-container-high border border-outline-variant/40 text-xs font-medium text-on-surface flex items-center gap-1.5"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>{workspace.status === 'active' ? 'Archive Workspace' : 'Restore Workspace'}</span>
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="h-9 px-3 rounded-lg bg-error-container/40 border border-error/30 text-xs font-medium text-error flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-xs font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
