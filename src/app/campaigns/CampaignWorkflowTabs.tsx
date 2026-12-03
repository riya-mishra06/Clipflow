'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  LayoutGrid,
  List,
  Kanban,
  BookmarkCheck,
  Trash2,
  FolderPlus,
  ExternalLink,
  Send,
  AlertCircle,
  CheckCircle2,
  Info,
  DollarSign,
  BarChart3,
  Clock,
  GitCompare,
} from 'lucide-react';
import {
  type CampaignRecord,
  type SubmissionRecord,
  type EarningsSummaryResponse,
  type PersonalWorkflowStatus,
  type ProjectOption,
  KANBAN_COLUMNS,
  VERIFIED_ROUTES,
  buildSafeHref,
  formatCurrency,
} from './campaignConstants';

export interface PersonalCampaignEntry {
  campaign: CampaignRecord;
  status: PersonalWorkflowStatus;
  notes: string;
  priority: 'Low' | 'Medium' | 'High';
}

/* ========================================================================== */
/* SAVED CAMPAIGNS REUSABLE VIEW (used by /campaigns tab & /campaigns/saved)  */
/* ========================================================================== */

interface SavedCampaignsViewProps {
  savedCampaigns: CampaignRecord[];
  loading: boolean;
  authRequired?: boolean;
  workspaceId?: string;
  onToggleSave: (campaignId: string) => Promise<void>;
  onAddToCompare?: (campaign: CampaignRecord) => void;
  onTrackInMyCampaigns?: (campaign: CampaignRecord) => void;
}

