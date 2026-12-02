'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  MoreVertical,
  FolderKanban,
  Share2,
  Compass,
  DollarSign,
  Gamepad2,
  Sparkles,
  Handshake,
  EyeOff,
  User,
  GraduationCap,
  Film,
  Layers,
  Check,
  Archive,
  Trash2,
  Edit3,
  ArrowUpRight,
  AlertCircle,
  RefreshCw,
  X,
  RotateCcw,
} from 'lucide-react';

const WORKSPACE_TYPES = [
  'Gaming',
  'UGC',
  'Affiliate Marketing',
  'Faceless Content',
  'Personal Brand',
  'Education',
  'Entertainment',
  'Custom',
] as const;

const TARGET_PLATFORMS = ['Instagram', 'YouTube', 'Facebook', 'TikTok', 'Other'] as const;

const PRIMARY_GOALS = [
  'Audience Growth',
  'Content Monetization',
  'Brand Collaborations',
  'Affiliate Earnings',
  'Content Production',
  'All of the Above',
] as const;

const ICON_OPTIONS = [
  { key: 'gamepad-2', label: 'Gaming', Icon: Gamepad2 },
  { key: 'sparkles', label: 'UGC / AI', Icon: Sparkles },
  { key: 'handshake', label: 'Affiliate', Icon: Handshake },
  { key: 'eye-off', label: 'Faceless', Icon: EyeOff },
  { key: 'user', label: 'Personal', Icon: User },
  { key: 'graduation-cap', label: 'Education', Icon: GraduationCap },
  { key: 'film', label: 'Media', Icon: Film },
  { key: 'layers', label: 'Brand', Icon: Layers },
] as const;

const ACCENT_COLORS = ['#8b5cf6', '#d0bcff', '#4edea3', '#38bdf8', '#f59e0b', '#f43f5e'];

interface WorkspaceRecord {
  _id: string;
  name: string;
  type: (typeof WORKSPACE_TYPES)[number];
  description: string;
  icon: string;
  logoUrl?: string;
  accentColor: string;
  targetPlatforms: string[];
  primaryGoals: string[];
  targetAudience?: string;
  contentNiche?: string;
  preferredLanguage?: string;
  preferredFormat?: string;
  defaultCurrency?: string;
  status: 'active' | 'archived';
  lastActivityAt?: string;
  updatedAt?: string;
  metrics?: {
    activeProjectsCount: number;
    connectedAccountsCount: number;
    activeCampaignsCount: number;
    totalEarnings: number;
  };
}

