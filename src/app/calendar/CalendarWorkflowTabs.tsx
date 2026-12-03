'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Plus,
  Info,
  Kanban,
  List,
  Edit3,
  CopyPlus,
  Download,
  CheckSquare,
  Square,
  Bell,
} from 'lucide-react';
import {
  type LocalPostItem,
  type PlannerItem,
  type PlannerStatus,
  type PlanningReminder,
  type ApiDeadlineMilestone,
  type PublishingPlatformId,
  PLATFORM_CAPABILITIES,
  addDaysToDateKey,
} from './calendarConstants';

/* ========================================================================== */
/* 1. PUBLISHING QUEUE                                                        */
/* ========================================================================== */

interface PublishingQueueViewProps {
  posts: LocalPostItem[];
  todayKey: string;
  onInspectPost: (post: LocalPostItem) => void;
  onEditPost: (post: LocalPostItem) => void;
  onDuplicatePost: (post: LocalPostItem) => void;
  onDeletePost: (id: string) => void;
}

export function PublishingQueueView({
  posts,
  todayKey,
  onInspectPost,
  onEditPost,
  onDuplicatePost,
  onDeletePost,
}: PublishingQueueViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const queueItems = posts.filter((p) => p.status !== 'Manually Published — User-Reported');

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 1800);
    } catch {
      // Clipboard restricted
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2 text-xs text-amber-200">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          <strong>Persisted Publishing Queue — Automated OAuth Publishing Pending:</strong> No server-side publishing worker is active. Past-due items show <strong>Action Required</strong> and are never auto-marked as published.
        </span>
      </div>

      {queueItems.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
          <Clock className="w-7 h-7 text-zinc-500 mx-auto" />
          <p className="text-sm font-medium text-zinc-200">No items in your publishing queue</p>
          <p className="text-xs text-zinc-500">
            Use &ldquo;Create Post&rdquo; or &ldquo;Bulk Schedule&rdquo; to prepare upcoming posts.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-[#121215] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#0c0e13] text-zinc-500">
                <th className="py-2.5 px-4 font-medium">Title &amp; Source</th>
                <th className="py-2.5 px-4 font-medium">Platform</th>
                <th className="py-2.5 px-4 font-medium">Target Schedule</th>
                <th className="py-2.5 px-4 font-medium">Local Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {queueItems.map((post) => {
                const isOverdue = post.scheduledDate < todayKey && post.status !== 'Cancelled';
                const cap = PLATFORM_CAPABILITIES.find((c) => c.id === post.platform);
                return (
                  <tr key={post.id}>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => onInspectPost(post)}
                        className="font-semibold text-white hover:text-violet-300 text-left"
                      >
                        {post.title}
                      </button>
                      <div className="text-[11px] text-zinc-500">
                        {post.projectTitle || post.campaignTitle || post.productTitle || 'Local Draft'}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-zinc-300">
                      <div>{post.platform}</div>
                      {post.socialAccountName && (
                        <div className="text-[11px] text-zinc-500">{post.socialAccountName}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-zinc-300">
                      {post.scheduledDate} {post.scheduledTime}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`text-[10px] uppercase px-2 py-0.5 rounded border ${
                          isOverdue
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            : 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                        }`}
                      >
                        {isOverdue ? 'Action Required' : post.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(post.id, `${post.caption}\n${post.hashtags}`)}
                          className="rounded border border-white/10 bg-[#0c0e13] px-2 py-1 text-[11px] text-zinc-200"
                          title="Copy caption & hashtags"
                        >
                          {copiedId === post.id ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditPost(post)}
                          className="text-zinc-300 hover:text-white"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicatePost(post)}
                          className="text-zinc-300 hover:text-white"
                          title="Duplicate"
                        >
                          <CopyPlus className="w-3.5 h-3.5" />
                        </button>
                        {cap && (
                          <a
                            href={cap.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-violet-300 hover:text-violet-200"
                            title="Open platform to publish manually"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeletePost(post.id)}
                          className="text-zinc-500 hover:text-rose-400"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 2. CONTENT PLANNER                                                         */
/* ========================================================================== */

interface ContentPlannerViewProps {
  items: PlannerItem[];
  todayKey: string;
  onAddItem: (item: PlannerItem) => void;
  onUpdateStatus: (id: string, status: PlannerStatus) => void;
  onDeleteItem: (id: string) => void;
}

export function ContentPlannerView({
  items,
  todayKey,
  onAddItem,
  onUpdateStatus,
  onDeleteItem,
}: ContentPlannerViewProps) {
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<PublishingPlatformId>('Instagram Reels');
  const [targetDate, setTargetDate] = useState(todayKey);
  const [weeklyGoal, setWeeklyGoal] = useState('5');

  const columns: Array<{ label: string; statuses: PlannerStatus[] }> = [
    { label: 'Ideas & Research', statuses: ['Idea', 'Researching'] },
    { label: 'Scripting & Production', statuses: ['Script Ready', 'In Production', 'Editing'] },
    { label: 'Ready & Planned', statuses: ['Ready for Export', 'Ready to Publish', 'Planned'] },
    { label: 'Published (Self-Tracked)', statuses: ['Published'] },
  ];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddItem({
      id: `plan-${Date.now()}`,
      title: title.trim(),
      category: 'Creator Content',
      format: 'Short-form',
      platform,
      targetDate,
      status: 'Idea',
      priority: 'Medium',
    });
    setTitle('');
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-200">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Personal Content Planner (Persisted to Account):</strong> Track ideas through production. Personal statuses are distinct from verified platform publishing.
          </span>
        </div>

        <div className="inline-flex rounded-lg border border-white/10 bg-[#121215] p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setView('kanban')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium ${
              view === 'kanban' ? 'bg-violet-600 text-white' : 'text-zinc-400'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" />
            Kanban
          </button>
          <button
            type="button"
            onClick={() => setView('list')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium ${
              view === 'list' ? 'bg-violet-600 text-white' : 'text-zinc-400'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            List
          </button>
        </div>
      </div>

      {/* Quick Add + Personal Target */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <form onSubmit={handleAdd} className="flex flex-1 flex-wrap gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="New content idea or planned video..."
            className="flex-1 min-w-[200px] rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-xs text-white"
          />
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as PublishingPlatformId)}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
          >
            {PLATFORM_CAPABILITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Idea
          </button>
        </form>

        <div className="flex items-center gap-2 text-xs text-zinc-300">
          <span className="text-zinc-500">Weekly Target (Session):</span>
          <input
            type="number"
            min="1"
            value={weeklyGoal}
            onChange={(e) => setWeeklyGoal(e.target.value)}
            className="w-14 rounded bg-[#1a1b21] border border-white/10 px-2 py-1 text-xs text-white"
          />
          <span className="text-zinc-400">
            ({items.length}/{Math.max(1, Number(weeklyGoal) || 1)} planned)
          </span>
        </div>
      </div>

      {view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {columns.map((col) => {
            const colItems = items.filter((i) => col.statuses.includes(i.status));
            return (
              <div
                key={col.label}
                className="rounded-xl border border-white/10 bg-[#121215] p-3 space-y-2.5 min-h-[220px]"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-semibold text-white">{col.label}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                    {colItems.length}
                  </span>
                </div>
                {colItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{item.title}</span>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      {item.platform} · {item.targetDate}
                    </p>
                    <select
                      value={item.status}
                      onChange={(e) => onUpdateStatus(item.id, e.target.value as PlannerStatus)}
                      className="w-full rounded bg-[#1a1b21] border border-white/10 px-2 py-1 text-[10px] text-zinc-200"
                    >
                      <option value="Idea">Idea</option>
                      <option value="Researching">Researching</option>
                      <option value="Script Ready">Script Ready</option>
                      <option value="In Production">In Production</option>
                      <option value="Editing">Editing</option>
                      <option value="Ready for Export">Ready for Export</option>
                      <option value="Ready to Publish">Ready to Publish</option>
                      <option value="Planned">Planned</option>
                      <option value="Published">Published</option>
                    </select>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-white/10 bg-[#121215] p-3 flex items-center justify-between gap-3"
            >
              <div>
                <div className="text-xs font-semibold text-white">{item.title}</div>
                <div className="text-[11px] text-zinc-400">
                  {item.platform} · Target: {item.targetDate}
                </div>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                {item.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 3. DRAFTS MANAGER (WITH JSON EXPORT)                                       */
/* ========================================================================== */

interface DraftsManagerViewProps {
  posts: LocalPostItem[];
  onEditPost: (post: LocalPostItem) => void;
  onDuplicatePost: (post: LocalPostItem) => void;
  onDeletePost: (id: string) => void;
}

export function DraftsManagerView({
  posts,
  onEditPost,
  onDuplicatePost,
  onDeletePost,
}: DraftsManagerViewProps) {
  const [exported, setExported] = useState(false);
  const drafts = posts.filter((p) => p.status !== 'Manually Published — User-Reported');

  const handleExportJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(drafts, null, 2));
      setExported(true);
      setTimeout(() => setExported(false), 1800);
    } catch {
      // Clipboard restricted
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-zinc-400">
          Persisted drafts ({drafts.length}). Export JSON anytime as a local backup.
        </p>
        {drafts.length > 0 && (
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#121215] px-3 py-1.5 text-xs text-zinc-200"
          >
            <Download className="w-3.5 h-3.5 text-violet-400" />
            {exported ? 'Copied Drafts JSON' : 'Copy Drafts JSON'}
          </button>
        )}
      </div>

      {drafts.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center text-xs text-zinc-400">
          No drafts created in this session yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {drafts.map((d) => (
            <div
              key={d.id}
              className="rounded-xl border border-white/10 bg-[#121215] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-violet-500/15 text-violet-300">
                    {d.platform}
                  </span>
                  <span className="text-[10px] text-zinc-400">{d.status}</span>
                </div>
                <h4 className="text-sm font-semibold text-white">{d.title}</h4>
                <p className="text-xs text-zinc-400 line-clamp-2">
                  {d.caption || 'No caption written yet.'}
                </p>
                <p className="text-[11px] text-zinc-500">
                  Target: {d.scheduledDate} {d.scheduledTime}
                </p>
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => onEditPost(d)}
                  className="rounded-md bg-violet-600 px-2.5 py-1 text-[11px] text-white"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicatePost(d)}
                  className="rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200"
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePost(d.id)}
                  className="ml-auto text-zinc-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 4. PUBLISHING HISTORY (USER-REPORTED ONLY)                                 */
/* ========================================================================== */

interface PublishingHistoryViewProps {
  posts: LocalPostItem[];
  onDuplicatePost: (post: LocalPostItem) => void;
}

export function PublishingHistoryView({ posts, onDuplicatePost }: PublishingHistoryViewProps) {
  const published = posts.filter((p) => p.status === 'Manually Published — User-Reported');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Manually Reported Posts</div>
          <div className="text-xl font-bold text-white mt-1">{published.length}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Platform-Verified Posts</div>
          <div className="text-xl font-bold text-zinc-400 mt-1">Unavailable</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Reported Views</div>
          <div className="text-xl font-bold text-zinc-400 mt-1">Unavailable</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Analytics Integration</div>
          <div className="text-sm font-semibold text-amber-300 mt-2">Integration Pending</div>
        </div>
      </div>

      {published.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center text-xs text-zinc-400">
          No manually published posts recorded in this session yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {published.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-white/10 bg-[#121215] p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                    User-Reported
                  </span>
                  <span className="text-xs text-zinc-400">{p.platform}</span>
                </div>
                <h4 className="text-sm font-semibold text-white mt-1">{p.title}</h4>
              </div>

              <div className="flex items-center gap-2">
                {p.publishedUrl && (
                  <a
                    href={p.publishedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0c0e13] px-3 py-1.5 text-xs text-violet-300"
                  >
                    Open Post <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onDuplicatePost(p)}
                  className="rounded-lg border border-white/15 bg-[#0c0e13] px-3 py-1.5 text-xs text-zinc-200"
                >
                  Duplicate as Draft
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 5. DEADLINES, REMINDERS & BEST POSTING TIME PREFERENCES                    */
/* ========================================================================== */

interface DeadlinesAndRemindersViewProps {
  milestones: ApiDeadlineMilestone[];
  reminders: PlanningReminder[];
  todayKey: string;
  preferredTimes: string[];
  onAddReminder: (r: PlanningReminder) => void;
  onToggleReminder: (id: string) => void;
  onAddPreferredTime: (t: string) => void;
}

export function DeadlinesAndRemindersView({
  milestones,
  reminders,
  todayKey,
  preferredTimes,
  onAddReminder,
  onToggleReminder,
  onAddPreferredTime,
}: DeadlinesAndRemindersViewProps) {
  const [remTitle, setRemTitle] = useState('');
  const [remDate, setRemDate] = useState(todayKey);
  const [newTime, setNewTime] = useState('19:00');
  const tomorrowKey = addDaysToDateKey(todayKey, 1);

  const grouped = useMemo(() => {
    const overdue = reminders.filter((r) => !r.completed && r.dueDate < todayKey);
    const today = reminders.filter((r) => !r.completed && r.dueDate === todayKey);
    const tomorrow = reminders.filter((r) => !r.completed && r.dueDate === tomorrowKey);
    const upcoming = reminders.filter((r) => !r.completed && r.dueDate > tomorrowKey);
    const completed = reminders.filter((r) => r.completed);
    return { overdue, today, tomorrow, upcoming, completed };
  }, [reminders, todayKey, tomorrowKey]);

  return (
    <div className="space-y-5">
      {/* Existing /api/calendar Deadlines */}
      <section className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Campaign &amp; Project Deadlines (/api/calendar) ({milestones.length})
          </h3>
        </div>
        {milestones.length === 0 ? (
          <p className="text-xs text-zinc-500">No active project or campaign deadlines returned.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {milestones.map((m) => (
              <Link
                key={m.id}
                href={m.href}
                className="rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 p-3 flex items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                    {m.kind}
                  </span>
                  <div className="text-xs font-semibold text-white mt-1">{m.title}</div>
                  <div className="text-[11px] text-zinc-400">{m.subtitle}</div>
                </div>
                <span className="text-xs font-mono text-amber-300 shrink-0">{m.daysLeft}d left</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Planning-Only Reminders */}
        <section className="lg:col-span-7 rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-violet-400" />
              Personal Reminders (Planning-Only)
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
              No Push Notifications
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!remTitle.trim()) return;
              onAddReminder({
                id: `rem-${Date.now()}`,
                title: remTitle.trim(),
                dueDate: remDate,
                dueTime: '09:00',
                module: 'Personal',
                priority: 'Medium',
                completed: false,
              });
              setRemTitle('');
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="Add planning reminder..."
              className="flex-1 min-w-[180px] rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-xs text-white"
            />
            <input
              type="date"
              value={remDate}
              onChange={(e) => setRemDate(e.target.value)}
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white"
            >
              Add
            </button>
          </form>

          <div className="space-y-2 text-xs">
            {[
              { label: 'Overdue', list: grouped.overdue },
              { label: 'Due Today', list: grouped.today },
              { label: 'Tomorrow', list: grouped.tomorrow },
              { label: 'Upcoming', list: grouped.upcoming },
              { label: 'Completed', list: grouped.completed },
            ].map((sec) =>
              sec.list.length > 0 ? (
                <div key={sec.label} className="space-y-1">
                  <div className="text-[11px] font-semibold text-zinc-400">{sec.label}</div>
                  {sec.list.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onToggleReminder(r.id)}
                      className="w-full text-left flex items-center justify-between rounded-lg border border-white/10 bg-[#0c0e13] px-3 py-2"
                    >
                      <span className="flex items-center gap-2 text-zinc-200">
                        {r.completed ? (
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-zinc-500" />
                        )}
                        <span className={r.completed ? 'line-through text-zinc-500' : ''}>
                          {r.title}
                        </span>
                      </span>
                      <span className="text-[11px] font-mono text-zinc-500">{r.dueDate}</span>
                    </button>
                  ))}
                </div>
              ) : null,
            )}
          </div>
        </section>

        {/* Best Posting Time (Analytics Integration Pending + Personal Preferences) */}
        <section className="lg:col-span-5 rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Best Posting Times</h3>
            <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Analytics Integration Pending
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            Historical audience activity heatmaps are unavailable. Configure your personal preferred posting slots below:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {preferredTimes.map((t) => (
              <span
                key={t}
                className="rounded-md border border-violet-500/30 bg-violet-500/15 px-2.5 py-1 text-xs font-mono text-violet-200"
              >
                {t} (Personal)
              </span>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => onAddPreferredTime(newTime)}
              className="rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
            >
              + Add Preferred Time
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
