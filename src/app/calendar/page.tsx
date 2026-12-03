'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  Plus,
  CalendarPlus,
  Users,
  RefreshCw,
  Layers,
  Search,
  RotateCcw,
  AlertCircle,
  Clock,
  ListChecks,
  FileText,
  History,
  Bell,
} from 'lucide-react';
import CalendarGridViews, { type UnifiedCalendarEvent } from './CalendarGridViews';
import PostComposerModal from './PostComposerModal';
import BulkScheduleModal from './BulkScheduleModal';
import EventDetailDrawer from './EventDetailDrawer';
import {
  PublishingQueueView,
  ContentPlannerView,
  DraftsManagerView,
  PublishingHistoryView,
  DeadlinesAndRemindersView,
} from './CalendarWorkflowTabs';
import {
  type CalendarTab,
  type CalendarViewMode,
  type ApiDeadlineMilestone,
  type SocialChannelRecord,
  type LocalPostItem,
  type PlannerItem,
  type PlanningReminder,
  type WorkspaceOption,
  type ProjectOption,
  type AssetOption,
  type CampaignOption,
  PLATFORM_CAPABILITIES,
  VERIFIED_ROUTES,
  formatDateKeyInTimezone,
} from './calendarConstants';

export default function CalendarAndPublishPage() {
  const [activeTab, setActiveTab] = useState<CalendarTab>('calendar');
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [timezone, setTimezone] = useState<string>(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  });
  const [anchorDateKey, setAnchorDateKey] = useState<string>(() =>
    formatDateKeyInTimezone(new Date(), 'UTC'),
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showDeadlines, setShowDeadlines] = useState(true);

  // Loaded Backend Data
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [workspaceId, setWorkspaceId] = useState('');
  const [milestones, setMilestones] = useState<ApiDeadlineMilestone[]>([]);
  const [channels, setChannels] = useState<SocialChannelRecord[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [assets, setAssets] = useState<AssetOption[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Persisted Calendar State across all 6 tabs
  const [localPosts, setLocalPosts] = useState<LocalPostItem[]>([]);
  const [plannerItems, setPlannerItems] = useState<PlannerItem[]>([]);
  const [reminders, setReminders] = useState<PlanningReminder[]>([]);
  const [preferredTimes, setPreferredTimes] = useState<string[]>(['18:00', '20:30']);

  // Modals & Drawers
  const [showComposer, setShowComposer] = useState(false);
  const [composerInitialDate, setComposerInitialDate] = useState(() =>
    formatDateKeyInTimezone(new Date(), 'UTC'),
  );
  const [editingPost, setEditingPost] = useState<LocalPostItem | null>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<UnifiedCalendarEvent | null>(null);

  const todayKey = formatDateKeyInTimezone(new Date(), timezone);

  const loadCalendarData = useCallback(async (wsId: string) => {
    setLoading(true);
    setLoadError(null);
    const qs = wsId ? `?workspaceId=${encodeURIComponent(wsId)}` : '';
    const postQs = wsId ? `?limit=100&workspaceId=${encodeURIComponent(wsId)}` : '?limit=100';
    try {
      const [calRes, chanRes, projRes, assetRes, campRes, postsRes, plansRes, remRes] =
        await Promise.all([
          fetch('/api/calendar', { cache: 'no-store' }).catch(() => null),
          fetch('/api/channels', { cache: 'no-store' }).catch(() => null),
          fetch(`/api/projects${qs}`, { cache: 'no-store' }).catch(() => null),
          fetch(`/api/assets${qs}`, { cache: 'no-store' }).catch(() => null),
          fetch('/api/campaigns', { cache: 'no-store' }).catch(() => null),
          fetch(`/api/calendar/posts${postQs}`, { cache: 'no-store' }).catch(() => null),
          fetch(`/api/calendar/plans${qs}`, { cache: 'no-store' }).catch(() => null),
          fetch(`/api/calendar/reminders${qs}`, { cache: 'no-store' }).catch(() => null),
        ]);

      if (calRes && calRes.ok) {
        const cj = await calRes.json().catch(() => ({}));
        setMilestones(Array.isArray(cj.data) ? cj.data : []);
      } else if (calRes && calRes.status >= 500) {
        setLoadError(`Calendar deadlines unavailable (${calRes.status}).`);
      }

      if (postsRes && postsRes.ok) {
        const pj = await postsRes.json().catch(() => ({}));
        setLocalPosts(Array.isArray(pj.data) ? pj.data : []);
      } else if (postsRes && postsRes.status >= 400 && postsRes.status !== 401) {
        setLoadError(`Failed to load scheduled posts (HTTP ${postsRes.status}).`);
      }

      if (plansRes && plansRes.ok) {
        const plj = await plansRes.json().catch(() => ({}));
        setPlannerItems(Array.isArray(plj.data) ? plj.data : []);
      }

      if (remRes && remRes.ok) {
        const rj = await remRes.json().catch(() => ({}));
        setReminders(Array.isArray(rj.data) ? rj.data : []);
      }

      if (chanRes && chanRes.ok) {
        const chj = await chanRes.json().catch(() => ({}));
        setChannels(Array.isArray(chj.data) ? chj.data : []);
      }
      if (projRes && projRes.ok) {
        const pj = await projRes.json().catch(() => ({}));
        setProjects(Array.isArray(pj.data) ? pj.data : Array.isArray(pj) ? pj : []);
      }
      if (assetRes && assetRes.ok) {
        const aj = await assetRes.json().catch(() => ({}));
        setAssets(Array.isArray(aj.data) ? aj.data : []);
      }
      if (campRes && campRes.ok) {
        const cpj = await campRes.json().catch(() => ({}));
        setCampaigns(Array.isArray(cpj.data) ? cpj.data : []);
      }
    } finally {
      setLoading(false);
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
        const tzToday = formatDateKeyInTimezone(new Date(), timezone);
        setAnchorDateKey(tzToday);
        setComposerInitialDate(tzToday);
        await loadCalendarData(firstWs);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadCalendarData, timezone]);

  // Unified Events for Calendar Views
  const unifiedEvents = useMemo<UnifiedCalendarEvent[]>(() => {
    const postEvents: UnifiedCalendarEvent[] = localPosts
      .filter((p) => {
        if (platformFilter !== 'All' && p.platform !== platformFilter) return false;
        if (statusFilter !== 'All' && p.status !== statusFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const hay = [p.title, p.caption, p.projectTitle, p.campaignTitle, p.platform]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((p) => ({
        id: p.id,
        sourceKind: 'local_post',
        title: p.title,
        dateKey: p.scheduledDate,
        timeLabel: p.scheduledTime,
        platformOrKind: p.platform,
        statusLabel: p.status,
        isDraggable: p.status !== 'Manually Published — User-Reported',
        isPublished: p.status === 'Manually Published — User-Reported',
        localPost: p,
      }));

    const apiEvents: UnifiedCalendarEvent[] = showDeadlines
      ? milestones
          .filter((m) => {
            if (platformFilter !== 'All' || statusFilter !== 'All') return false;
            if (searchQuery.trim()) {
              const q = searchQuery.toLowerCase();
              return (
                m.title.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q)
              );
            }
            return true;
          })
          .map((m) => ({
            id: `api-${m.kind}-${m.id}`,
            sourceKind: 'api_deadline',
            title: m.title,
            dateKey: formatDateKeyInTimezone(new Date(m.dueDate), timezone),
            timeLabel: 'Deadline',
            platformOrKind: m.kind === 'campaign' ? 'Campaign Deadline' : 'Project Deadline',
            statusLabel: `${m.daysLeft}d left`,
            isDraggable: false,
            isPublished: false,
            urgency: m.urgency,
            apiMilestone: m,
          }))
      : [];

    return [...postEvents, ...apiEvents];
  }, [localPosts, milestones, showDeadlines, platformFilter, statusFilter, searchQuery, timezone]);

  // KPI Counts
  const draftCount = localPosts.filter((p) => p.status === 'Draft').length;
  const plannedCount = localPosts.filter(
    (p) => p.status === 'Planned' || p.status === 'Ready for Review',
  ).length;
  const publishedCount = localPosts.filter(
    (p) => p.status === 'Manually Published — User-Reported',
  ).length;
  const readyCount = localPosts.filter((p) => p.status === 'Ready for Manual Publishing').length;
  const overdueCount = localPosts.filter(
    (p) =>
      p.status !== 'Manually Published — User-Reported' &&
      p.status !== 'Cancelled' &&
      p.scheduledDate < todayKey,
  ).length;

  const toPostApiPayload = (p: LocalPostItem) => ({
    workspaceId: p.workspaceId || workspaceId || undefined,
    title: p.title,
    platform: p.platform,
    socialAccountId: p.socialAccountId || undefined,
    socialAccountName: p.socialAccountName || '',
    contentSourceType: p.contentSourceType,
    projectId: p.projectId || undefined,
    projectTitle: p.projectTitle || '',
    campaignId: p.campaignId || undefined,
    campaignTitle: p.campaignTitle || '',
    productId: p.productId || undefined,
    productTitle: p.productTitle || '',
    affiliateLink: p.affiliateLink || '',
    assetId: p.assetId || undefined,
    mediaUrl: p.mediaUrl || '',
    mediaType: p.mediaType || 'none',
    aspectRatio: p.aspectRatio || '',
    caption: p.caption || '',
    description: p.description || '',
    hashtags: p.hashtags || '',
    mentions: p.mentions || '',
    cta: p.cta || '',
    disclosure: p.disclosure || '',
    aiDisclosure: Boolean(p.aiDisclosure),
    scheduledDate: p.scheduledDate,
    scheduledTime: p.scheduledTime,
    timezone: p.timezone || timezone || 'UTC',
    status: p.status,
    priority: p.priority,
    notes: p.notes || '',
    publishedUrl: p.publishedUrl || '',
    publishedAt: p.publishedAt || null,
    overrides: p.overrides || [],
  });

  const handleSavePosts = async (posts: LocalPostItem[]) => {
    setActionMsg(null);
    const isEditingExisting = Boolean(editingPost && posts.length === 1 && posts[0].id === editingPost.id);
    if (isEditingExisting) {
      const target = posts[0];
      const res = await fetch(`/api/calendar/posts/${encodeURIComponent(target.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toPostApiPayload(target)),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data) {
        setLocalPosts((prev) => prev.map((x) => (x.id === target.id ? json.data : x)));
        setActionMsg({ type: 'ok', text: `Updated "${json.data.title}".` });
      } else {
        setActionMsg({ type: 'err', text: json.error || 'Failed to update scheduled post.' });
      }
      return;
    }

    const body =
      posts.length > 1
        ? { items: posts.map(toPostApiPayload) }
        : toPostApiPayload(posts[0]);
    const res = await fetch('/api/calendar/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      const createdList: LocalPostItem[] = Array.isArray(json.data) ? json.data : [json.data];
      setLocalPosts((prev) => [...createdList, ...prev]);
      setActionMsg({
        type: 'ok',
        text: `Saved ${createdList.length} post${createdList.length > 1 ? 's' : ''} to calendar.`,
      });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to save scheduled post.' });
    }
  };

  const handleBulkAddPosts = async (created: LocalPostItem[]) => {
    if (created.length === 0) return;
    const res = await fetch('/api/calendar/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: created.map(toPostApiPayload) }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(json.data)) {
      setLocalPosts((prev) => [...json.data, ...prev]);
      setActionMsg({ type: 'ok', text: `Bulk scheduled ${json.data.length} posts to MongoDB.` });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Bulk schedule failed.' });
    }
  };

  const handleDuplicatePost = async (post: LocalPostItem) => {
    const copyPayload = toPostApiPayload({
      ...post,
      title: `${post.title} (Copy)`.slice(0, 200),
      status: 'Draft',
      publishedUrl: '',
      publishedAt: '',
    });
    const res = await fetch('/api/calendar/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(copyPayload),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setLocalPosts((prev) => [json.data, ...prev]);
      setActionMsg({ type: 'ok', text: `Duplicated "${post.title}" as Draft.` });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to duplicate post.' });
    }
  };

  const handleReschedulePost = async (postId: string, newDate: string, newTime?: string) => {
    const existing = localPosts.find((p) => p.id === postId);
    if (!existing || existing.status === 'Manually Published — User-Reported') return;
    const res = await fetch(`/api/calendar/posts/${encodeURIComponent(postId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scheduledDate: newDate,
        ...(newTime ? { scheduledTime: newTime } : {}),
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setLocalPosts((prev) => prev.map((p) => (p.id === postId ? json.data : p)));
      setActionMsg({ type: 'ok', text: `Rescheduled to ${newDate}.` });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to reschedule post.' });
    }
  };

  const handleMarkManuallyPublished = async (postId: string, publishedUrl: string) => {
    const res = await fetch(`/api/calendar/posts/${encodeURIComponent(postId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Manually Published — User-Reported',
        publishedUrl,
        publishedAt: new Date().toISOString(),
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setLocalPosts((prev) => prev.map((p) => (p.id === postId ? json.data : p)));
      setSelectedEvent(null);
      setActionMsg({ type: 'ok', text: 'Marked as Manually Published (User-Reported).' });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to update post status.' });
    }
  };

  const handleDeleteOrCancelPost = async (postId: string) => {
    const res = await fetch(`/api/calendar/posts/${encodeURIComponent(postId)}?mode=hard`, {
      method: 'DELETE',
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setLocalPosts((prev) => prev.filter((p) => p.id !== postId));
      setActionMsg({ type: 'ok', text: 'Scheduled post removed.' });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to remove post.' });
    }
  };

  const handleAddPlannerItem = async (item: PlannerItem) => {
    const res = await fetch('/api/calendar/plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workspaceId: item.workspaceId || workspaceId || undefined,
        title: item.title,
        category: item.category,
        format: item.format,
        platform: item.platform,
        targetDate: item.targetDate,
        status: item.status,
        priority: item.priority,
        projectId: item.projectId || undefined,
        campaignId: item.campaignId || undefined,
        productId: item.productId || undefined,
        notes: item.notes || '',
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setPlannerItems((prev) => [json.data, ...prev]);
      setActionMsg({ type: 'ok', text: `Added plan "${json.data.title}".` });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to save content plan.' });
    }
  };

  const handleUpdatePlannerStatus = async (id: string, status: PlannerItem['status']) => {
    const res = await fetch(`/api/calendar/plans/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setPlannerItems((prev) => prev.map((i) => (i.id === id ? json.data : i)));
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to update plan status.' });
    }
  };

  const handleDeletePlannerItem = async (id: string) => {
    const res = await fetch(`/api/calendar/plans/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setPlannerItems((prev) => prev.filter((i) => i.id !== id));
    } else {
      setActionMsg({ type: 'err', text: 'Failed to delete content plan.' });
    }
  };

  const handleAddReminder = async (r: PlanningReminder) => {
    const res = await fetch('/api/calendar/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workspaceId: workspaceId || undefined,
        title: r.title,
        dueDate: r.dueDate,
        dueTime: r.dueTime,
        module: r.module,
        priority: r.priority,
        completed: r.completed,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setReminders((prev) => [json.data, ...prev]);
      setActionMsg({ type: 'ok', text: 'Reminder saved.' });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to save reminder.' });
    }
  };

  const handleToggleReminder = async (id: string) => {
    const target = reminders.find((r) => r.id === id);
    if (!target) return;
    const res = await fetch(`/api/calendar/reminders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: !target.completed }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setReminders((prev) => prev.map((r) => (r.id === id ? json.data : r)));
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to update reminder.' });
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      {/* Header */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center">
            <CalendarIcon className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Calendar &amp; Publish
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Plan, schedule, publish and manage your content across platforms.
            </p>
          </div>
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
                  Promise.resolve().then(() => loadCalendarData(next));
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
            onClick={() => {
              setEditingPost(null);
              setComposerInitialDate(todayKey);
              setShowComposer(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-semibold text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Post
          </button>

          <button
            type="button"
            onClick={() => setShowBulkModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <CalendarPlus className="w-3.5 h-3.5 text-violet-400" />
            Bulk Schedule
          </button>

          <Link
            href={VERIFIED_ROUTES.channels}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <Users className="w-3.5 h-3.5 text-violet-400" />
            Social Accounts ({channels.length})
          </Link>

          <button
            type="button"
            disabled={loading}
            onClick={() => loadCalendarData(workspaceId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:bg-white/10 disabled:opacity-50 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </header>

      {loadError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* 6 Clickable Overview KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('drafts')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Draft Posts</div>
          <div className="text-xl font-bold text-white mt-1">{draftCount}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Session drafts</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('calendar')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Planned Posts</div>
          <div className="text-xl font-bold text-white mt-1">{plannedCount}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Local schedule</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Published Posts</div>
          <div className="text-xl font-bold text-emerald-300 mt-1">{publishedCount}</div>
          <div className="text-[10px] text-zinc-500 mt-1">User-reported</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('queue')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Ready to Publish</div>
          <div className="text-xl font-bold text-white mt-1">{readyCount}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Manual publishing</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('deadlines')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Upcoming Deadlines</div>
          <div className="text-xl font-bold text-amber-300 mt-1">
            {loading ? '—' : milestones.length}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">From /api/calendar</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('queue')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Action Required</div>
          <div className="text-xl font-bold text-rose-300 mt-1">{overdueCount}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Past target date</div>
        </button>
      </section>

      {/* 6 Internal Tabs */}
      <nav className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {(
          [
            { id: 'calendar', label: 'Content Calendar', icon: CalendarIcon },
            { id: 'queue', label: 'Publishing Queue', icon: Clock },
            { id: 'planner', label: 'Content Planner', icon: ListChecks },
            { id: 'drafts', label: 'Drafts', icon: FileText },
            { id: 'history', label: 'Publishing History', icon: History },
            { id: 'deadlines', label: 'Deadlines & Reminders', icon: Bell },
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

      {/* TAB 1: CONTENT CALENDAR */}
      {activeTab === 'calendar' && (
        <div className="space-y-4">
          {/* Universal Filter Bar */}
          <div className="rounded-xl border border-white/10 bg-[#121215] p-3 flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search calendar by title, caption, project, or campaign..."
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 pl-9 pr-3 py-1.5 text-xs text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Platform filter"
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
              >
                <option value="All">All Platforms</option>
                {PLATFORM_CAPABILITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}
                  </option>
                ))}
              </select>

              <select
                aria-label="Status filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
              >
                <option value="All">All Statuses</option>
                <option value="Draft">Draft</option>
                <option value="Planned">Planned</option>
                <option value="Ready for Manual Publishing">Ready for Manual Publishing</option>
                <option value="Manually Published — User-Reported">Manually Published</option>
              </select>

              <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer px-2">
                <input
                  type="checkbox"
                  checked={showDeadlines}
                  onChange={(e) => setShowDeadlines(e.target.checked)}
                  className="rounded border-zinc-500 text-violet-600"
                />
                Show API Deadlines
              </label>

              {(searchQuery || platformFilter !== 'All' || statusFilter !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPlatformFilter('All');
                    setStatusFilter('All');
                  }}
                  className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>
          </div>

          <CalendarGridViews
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            anchorDateKey={anchorDateKey}
            onAnchorDateChange={setAnchorDateKey}
            timezone={timezone}
            onTimezoneChange={setTimezone}
            events={unifiedEvents}
            onClickEmptyDate={(dateKey) => {
              setEditingPost(null);
              setComposerInitialDate(dateKey);
              setShowComposer(true);
            }}
            onSelectEvent={(ev) => setSelectedEvent(ev)}
            onRescheduleLocalPost={(id, newDate) => handleReschedulePost(id, newDate)}
          />
        </div>
      )}

      {activeTab === 'queue' && (
        <PublishingQueueView
          posts={localPosts}
          todayKey={todayKey}
          onInspectPost={(p) =>
            setSelectedEvent({
              id: p.id,
              sourceKind: 'local_post',
              title: p.title,
              dateKey: p.scheduledDate,
              timeLabel: p.scheduledTime,
              platformOrKind: p.platform,
              statusLabel: p.status,
              isDraggable: true,
              isPublished: false,
              localPost: p,
            })
          }
          onEditPost={(p) => {
            setEditingPost(p);
            setShowComposer(true);
          }}
          onDuplicatePost={handleDuplicatePost}
          onDeletePost={handleDeleteOrCancelPost}
        />
      )}

      {activeTab === 'planner' && (
        <ContentPlannerView
          items={plannerItems}
          todayKey={todayKey}
          onAddItem={handleAddPlannerItem}
          onUpdateStatus={handleUpdatePlannerStatus}
          onDeleteItem={handleDeletePlannerItem}
        />
      )}

      {activeTab === 'drafts' && (
        <DraftsManagerView
          posts={localPosts}
          onEditPost={(p) => {
            setEditingPost(p);
            setShowComposer(true);
          }}
          onDuplicatePost={handleDuplicatePost}
          onDeletePost={handleDeleteOrCancelPost}
        />
      )}

      {activeTab === 'history' && (
        <PublishingHistoryView
          posts={localPosts}
          onDuplicatePost={handleDuplicatePost}
        />
      )}

      {activeTab === 'deadlines' && (
        <DeadlinesAndRemindersView
          milestones={milestones}
          reminders={reminders}
          todayKey={todayKey}
          preferredTimes={preferredTimes}
          onAddReminder={handleAddReminder}
          onToggleReminder={handleToggleReminder}
          onAddPreferredTime={(t) =>
            setPreferredTimes((prev) => (prev.includes(t) ? prev : [...prev, t]))
          }
        />
      )}

      {actionMsg && (
        <div
          className={`fixed bottom-4 right-4 z-50 rounded-xl border px-4 py-2.5 text-xs shadow-lg flex items-center gap-3 ${
            actionMsg.type === 'ok'
              ? 'border-emerald-500/40 bg-[#121215] text-emerald-200'
              : 'border-rose-500/40 bg-[#121215] text-rose-200'
          }`}
        >
          <span>{actionMsg.text}</span>
          <button type="button" onClick={() => setActionMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Modals & Drawers */}
      <PostComposerModal
        key={`${showComposer}-${editingPost?.id || composerInitialDate}`}
        open={showComposer}
        initialDateKey={composerInitialDate}
        timezone={timezone}
        workspaceId={workspaceId}
        channels={channels}
        projects={projects}
        assets={assets}
        campaigns={campaigns}
        editingPost={editingPost}
        onClose={() => {
          setShowComposer(false);
          setEditingPost(null);
        }}
        onSavePosts={handleSavePosts}
      />

      <BulkScheduleModal
        open={showBulkModal}
        defaultDateKey={todayKey}
        timezone={timezone}
        workspaceId={workspaceId}
        projects={projects}
        existingPosts={localPosts}
        onClose={() => setShowBulkModal(false)}
        onAddPosts={handleBulkAddPosts}
      />

      <EventDetailDrawer
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onEditPost={(p) => {
          setEditingPost(p);
          setShowComposer(true);
        }}
        onDuplicatePost={handleDuplicatePost}
        onReschedulePost={(id, date, time) => handleReschedulePost(id, date, time)}
        onMarkManuallyPublished={handleMarkManuallyPublished}
        onCancelOrDeletePost={handleDeleteOrCancelPost}
      />
    </div>
  );
}