function getWorkspaceIcon(iconKey: string) {
  const found = ICON_OPTIONS.find((i) => i.key === iconKey);
  return found ? found.Icon : Layers;
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function WorkspacesPage() {
  const router = useRouter();

  const [workspaces, setWorkspaces] = useState<WorkspaceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(() =>
    typeof window !== 'undefined' ? localStorage.getItem('clipflow_active_workspace_id') : null
  );
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Create / Edit Modal
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState<WorkspaceRecord | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [name, setName] = useState('');
  const [type, setType] = useState<(typeof WORKSPACE_TYPES)[number]>('Gaming');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('gamepad-2');
  const [accentColor, setAccentColor] = useState('#8b5cf6');
  const [targetPlatforms, setTargetPlatforms] = useState<string[]>(['YouTube', 'Instagram']);
  const [primaryGoals, setPrimaryGoals] = useState<string[]>(['Content Production']);
  const [targetAudience, setTargetAudience] = useState('');
  const [contentNiche, setContentNiche] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [preferredFormat, setPreferredFormat] = useState('9:16 Vertical');
  const [defaultCurrency, setDefaultCurrency] = useState('USD');

  // Confirmation Dialogs
  const [confirmAction, setConfirmAction] = useState<{
    kind: 'archive' | 'restore' | 'delete';
    workspace: WorkspaceRecord;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchWorkspaces = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (typeFilter !== 'all') params.set('type', typeFilter);
    if (search.trim()) params.set('search', search.trim());

    try {
      const res = await fetch(`/api/workspaces?${params.toString()}`, { cache: 'no-store' });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        return { data: [], error: errJson.error || 'Workspaces API is unavailable' };
      }
      const json = await res.json();
      return { data: (json.data || []) as WorkspaceRecord[], error: null };
    } catch {
      return { data: [], error: 'Unable to connect to Workspaces API' };
    }
  }, [statusFilter, typeFilter, search]);

  useEffect(() => {
    let active = true;
    fetchWorkspaces().then((res) => {
      if (!active) return;
      setWorkspaces(res.data);
      setApiError(res.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchWorkspaces]);

  const reload = async () => {
    setLoading(true);
    const res = await fetchWorkspaces();
    setWorkspaces(res.data);
    setApiError(res.error);
    setLoading(false);
  };

  const openCreateModal = () => {
    setEditingWorkspace(null);
    setName('');
    setType('Gaming');
    setDescription('');
    setIcon('gamepad-2');
    setAccentColor('#8b5cf6');
    setTargetPlatforms(['YouTube', 'Instagram']);
    setPrimaryGoals(['Content Production']);
    setTargetAudience('');
    setContentNiche('');
    setPreferredLanguage('English');
    setPreferredFormat('9:16 Vertical');
    setDefaultCurrency('USD');
    setShowAdvanced(false);
    setFormError(null);
    setShowFormModal(true);
  };

  const openEditModal = (ws: WorkspaceRecord) => {
    setEditingWorkspace(ws);
    setName(ws.name);
    setType(ws.type);
    setDescription(ws.description || '');
    setIcon(ws.icon || 'layers');
    setAccentColor(ws.accentColor || '#8b5cf6');
    setTargetPlatforms(ws.targetPlatforms || []);
    setPrimaryGoals(ws.primaryGoals || []);
    setTargetAudience(ws.targetAudience || '');
    setContentNiche(ws.contentNiche || '');
    setPreferredLanguage(ws.preferredLanguage || 'English');
    setPreferredFormat(ws.preferredFormat || '9:16 Vertical');
    setDefaultCurrency(ws.defaultCurrency || 'USD');
    setShowAdvanced(Boolean(ws.targetAudience || ws.contentNiche));
    setFormError(null);
    setOpenMenuId(null);
    setShowFormModal(true);
  };

  const toggleItem = (arr: string[], setArr: (v: string[]) => void, val: string) => {
    setArr(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setFormError('Workspace name must be at least 2 characters.');
      return;
    }
    setFormLoading(true);
    setFormError(null);

    const payload = {
      name: name.trim(),
      type,
      description: description.trim(),
      icon,
      accentColor,
      targetPlatforms,
      primaryGoals,
      targetAudience: targetAudience.trim(),
      contentNiche: contentNiche.trim(),
      preferredLanguage,
      preferredFormat,
      defaultCurrency,
    };

    try {
      const url = editingWorkspace ? `/api/workspaces/${editingWorkspace._id}` : '/api/workspaces';
      const method = editingWorkspace ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to save workspace');
      }

      setShowFormModal(false);
      setFormLoading(false);

      if (!editingWorkspace && json.data?._id) {
        const newId = String(json.data._id);
        localStorage.setItem('clipflow_active_workspace_id', newId);
        setActiveWorkspaceId(newId);
        router.push(`/workspaces/${newId}`);
      } else {
        await reload();
      }
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save workspace');
      setFormLoading(false);
    }
  };

  const handleSetActive = (ws: WorkspaceRecord) => {
    localStorage.setItem('clipflow_active_workspace_id', ws._id);
    setActiveWorkspaceId(ws._id);
    setOpenMenuId(null);
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmLoading(true);
    const { kind, workspace } = confirmAction;

    try {
      if (kind === 'delete') {
        const res = await fetch(`/api/workspaces/${workspace._id}?confirm=true`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || 'Delete failed');
        }
        if (activeWorkspaceId === workspace._id) {
          localStorage.removeItem('clipflow_active_workspace_id');
          setActiveWorkspaceId(null);
        }
      } else {
        const nextStatus = kind === 'archive' ? 'archived' : 'active';
        const res = await fetch(`/api/workspaces/${workspace._id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus }),
        });
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || 'Status update failed');
        }
      }
      setConfirmAction(null);
      await reload();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Operation failed');
      setConfirmAction(null);
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-on-surface tracking-tight font-headline">
            Workspaces
          </h1>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Manage your creator businesses, niches, brand kits, and channels independently.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="h-10 px-4 rounded-lg bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container text-xs font-semibold flex items-center gap-2 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Workspace</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search workspaces by name or niche..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
          </div>

          <select
            aria-label="Filter by workspace type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">All Types</option>
            {WORKSPACE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="flex items-center gap-1 bg-surface-container p-1 rounded-lg border border-outline-variant/30">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'grid'
                ? 'bg-primary-container text-on-primary-container'
                : 'text-outline hover:text-on-surface'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-label="List view"
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'list'
                ? 'bg-primary-container text-on-primary-container'
                : 'text-outline hover:text-on-surface'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* API Error State */}
      {!loading && apiError && (
        <div className="rounded-xl bg-error-container/25 border border-error/30 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-error shrink-0" />
            <div>
              <div className="text-xs font-semibold text-on-surface">
                Could not load workspaces
              </div>
              <div className="text-[11px] text-on-surface-variant">{apiError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={reload}
            className="h-9 px-3 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface border border-outline-variant/40 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-52 rounded-xl bg-surface-container-low border border-outline-variant/30 animate-pulse"
            />
          ))}
        </div>
      ) : !apiError && workspaces.length === 0 ? (
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 py-16 px-4 text-center space-y-3">
          <Layers className="w-10 h-10 text-outline mx-auto opacity-50" />
          <div className="text-sm font-semibold text-on-surface">No workspaces found</div>
          <p className="text-xs text-outline max-w-md mx-auto">
            Create an independent workspace for each creator business (e.g. Gaming, UGC Studio, Affiliate Marketing) to isolate projects, assets, and channels.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="h-10 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Workspace</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {workspaces.map((ws) => {
            const Icon = getWorkspaceIcon(ws.icon);
            const isCurrent = activeWorkspaceId === ws._id;
            const m = ws.metrics;

            return (
              <div
                key={ws._id}
                className={`rounded-xl bg-surface-container-low border p-5 flex flex-col justify-between gap-4 transition-colors relative ${
                  isCurrent
                    ? 'border-primary/60'
                    : 'border-outline-variant/40 hover:border-outline-variant'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
                        style={{ backgroundColor: ws.accentColor || '#8b5cf6' }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="text-sm font-semibold text-on-surface truncate font-headline">
                            {ws.name}
                          </h2>
                          {isCurrent && (
                            <span className="px-1.5 py-0.5 rounded bg-primary/20 text-primary text-[10px] font-semibold">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[11px] text-on-surface-variant">{ws.type}</span>
                          <span className="text-outline">•</span>
                          <span
                            className={`text-[10px] font-medium uppercase ${
                              ws.status === 'active' ? 'text-tertiary' : 'text-outline'
                            }`}
                          >
                            {ws.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Three-dot menu */}
                    <div className="relative">
                      <button
                        type="button"
                        aria-label={`Actions for ${ws.name}`}
                        onClick={() => setOpenMenuId(openMenuId === ws._id ? null : ws._id)}
                        className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high transition-colors"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                      {openMenuId === ws._id && (
                        <div className="absolute right-0 mt-1 w-48 rounded-lg bg-surface-container-high border border-outline-variant/40 shadow-xl py-1 z-30 text-xs">
                          <Link
                            href={`/workspaces/${ws._id}`}
                            className="flex items-center gap-2 px-3 py-2 text-on-surface hover:bg-surface-bright"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span>Open Workspace</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleSetActive(ws)}
                            className="w-full flex items-center gap-2 px-3 py-2 text-on-surface hover:bg-surface-bright text-left"
                          >
                            <Check className="w-3.5 h-3.5 text-primary" />
                            <span>Set as Active</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(ws)}
                            className="w-full flex items-center gap-2 px-3 py-2 text-on-surface hover:bg-surface-bright text-left"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Workspace</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setConfirmAction({
                                kind: ws.status === 'active' ? 'archive' : 'restore',
                                workspace: ws,
                              });
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-on-surface hover:bg-surface-bright text-left"
                          >
                            {ws.status === 'active' ? (
                              <>
                                <Archive className="w-3.5 h-3.5" />
                                <span>Archive Workspace</span>
                              </>
                            ) : (
                              <>
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Restore Workspace</span>
                              </>
                            )}
                          </button>
                          <div className="my-1 border-t border-outline-variant/30" />
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setConfirmAction({ kind: 'delete', workspace: ws });
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-error hover:bg-error-container/30 text-left"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Workspace</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-on-surface-variant line-clamp-2 min-h-[32px]">
                    {ws.description || 'No description added yet.'}
                  </p>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-outline-variant/30 text-center">
                    <div>
                      <div className="text-[10px] text-outline flex items-center justify-center gap-1">
                        <FolderKanban className="w-3 h-3" />
                        <span>Projects</span>
                      </div>
                      <div className="text-xs font-bold text-on-surface code-timecode mt-0.5">
                        {m ? m.activeProjectsCount : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-outline flex items-center justify-center gap-1">
                        <Share2 className="w-3 h-3" />
                        <span>Social</span>
                      </div>
                      <div className="text-xs font-bold text-on-surface code-timecode mt-0.5">
                        {m ? m.connectedAccountsCount : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-outline flex items-center justify-center gap-1">
                        <Compass className="w-3 h-3" />
                        <span>Bounties</span>
                      </div>
                      <div className="text-xs font-bold text-on-surface code-timecode mt-0.5">
                        {m ? m.activeCampaignsCount : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-outline flex items-center justify-center gap-1">
                        <DollarSign className="w-3 h-3" />
                        <span>Earned</span>
                      </div>
                      <div className="text-xs font-bold text-tertiary code-timecode mt-0.5">
                        {m ? `$${m.totalEarnings.toFixed(0)}` : '—'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/30">
                  <span className="text-[11px] text-outline code-timecode">
                    Updated {formatDate(ws.lastActivityAt || ws.updatedAt)}
                  </span>
                  <Link
                    href={`/workspaces/${ws._id}`}
                    className="h-8 px-3 rounded-lg bg-surface-container-high hover:bg-primary hover:text-on-primary text-xs font-semibold text-on-surface border border-outline-variant/40 flex items-center gap-1 transition-colors"
                  >
                    <span>Open Workspace</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 overflow-hidden divide-y divide-outline-variant/30">
          {workspaces.map((ws) => {
            const Icon = getWorkspaceIcon(ws.icon);
            const m = ws.metrics;
            return (
              <div
                key={ws._id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-container transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-white"
                    style={{ backgroundColor: ws.accentColor || '#8b5cf6' }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/workspaces/${ws._id}`}
                        className="text-sm font-semibold text-on-surface hover:text-primary truncate"
                      >
                        {ws.name}
                      </Link>
                      <span className="text-[11px] text-on-surface-variant">{ws.type}</span>
                      <span
                        className={`text-[10px] uppercase font-medium ${
                          ws.status === 'active' ? 'text-tertiary' : 'text-outline'
                        }`}
                      >
                        {ws.status}
                      </span>
                    </div>
                    <p className="text-xs text-outline truncate">{ws.description || '—'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-5 text-xs shrink-0">
                  <span className="code-timecode text-on-surface-variant">
                    {m?.activeProjectsCount ?? 0} projects
                  </span>
                  <span className="code-timecode text-on-surface-variant">
                    {m?.connectedAccountsCount ?? 0} accounts
                  </span>
                  <span className="code-timecode font-semibold text-tertiary">
                    ${(m?.totalEarnings ?? 0).toFixed(2)}
                  </span>
                  <Link
                    href={`/workspaces/${ws._id}`}
                    className="h-8 px-3 rounded-lg bg-surface-container-high hover:bg-primary hover:text-on-primary text-xs font-semibold text-on-surface flex items-center gap-1 transition-colors"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Workspace Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-lowest/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-surface-container-low border border-outline-variant/40 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-on-surface font-headline">
                  {editingWorkspace ? 'Edit Workspace' : 'Create Workspace'}
                </h2>
                <p className="text-xs text-outline">
                  Configure an independent creator business or brand channel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-error-container/30 border border-error/30 text-xs text-error">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveWorkspace} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1">
                    Workspace Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Gaming Shorts, GlowSkin UGC"
                    className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1">
                    Workspace Type *
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as (typeof WORKSPACE_TYPES)[number])}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
                  >
                    {WORKSPACE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short overview of this creator business or content channel..."
                  className="w-full p-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              {/* Icon & Accent Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                    Workspace Icon
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ICON_OPTIONS.map((opt) => {
                      const OptIcon = opt.Icon;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setIcon(opt.key)}
                          title={opt.label}
                          className={`p-2 rounded-lg border transition-colors ${
                            icon === opt.key
                              ? 'bg-primary-container/25 border-primary text-primary'
                              : 'bg-surface-container border-outline-variant/40 text-outline hover:text-on-surface'
                          }`}
                        >
                          <OptIcon className="w-4 h-4" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                    Accent Color
                  </label>
                  <div className="flex items-center gap-2 pt-1">
                    {ACCENT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAccentColor(c)}
                        aria-label={`Select color ${c}`}
                        className={`w-7 h-7 rounded-full border-2 transition-transform ${
                          accentColor === c ? 'border-white scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Target Platforms */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-on-surface-variant">
                    Target Platforms
                  </label>
                  <span className="text-[10px] text-outline">
                    Intended platforms (connect OAuth accounts inside Social Accounts)
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {TARGET_PLATFORMS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => toggleItem(targetPlatforms, setTargetPlatforms, p)}
                      className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                        targetPlatforms.includes(p)
                          ? 'bg-primary-container/25 border-primary text-primary font-semibold'
                          : 'bg-surface-container border-outline-variant/40 text-on-surface-variant'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Primary Goals */}
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                  Primary Goals
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PRIMARY_GOALS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => toggleItem(primaryGoals, setPrimaryGoals, g)}
                      className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                        primaryGoals.includes(g)
                          ? 'bg-primary-container/25 border-primary text-primary font-semibold'
                          : 'bg-surface-container border-outline-variant/40 text-on-surface-variant'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Additional Config */}
              <div className="pt-2 border-t border-outline-variant/30">
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  {showAdvanced ? 'Hide optional configuration' : '+ Add optional niche, audience & currency settings'}
                </button>

                {showAdvanced && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="block text-[11px] text-outline mb-1">Target Audience</label>
                      <input
                        type="text"
                        value={targetAudience}
                        onChange={(e) => setTargetAudience(e.target.value)}
                        placeholder="e.g. Gen-Z FPS gamers"
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-outline mb-1">Content Niche</label>
                      <input
                        type="text"
                        value={contentNiche}
                        onChange={(e) => setContentNiche(e.target.value)}
                        placeholder="e.g. GTA / Valorant clips"
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-outline mb-1">Preferred Language</label>
                      <input
                        type="text"
                        value={preferredLanguage}
                        onChange={(e) => setPreferredLanguage(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-outline mb-1">Preferred Format</label>
                      <select
                        value={preferredFormat}
                        onChange={(e) => setPreferredFormat(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                      >
                        <option value="9:16 Vertical">9:16 Vertical</option>
                        <option value="16:9 Landscape">16:9 Landscape</option>
                        <option value="1:1 Square">1:1 Square</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-outline mb-1">Default Currency</label>
                      <select
                        value={defaultCurrency}
                        onChange={(e) => setDefaultCurrency(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="INR">INR (₹)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-outline-variant/30">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="h-10 px-4 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface border border-outline-variant/40"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="h-10 px-5 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-xs font-semibold disabled:opacity-50"
                >
                  {formLoading
                    ? 'Saving...'
                    : editingWorkspace
                    ? 'Save Changes'
                    : 'Create Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Archive / Restore / Delete Confirmation Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-lowest/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl bg-surface-container-low border border-outline-variant/40 p-6 shadow-2xl space-y-4">
            <h3 className="text-sm font-semibold text-on-surface font-headline">
              {confirmAction.kind === 'delete'
                ? `Delete "${confirmAction.workspace.name}"?`
                : confirmAction.kind === 'archive'
                ? `Archive "${confirmAction.workspace.name}"?`
                : `Restore "${confirmAction.workspace.name}"?`}
            </h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {confirmAction.kind === 'delete'
                ? 'Deleting this workspace removes the workspace container only. Associated projects, assets, and social accounts are unlinked and preserved safely rather than permanently destroyed.'
                : confirmAction.kind === 'archive'
                ? 'Archived workspaces are hidden from active creation selectors but retain all their projects, assets, and history.'
                : 'Restoring this workspace makes it active again for production and switching.'}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={confirmLoading}
                onClick={() => setConfirmAction(null)}
                className="h-9 px-4 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface border border-outline-variant/40"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmLoading}
                onClick={handleConfirmAction}
                className={`h-9 px-4 rounded-lg text-xs font-semibold ${
                  confirmAction.kind === 'delete'
                    ? 'bg-error-container text-on-error-container'
                    : 'bg-primary text-on-primary'
                }`}
              >
                {confirmLoading
                  ? 'Processing...'
                  : confirmAction.kind === 'delete'
                  ? 'Confirm Delete'
                  : confirmAction.kind === 'archive'
                  ? 'Archive'
                  : 'Restore'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
