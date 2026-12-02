'use client';

import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  MoreVertical,
  FolderKanban,
  ArrowUpRight,
  Scissors,
  Sparkles,
  Wand2,
  Handshake,
  Bookmark,
  Layers,
  Copy,
  Archive,
  Trash2,
  Edit3,
  AlertCircle,
  RefreshCw,
  Clock,
  Film,
  RotateCcw,
} from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';

interface ProjectOutput {
  id: string;
  title: string;
  editingStatus: string;
  reviewStatus: string;
  exportStatus: string;
  publishingStatus: string;
}

interface ProjectTask {
  id: string;
  completed: boolean;
}

interface ProjectRecord {
  _id: string;
  title: string;
  projectType?: string;
  kind?: string;
  status: string;
  workspaceId?: string | null;
  campaignId?: string;
  campaignTitle?: string;
  targetPlatform?: string;
  aspectRatio?: string;
  expectedOutputsCount?: number;
  outputs?: ProjectOutput[];
  tasks?: ProjectTask[];
  estPayout?: string;
  deadlineDays?: number;
  deadlineDate?: string;
  createdAt?: string;
  updatedAt?: string;
}

const PROJECT_TYPE_META: Record<
  string,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  clipping: { label: 'Video Clipping', Icon: Scissors },
  ai_video: { label: 'AI Video', Icon: Sparkles },
  ugc: { label: 'UGC Video', Icon: Wand2 },
  affiliate: { label: 'Affiliate', Icon: Handshake },
  reference: { label: 'Reference Remix', Icon: Bookmark },
  manual: { label: 'Manual Project', Icon: Layers },
};