export function SavedCampaignsView({
  savedCampaigns,
  loading,
  authRequired,
  workspaceId,
  onToggleSave,
  onAddToCompare,
  onTrackInMyCampaigns,
}: SavedCampaignsViewProps) {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'urgent'>('all');
  const [notesByCampaign, setNotesByCampaign] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    return savedCampaigns.filter((c) => {
      if (priorityFilter === 'urgent' && (c.deadlineDays ?? 999) > 7) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.brand.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [savedCampaigns, search, priorityFilter]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex items-start gap-2 text-xs text-violet-200">
        <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
        <span>
          <strong>Persisted Bookmarks vs Session Notes:</strong> Bookmarked campaigns are persisted via{' '}
          <code>/api/campaigns/saved</code> (when signed in). Research notes below are session-scoped.
        </span>
      </div>

      {authRequired && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          Sign in to persist campaign bookmarks across sessions.
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search saved campaigns..."
          className="flex-1 max-w-md rounded-lg bg-[#121215] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
        />

        <div className="flex gap-1.5">
          {(
            [
              { id: 'all', label: 'All Saved' },
              { id: 'urgent', label: 'Deadlines <= 7d' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPriorityFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                priorityFilter === f.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#121215] text-zinc-300 border border-white/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-8 text-center text-xs text-zinc-400">
          Loading saved campaigns...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
          <BookmarkCheck className="w-7 h-7 text-zinc-500 mx-auto" />
          <p className="text-sm font-medium text-zinc-200">No saved campaigns</p>
          <p className="text-xs text-zinc-500">
            Bookmark campaigns from the Discover tab to shortlist them here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((c) => (
            <div
              key={c._id}
              className="rounded-xl border border-white/10 bg-[#121215] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                    {c.source} · {c.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleSave(c._id)}
                    className="text-zinc-500 hover:text-rose-400"
                    title="Remove bookmark"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <Link
                  href={`/campaigns/${c._id}`}
                  className="text-sm font-semibold text-white hover:text-violet-300 block"
                >
                  {c.title}
                </Link>
                <p className="text-xs text-zinc-400">
                  {c.brand} · {c.payoutModel} ({formatCurrency(c.baseRate, c.currency)})
                </p>

                <textarea
                  rows={2}
                  value={notesByCampaign[c._id] || ''}
                  onChange={(e) =>
                    setNotesByCampaign((prev) => ({ ...prev, [c._id]: e.target.value }))
                  }
                  placeholder="Session research notes..."
                  className="w-full rounded-lg bg-[#0c0e13] border border-white/10 px-2.5 py-1.5 text-[11px] text-zinc-200 placeholder:text-zinc-600"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                <Link
                  href={`/campaigns/${c._id}`}
                  className="rounded-md bg-violet-600 hover:bg-violet-500 px-2.5 py-1 text-[11px] font-medium text-white"
                >
                  Inspect
                </Link>
                <Link
                  href={buildSafeHref(VERIFIED_ROUTES.newProject, {
                    campaignId: c._id,
                    workspaceId,
                  })}
                  className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200"
                >
                  <FolderPlus className="w-3 h-3" />
                  Project
                </Link>
                {onAddToCompare && (
                  <button
                    type="button"
                    onClick={() => onAddToCompare(c)}
                    className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200"
                  >
                    <GitCompare className="w-3 h-3" />
                    Compare
                  </button>
                )}
                {onTrackInMyCampaigns && (
                  <button
                    type="button"
                    onClick={() => onTrackInMyCampaigns(c)}
                    className="rounded-md border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[11px] text-violet-200"
                  >
                    + My Workflow
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* MY CAMPAIGNS (GRID, LIST, KANBAN — PERSONAL WORKFLOW TRACKING)             */
/* ========================================================================== */

interface MyCampaignsViewProps {
  entries: PersonalCampaignEntry[];
  workspaceId?: string;
  onUpdateStatus: (campaignId: string, status: PersonalWorkflowStatus) => void;
  onUpdateNotes: (campaignId: string, notes: string) => void;
  onRemoveEntry: (campaignId: string) => void;
  onGoToDiscover: () => void;
}

export function MyCampaignsView({
  entries,
  workspaceId,
  onUpdateStatus,
  onUpdateNotes,
  onRemoveEntry,
  onGoToDiscover,
}: MyCampaignsViewProps) {
  const [view, setView] = useState<'kanban' | 'grid' | 'list'>('kanban');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-200">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Personal Workflow Tracking (Session-Only):</strong> Track your progress here. Personal statuses do not represent official external platform approval.
          </span>
        </div>

        <div className="inline-flex rounded-lg border border-white/10 bg-[#121215] p-0.5 shrink-0">
          {(
            [
              { id: 'kanban', icon: Kanban, label: 'Kanban' },
              { id: 'grid', icon: LayoutGrid, label: 'Grid' },
              { id: 'list', icon: List, label: 'List' },
            ] as const
          ).map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  view === v.id ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {v.label}
              </button>
            );
          })}
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
          <p className="text-sm font-medium text-zinc-200">No campaigns in your personal workflow</p>
          <p className="text-xs text-zinc-500">
            Click &ldquo;Track in Workflow&rdquo; on any campaign in Discover or Saved Campaigns to start planning.
          </p>
          <button
            type="button"
            onClick={onGoToDiscover}
            className="mt-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-medium text-white"
          >
            Discover Campaigns
          </button>
        </div>
      ) : view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3">
          {KANBAN_COLUMNS.map((col) => {
            const colItems = entries.filter((e) => col.statuses.includes(e.status));
            return (
              <div
                key={col.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedId) {
                    onUpdateStatus(draggedId, col.statuses[0]);
                    setDraggedId(null);
                  }
                }}
                className="rounded-xl border border-white/10 bg-[#121215] p-3 space-y-2.5 min-h-[260px]"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-semibold text-white">{col.label}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                    {colItems.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {colItems.map((entry) => (
                    <div
                      key={entry.campaign._id}
                      draggable
                      onDragStart={() => setDraggedId(entry.campaign._id)}
                      className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 space-y-2 cursor-grab active:cursor-grabbing"
                    >
                      <Link
                        href={`/campaigns/${entry.campaign._id}`}
                        className="text-xs font-semibold text-white hover:text-violet-300 line-clamp-2 block"
                      >
                        {entry.campaign.title}
                      </Link>
                      <p className="text-[11px] text-zinc-400">{entry.campaign.brand}</p>
                      <select
                        value={entry.status}
                        onChange={(e) =>
                          onUpdateStatus(entry.campaign._id, e.target.value as PersonalWorkflowStatus)
                        }
                        className="w-full rounded bg-[#1a1b21] border border-white/10 px-2 py-1 text-[10px] text-zinc-200"
                      >
                        <option value="Interested">Interested</option>
                        <option value="Planning to Apply">Planning to Apply</option>
                        <option value="Application Pending">Application Pending</option>
                        <option value="Joined">Joined (Self-Tracked)</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Content Ready">Content Ready</option>
                        <option value="Published">Published</option>
                        <option value="Submitted">Submitted (Self-Tracked)</option>
                        <option value="Completed">Completed (Self-Tracked)</option>
                        <option value="Withdrawn">Withdrawn</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className={
            view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3' : 'space-y-2.5'
          }
        >
          {entries.map((entry) => (
            <div
              key={entry.campaign._id}
              className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    href={`/campaigns/${entry.campaign._id}`}
                    className="text-sm font-semibold text-white hover:text-violet-300"
                  >
                    {entry.campaign.title}
                  </Link>
                  <p className="text-xs text-zinc-400">
                    {entry.campaign.brand} ·{' '}
                    {entry.campaign.deadlineDays ? `${entry.campaign.deadlineDays}d left` : 'Active'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveEntry(entry.campaign._id)}
                  className="text-zinc-500 hover:text-rose-400"
                  title="Remove from workflow"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={entry.status}
                  onChange={(e) =>
                    onUpdateStatus(entry.campaign._id, e.target.value as PersonalWorkflowStatus)
                  }
                  className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
                >
                  <option value="Interested">Interested</option>
                  <option value="Joined">Joined (Self-Tracked)</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Content Ready">Content Ready</option>
                  <option value="Submitted">Submitted (Self-Tracked)</option>
                  <option value="Completed">Completed (Self-Tracked)</option>
                </select>
                <Link
                  href={buildSafeHref(VERIFIED_ROUTES.newProject, {
                    campaignId: entry.campaign._id,
                    workspaceId,
                  })}
                  className="rounded-lg bg-violet-600/80 hover:bg-violet-500 px-2.5 py-1.5 text-xs text-white"
                >
                  Create Project
                </Link>
              </div>

              <input
                type="text"
                value={entry.notes}
                onChange={(e) => onUpdateNotes(entry.campaign._id, e.target.value)}
                placeholder="Personal tracking notes..."
                className="w-full rounded-lg bg-[#0c0e13] border border-white/10 px-3 py-1.5 text-xs text-zinc-200"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* SUBMISSIONS TAB                                                            */
/* ========================================================================== */

interface SubmissionsTabViewProps {
  submissions: SubmissionRecord[];
  localDrafts: SubmissionRecord[];
  campaigns: CampaignRecord[];
  projects: ProjectOption[];
  loading: boolean;
  error: string | null;
  onRefresh: () => Promise<void>;
  onAddLocalDraft: (draft: SubmissionRecord) => void;
}

export function SubmissionsTabView({
  submissions,
  localDrafts,
  campaigns,
  projects,
  loading,
  error,
  onRefresh,
  onAddLocalDraft,
}: SubmissionsTabViewProps) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [cutVersion, setCutVersion] = useState('v1.0');
  const [payoutAmount, setPayoutAmount] = useState('$100.00');
  const [notes, setNotes] = useState('');
  const [submitErr, setSubmitErr] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const allRows = useMemo(() => [...localDrafts, ...submissions], [localDrafts, submissions]);

  const counts = useMemo(() => {
    return {
      draft: localDrafts.length,
      pending: submissions.filter((s) => s.status === 'pending_review').length,
      approved: submissions.filter((s) => s.status === 'approved').length,
      rejected: submissions.filter((s) => s.status === 'rejected').length,
    };
  }, [localDrafts, submissions]);

  const filtered = allRows.filter((s) => {
    if (statusFilter === 'draft') return Boolean(s.isLocalDraft);
    if (statusFilter !== 'all') return s.status === statusFilter && !s.isLocalDraft;
    return true;
  });

  const handleSubmit = async (asLocalDraft: boolean) => {
    setSubmitErr(null);
    setSubmitOk(null);
    const camp = campaigns.find((c) => c._id === selectedCampaignId);
    const proj = projects.find((p) => p._id === selectedProjectId);
    const resolvedProjectTitle = projectTitle.trim() || proj?.title || proj?.name || '';

    if (resolvedProjectTitle.length < 2) {
      setSubmitErr('Project or video title is required.');
      return;
    }
    try {
      const u = new URL(videoUrl.trim());
      if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error();
    } catch {
      setSubmitErr('Please enter a valid published video URL (https://...).');
      return;
    }

    if (asLocalDraft) {
      onAddLocalDraft({
        _id: `draft-${Date.now()}`,
        projectId: selectedProjectId || undefined,
        projectTitle: resolvedProjectTitle,
        campaignId: selectedCampaignId || undefined,
        campaignTitle: camp?.title || 'Manual Campaign Draft',
        videoUrl: videoUrl.trim(),
        cutVersion: cutVersion.trim() || 'v1.0',
        notes: notes.trim(),
        payoutAmount: payoutAmount.trim() || '$0.00',
        status: 'draft',
        createdAt: new Date().toISOString(),
        isLocalDraft: true,
      });
      setSubmitOk('Saved as a session-only local submission draft.');
      setProjectTitle('');
      setVideoUrl('');
      setNotes('');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: selectedProjectId || undefined,
          projectTitle: resolvedProjectTitle,
          campaignId: selectedCampaignId || undefined,
          campaignTitle: camp?.title || 'Direct Brand Submission',
          videoUrl: videoUrl.trim(),
          cutVersion: cutVersion.trim() || 'v1.0',
          notes: notes.trim(),
          payoutAmount: payoutAmount.trim() || '$0.00',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitErr(json?.error || `Submission failed (${res.status}).`);
      } else {
        setSubmitOk(
          'Internal Clipflow submission record created. Note: this does not submit to external platforms like Whop.',
        );
        setProjectTitle('');
        setVideoUrl('');
        setNotes('');
        await onRefresh();
      }
    } catch {
      setSubmitErr('Network error creating internal submission.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2 text-xs text-amber-200">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          <strong>Internal Submission Tracking:</strong> <code>/api/submissions</code> creates internal Clipflow tracking records (initially <code>pending_review</code>). It does not submit content to external platforms or grant official external approval.
        </span>
      </div>

      {/* Clickable Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(
          [
            { id: 'draft', label: 'Local Drafts', val: counts.draft },
            { id: 'pending_review', label: 'Pending Review', val: counts.pending },
            { id: 'approved', label: 'Internally Approved', val: counts.approved },
            { id: 'rejected', label: 'Rejected', val: counts.rejected },
          ] as const
        ).map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => setStatusFilter((prev) => (prev === card.id ? 'all' : card.id))}
            className={`text-left rounded-xl border p-3.5 transition ${
              statusFilter === card.id
                ? 'border-violet-500 bg-violet-500/15'
                : 'border-white/10 bg-[#121215] hover:border-white/25'
            }`}
          >
            <div className="text-[11px] text-zinc-400">{card.label}</div>
            <div className="text-xl font-bold text-white mt-1">{card.val}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Create Submission Form */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 h-fit">
          <h3 className="text-sm font-semibold text-white">Log Campaign Submission</h3>

          {submitErr && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitErr}</span>
            </div>
          )}
          {submitOk && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{submitOk}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Campaign</label>
            <select
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="">Select campaign (optional)</option>
              {campaigns.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title} ({c.brand})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Linked Project (Optional)</label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="">None</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title || p.name || p._id}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Submission / Video Title *</label>
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              placeholder="e.g., AI Hook Short v1"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Published Video URL *</label>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://tiktok.com/@.../video/..."
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Cut Version</label>
              <input
                type="text"
                value={cutVersion}
                onChange={(e) => setCutVersion(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Reported Reward (Unverified)
              </label>
              <input
                type="text"
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit(false)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-3 py-2 text-xs font-semibold text-white"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Saving...' : 'Save Internal Record'}
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className="rounded-lg border border-white/15 bg-[#1a1b21] hover:bg-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              Save Local Draft
            </button>
          </div>
        </div>

        {/* Submission List */}
        <div className="lg:col-span-7 space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          {loading ? (
            <div className="rounded-xl border border-white/10 bg-[#121215] p-8 text-center text-xs text-zinc-400">
              Loading submissions...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
              <Clock className="w-7 h-7 text-zinc-500 mx-auto" />
              <p className="text-sm font-medium text-zinc-200">No submissions recorded</p>
              <p className="text-xs text-zinc-500">
                Log a submission on the left or save a local draft.
              </p>
            </div>
          ) : (
            filtered.map((s) => (
              <div
                key={s._id}
                className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-white">{s.projectTitle}</h4>
                    <p className="text-xs text-zinc-400">
                      {s.campaignTitle} · {s.cutVersion}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] uppercase px-2 py-0.5 rounded border ${
                      s.isLocalDraft
                        ? 'bg-zinc-700/40 text-zinc-300 border-white/10'
                        : s.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : s.status === 'rejected'
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {s.isLocalDraft ? 'Local Draft' : `Internal: ${s.status}`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 pt-1 border-t border-white/10">
                  <span>Reported: {s.payoutAmount} (unverified)</span>
                  <div className="flex items-center gap-3">
                    {s.campaignId && (
                      <Link href={`/campaigns/${s.campaignId}`} className="text-violet-300">
                        Campaign
                      </Link>
                    )}
                    <a
                      href={s.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-zinc-200 hover:text-white"
                    >
                      Video <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* EARNINGS TAB (DERIVED FROM /api/earnings WITH HONEST LABELS)               */
/* ========================================================================== */

interface EarningsTabViewProps {
  earnings: EarningsSummaryResponse | null;
  loading: boolean;
  error: string | null;
}

export function EarningsTabView({ earnings, loading, error }: EarningsTabViewProps) {
  const summary = earnings?.summary;
  const transactions = earnings?.transactions || [];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-200">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Earnings Data Notice:</strong> Amounts from <code>/api/earnings</code> reflect user-reported Clipflow <code>Submission</code> records (<code>approved</code> vs <code>pending_review</code>), not verified external bank payouts.
          </span>
        </div>
        <Link
          href={VERIFIED_ROUTES.earnings}
          className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white shrink-0"
        >
          Open Finance &amp; Earnings →
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4">
          <div className="text-xs text-zinc-400">Internally Approved (Reported)</div>
          <div className="text-2xl font-bold text-emerald-300 mt-1">
            {loading ? '—' : summary ? formatCurrency(summary.availableBalance) : 'Unavailable'}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">
            {summary ? `${summary.approvedCount} approved internal submissions` : 'Requires auth'}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121215] p-4">
          <div className="text-xs text-zinc-400">Pending Internal Review</div>
          <div className="text-2xl font-bold text-amber-300 mt-1">
            {loading ? '—' : summary ? formatCurrency(summary.lockedEscrow) : 'Unavailable'}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">
            {summary ? `${summary.pendingCount} pending internal submissions` : 'Requires auth'}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121215] p-4">
          <div className="text-xs text-zinc-400">Externally Verified Payouts</div>
          <div className="text-2xl font-bold text-zinc-400 mt-1">Unavailable</div>
          <p className="text-[11px] text-zinc-500 mt-1">External payout sync pending</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121215] p-4">
          <div className="text-xs text-zinc-400">Total Tracked Submissions</div>
          <div className="text-2xl font-bold text-white mt-1">
            {loading ? '—' : summary ? summary.totalSubmissions : 'Unavailable'}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Across internal records</p>
        </div>
      </div>

      {/* Chart or Empty State */}
      {transactions.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-8 text-center space-y-2">
          <BarChart3 className="w-6 h-6 text-zinc-500 mx-auto" />
          <p className="text-xs font-medium text-zinc-300">No earnings chart data available</p>
          <p className="text-[11px] text-zinc-500">
            Charts render only when submission earnings records exist.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-[#121215] overflow-hidden">
          <div className="p-4 border-b border-white/10 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-violet-400" />
            <h3 className="text-sm font-semibold text-white">Reported Submission Ledger</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-500 bg-[#0c0e13]">
                  <th className="py-2.5 px-4 font-medium">Campaign</th>
                  <th className="py-2.5 px-4 font-medium">Submission</th>
                  <th className="py-2.5 px-4 font-medium">Reported Amount</th>
                  <th className="py-2.5 px-4 font-medium">Internal Status</th>
                  <th className="py-2.5 px-4 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {transactions.map((tx) => (
                  <tr key={tx._id}>
                    <td className="py-2.5 px-4 text-white font-medium">{tx.campaignTitle}</td>
                    <td className="py-2.5 px-4 text-zinc-300">
                      {tx.projectTitle} ({tx.cutVersion})
                    </td>
                    <td className="py-2.5 px-4 text-zinc-200 font-mono">{tx.amountFormatted}</td>
                    <td className="py-2.5 px-4 text-zinc-400">{tx.status}</td>
                    <td className="py-2.5 px-4 text-zinc-500">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