function computeProgress(p: ProjectRecord): number {
  const outputs = p.outputs || [];
  const tasks = p.tasks || [];
  if (outputs.length > 0) {
    const totalSteps = outputs.length * 3;
    const doneSteps = outputs.reduce((sum, o) => {
      let pts = 0;
      if (o.editingStatus === 'ready') pts += 1;
      if (o.reviewStatus === 'approved') pts += 1;
      if (o.exportStatus === 'exported' || o.publishingStatus === 'published') pts += 1;
      return sum + pts;
    }, 0);
    return Math.round((doneSteps / totalSteps) * 100);
  }
  if (tasks.length > 0) {
    const done = tasks.filter((t) => t.completed).length;
    return Math.round((done / tasks.length) * 100);
  }
  if (p.status === 'completed' || p.status === 'published') return 100;
  if (p.status === 'in_review' || p.status === 'ready_to_publish') return 75;
  if (p.status === 'editing' || p.status === 'active' || p.status === 'in_production') return 45;
  return 10;
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function ProjectsDirectoryInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlStatus = searchParams?.get('status') || 'all';
  const urlWorkspaceId = searchParams?.get('workspaceId');

  const [workspaceId] = useState<string | null>(() => {
    if (urlWorkspaceId) return urlWorkspaceId;
    if (typeof window !== 'undefined') {
      return localStorage.getItem('clipflow_active_workspace_id');
    }
    return null;
  });

  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [statusFilter, setStatusFilter] = useState<string>(urlStatus);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [confirmAction, setConfirmAction] = useState<{
    kind: 'archive' | 'restore' | 'delete';
    project: ProjectRecord;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchProjects = useCallback(async () => {
    const params = new URLSearchParams();
    if (workspaceId) params.set('workspaceId', workspaceId);
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (typeFilter !== 'all') params.set('projectType', typeFilter);
    if (platformFilter !== 'all') params.set('platform', platformFilter);
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (sortBy) params.set('sort', sortBy);

    try {
      const res = await fetch(`/api/projects?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { data: [], error: json.error || 'Projects API unavailable' };
      }
      return { data: (json.data || []) as ProjectRecord[], error: null };
    } catch {
      return { data: [], error: 'Unable to reach Projects API' };
    }
  }, [workspaceId, statusFilter, typeFilter, platformFilter, debouncedSearch, sortBy]);

  useEffect(() => {
    let active = true;
    fetchProjects().then((res) => {
      if (!active) return;
      setProjects(res.data);
      setApiError(res.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchProjects]);

  const reload = async () => {
    setLoading(true);
    const res = await fetchProjects();
    setProjects(res.data);
    setApiError(res.error);
    setLoading(false);
  };

  const kpis = useMemo(() => {
    const draft = projects.filter((p) => p.status === 'draft' || p.status === 'planned').length;
    const inProgress = projects.filter((p) =>
      ['researching', 'planning', 'in_production', 'editing', 'active'].includes(p.status)
    ).length;
    const inReview = projects.filter((p) => p.status === 'in_review').length;
    const readyToPublish = projects.filter((p) =>
      ['ready_to_export', 'ready_to_publish', 'scheduled'].includes(p.status)
    ).length;
    const published = projects.filter((p) =>
      ['published', 'completed'].includes(p.status)
    ).length;
    return {
      total: projects.length,
      draft,
      inProgress,
      inReview,
      readyToPublish,
      published,
    };
  }, [projects]);

  const handleDuplicate = async (proj: ProjectRecord) => {
    setOpenMenuId(null);
    const res = await fetch(`/api/projects/${proj._id}`, { method: 'POST' });
    if (res.ok) {
      await reload();
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    const { kind, project } = confirmAction;
    try {
      if (kind === 'delete') {
        const res = await fetch(`/api/projects/${project._id}?confirm=true`, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error('Delete failed');
      } else {
        const nextStatus = kind === 'archive' ? 'archived' : 'draft';
        const res = await fetch(`/api/projects/${project._id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus }),
        });
        if (!res.ok) throw new Error('Update failed');
      }
      setConfirmAction(null);
      await reload();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Action failed');
      setConfirmAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-on-surface tracking-tight font-headline">
            Projects
          </h1>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Manage your content production from research and scripting to multi-clip export and publishing.
          </p>
        </div>

        <Link
          href={workspaceId ? `/projects/new?workspaceId=${workspaceId}` : '/projects/new'}
          className="h-10 px-4 rounded-lg bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container text-xs font-semibold flex items-center gap-2 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </Link>
      </div>

      {/* Overview Cards (6 clickable KPI cards) */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: 'Total Projects', count: kpis.total, filter: 'all' },
          { label: 'Draft Projects', count: kpis.draft, filter: 'draft' },
          { label: 'In Progress', count: kpis.inProgress, filter: 'editing' },
          { label: 'In Review', count: kpis.inReview, filter: 'in_review' },
          { label: 'Ready to Publish', count: kpis.readyToPublish, filter: 'ready_to_publish' },
          { label: 'Published', count: kpis.published, filter: 'published' },
        ].map((card) => {
          const active = statusFilter === card.filter;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setStatusFilter(card.filter)}
              className={`p-4 rounded-xl border text-left transition-all ${
                active
                  ? 'bg-primary-container/20 border-primary'
                  : 'bg-surface-container-low border-outline-variant/40 hover:border-outline-variant hover:bg-surface-container'
              }`}
            >
              <div className="text-[11px] font-medium text-on-surface-variant">{card.label}</div>
              <div className="text-xl font-bold text-on-surface code-timecode mt-1">
                {loading ? '—' : card.count}
              </div>
            </button>
          );
        })}
      </section>

      {/* Search, Filters & View Toggle */}
      <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects or campaigns..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
          </div>

          <select
            aria-label="Filter by project type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
          >
            <option value="all">All Types</option>
            <option value="clipping">Video Clipping</option>
            <option value="ai_video">AI Video</option>
            <option value="ugc">UGC Video</option>
            <option value="affiliate">Affiliate</option>
            <option value="reference">Reference Remix</option>
            <option value="manual">Manual</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="researching">Researching</option>
            <option value="planning">Planning</option>
            <option value="in_production">In Production</option>
            <option value="editing">Editing</option>
            <option value="in_review">In Review</option>
            <option value="ready_to_export">Ready to Export</option>
            <option value="ready_to_publish">Ready to Publish</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>

          <select
            aria-label="Filter by platform"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
          >
            <option value="all">All Platforms</option>
            <option value="YouTube">YouTube</option>
            <option value="Instagram">Instagram</option>
            <option value="TikTok">TikTok</option>
          </select>

          <select
            aria-label="Sort projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
          >
            <option value="newest">Newest Created</option>
            <option value="updated">Last Updated</option>
            <option value="deadline">Nearest Deadline</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>

        <div className="flex items-center gap-1 bg-surface-container p-1 rounded-lg border border-outline-variant/30">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
            className={`p-1.5 rounded-md ${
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
            className={`p-1.5 rounded-md ${
              viewMode === 'list'
                ? 'bg-primary-container text-on-primary-container'
                : 'text-outline hover:text-on-surface'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* API Error */}
      {!loading && apiError && (
        <div className="rounded-xl bg-error-container/25 border border-error/30 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-error shrink-0" />
            <div>
              <div className="text-xs font-semibold text-on-surface">Projects API unavailable</div>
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

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-52 rounded-xl bg-surface-container-low border border-outline-variant/30 animate-pulse"
            />
          ))}
        </div>
      ) : !apiError && projects.length === 0 ? (
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 py-12 px-4 text-center space-y-2.5">
          <FolderKanban className="w-9 h-9 text-outline mx-auto opacity-50" />
          <div className="text-sm font-semibold text-on-surface">No projects match your filters</div>
          <p className="text-xs text-outline max-w-md mx-auto">
            Create a new Video Clipping, AI Video, UGC, Affiliate, or Reference project to start production.
          </p>
          <div className="pt-1 flex items-center justify-center gap-2">
            <Link
              href="/projects/new"
              className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Project</span>
            </Link>
            {statusFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="h-9 px-4 rounded-lg bg-surface-container-high text-xs font-medium text-on-surface border border-outline-variant/40"
              >
                Clear Filter
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((p) => {
            const typeInfo = PROJECT_TYPE_META[p.projectType || 'manual'] || PROJECT_TYPE_META.manual;
            const TypeIcon = typeInfo.Icon;
            const progress = computeProgress(p);
            const outputsCount = p.outputs?.length || p.expectedOutputsCount || 1;

            return (
              <div
                key={p._id}
                className="rounded-xl bg-surface-container-low border border-outline-variant/40 hover:border-outline-variant p-5 flex flex-col justify-between gap-4 transition-colors relative"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary-container/20 border border-primary/30 text-primary flex items-center justify-center shrink-0">
                        <TypeIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/projects/${p._id}`}
                          className="text-sm font-semibold text-on-surface hover:text-primary transition-colors block truncate font-headline"
                        >
                          {p.title}
                        </Link>
                        <div className="flex items-center gap-2 text-[11px] text-outline mt-0.5">
                          <span>{typeInfo.label}</span>
                          <span>•</span>
                          <span className="uppercase text-primary font-medium">
                            {p.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        aria-label={`Actions for ${p.title}`}
                        onClick={() => setOpenMenuId(openMenuId === p._id ? null : p._id)}
                        className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                      {openMenuId === p._id && (
                        <div className="absolute right-0 mt-1 w-44 rounded-lg bg-surface-container-high border border-outline-variant/40 shadow-xl py-1 z-30 text-xs">
                          <Link
                            href={`/projects/${p._id}`}
                            className="flex items-center gap-2 px-3 py-2 text-on-surface hover:bg-surface-bright"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span>Open Project</span>
                          </Link>
                          <Link
                            href={`/projects/${p._id}?tab=production`}
                            className="flex items-center gap-2 px-3 py-2 text-on-surface hover:bg-surface-bright"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Continue Editing</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(p)}
                            className="w-full flex items-center gap-2 px-3 py-2 text-on-surface hover:bg-surface-bright text-left"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Duplicate</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setConfirmAction({
                                kind: p.status === 'archived' ? 'restore' : 'archive',
                                project: p,
                              });
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-on-surface hover:bg-surface-bright text-left"
                          >
                            {p.status === 'archived' ? (
                              <>
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Restore</span>
                              </>
                            ) : (
                              <>
                                <Archive className="w-3.5 h-3.5" />
                                <span>Archive</span>
                              </>
                            )}
                          </button>
                          <div className="my-1 border-t border-outline-variant/30" />
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setConfirmAction({ kind: 'delete', project: p });
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-error hover:bg-error-container/30 text-left"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Metadata rows */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-on-surface-variant">
                    {p.campaignTitle && (
                      <span className="px-2 py-0.5 rounded bg-secondary-container/40 text-secondary truncate max-w-[180px]">
                        {p.campaignTitle}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-surface-container text-outline">
                      {p.targetPlatform || 'YouTube & Instagram'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-surface-container text-outline code-timecode flex items-center gap-1">
                      <Film className="w-3 h-3" />
                      {outputsCount} {outputsCount === 1 ? 'output' : 'outputs'}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-outline">Completion Progress</span>
                      <span className="code-timecode font-semibold text-on-surface">{progress}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-outline-variant/30 text-[11px] text-outline">
                  <span className="flex items-center gap-1 code-timecode">
                    <Clock className="w-3 h-3" />
                    {p.deadlineDate || `${p.deadlineDays ?? 7}d`} • Updated {formatDate(p.updatedAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => router.push(`/projects/${p._id}`)}
                    className="h-8 px-3 rounded-lg bg-surface-container-high hover:bg-primary hover:text-on-primary text-xs font-semibold text-on-surface border border-outline-variant/40 transition-colors"
                  >
                    Open Project
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 overflow-hidden divide-y divide-outline-variant/30">
          {projects.map((p) => {
            const typeInfo = PROJECT_TYPE_META[p.projectType || 'manual'] || PROJECT_TYPE_META.manual;
            const outputsCount = p.outputs?.length || p.expectedOutputsCount || 1;
            const progress = computeProgress(p);
            return (
              <div
                key={p._id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-container transition-colors"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/projects/${p._id}`}
                      className="text-sm font-semibold text-on-surface hover:text-primary truncate"
                    >
                      {p.title}
                    </Link>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-primary-container/20 text-primary font-semibold">
                      {p.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-outline">
                    {typeInfo.label} • {p.targetPlatform || 'YouTube & Instagram'} •{' '}
                    {outputsCount} outputs
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0 text-xs">
                  <span className="code-timecode text-on-surface-variant">{progress}%</span>
                  <Link
                    href={`/projects/${p._id}`}
                    className="h-8 px-3 rounded-lg bg-surface-container-high hover:bg-primary hover:text-on-primary font-semibold text-on-surface flex items-center gap-1 transition-colors"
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

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-lowest/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl bg-surface-container-low border border-outline-variant/40 p-6 shadow-2xl space-y-4">
            <h3 className="text-sm font-semibold text-on-surface font-headline">
              {confirmAction.kind === 'delete'
                ? `Delete "${confirmAction.project.title}"?`
                : confirmAction.kind === 'archive'
                ? `Archive "${confirmAction.project.title}"?`
                : `Restore "${confirmAction.project.title}"?`}
            </h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {confirmAction.kind === 'delete'
                ? 'This permanently removes the project record and its embedded outputs. Uploaded assets in the Asset Library remain preserved.'
                : confirmAction.kind === 'archive'
                ? 'Archived projects are moved out of active production queues but remain accessible under the Archived filter.'
                : 'Restoring this project returns it to Draft status.'}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setConfirmAction(null)}
                className="h-9 px-4 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface border border-outline-variant/40"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmAction}
                className={`h-9 px-4 rounded-lg text-xs font-semibold ${
                  confirmAction.kind === 'delete'
                    ? 'bg-error-container text-on-error-container'
                    : 'bg-primary text-on-primary'
                }`}
              >
                {actionLoading ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function ProjectsHubPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-xs text-outline code-timecode">Loading Projects directory...</div>
      }
    >
      <ProjectsDirectoryInner />
    </Suspense>
  );
}
