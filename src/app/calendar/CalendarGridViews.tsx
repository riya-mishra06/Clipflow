'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  Calendar as CalendarIcon,
} from 'lucide-react';
import {
  type CalendarViewMode,
  type LocalPostItem,
  type ApiDeadlineMilestone,
  COMMON_TIMEZONES,
  addDaysToDateKey,
  getDaysInMonthUTC,
  formatDateKeyInTimezone,
} from './calendarConstants';

export interface UnifiedCalendarEvent {
  id: string;
  sourceKind: 'local_post' | 'api_deadline';
  title: string;
  dateKey: string; // YYYY-MM-DD
  timeLabel: string; // e.g. "14:00" or "All-Day Deadline"
  platformOrKind: string;
  statusLabel: string;
  isDraggable: boolean;
  isPublished: boolean;
  urgency?: 'urgent' | 'soon' | 'upcoming';
  localPost?: LocalPostItem;
  apiMilestone?: ApiDeadlineMilestone;
}

interface CalendarGridViewsProps {
  viewMode: CalendarViewMode;
  onViewModeChange: (mode: CalendarViewMode) => void;
  anchorDateKey: string; // YYYY-MM-DD
  onAnchorDateChange: (dateKey: string) => void;
  timezone: string;
  onTimezoneChange: (tz: string) => void;
  events: UnifiedCalendarEvent[];
  onClickEmptyDate: (dateKey: string) => void;
  onSelectEvent: (ev: UnifiedCalendarEvent) => void;
  onRescheduleLocalPost: (postId: string, newDateKey: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarGridViews({
  viewMode,
  onViewModeChange,
  anchorDateKey,
  onAnchorDateChange,
  timezone,
  onTimezoneChange,
  events,
  onClickEmptyDate,
  onSelectEvent,
  onRescheduleLocalPost,
}: CalendarGridViewsProps) {
  const [draggedPostId, setDraggedPostId] = useState<string | null>(null);

  const [anchorYear, anchorMonth, anchorDay] = anchorDateKey.split('-').map(Number);
  const todayKey = formatDateKeyInTimezone(new Date(), timezone);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, UnifiedCalendarEvent[]>();
    events.forEach((ev) => {
      const list = map.get(ev.dateKey) || [];
      list.push(ev);
      map.set(ev.dateKey, list);
    });
    return map;
  }, [events]);

  const navigatePeriod = (dir: -1 | 1) => {
    if (viewMode === 'month') {
      const target = new Date(Date.UTC(anchorYear, anchorMonth - 1 + dir, 1));
      const y = target.getUTCFullYear();
      const m = String(target.getUTCMonth() + 1).padStart(2, '0');
      onAnchorDateChange(`${y}-${m}-01`);
    } else if (viewMode === 'week') {
      onAnchorDateChange(addDaysToDateKey(anchorDateKey, dir * 7));
    } else {
      onAnchorDateChange(addDaysToDateKey(anchorDateKey, dir));
    }
  };

  const monthDaysGrid = useMemo(() => {
    const firstDow = new Date(Date.UTC(anchorYear, anchorMonth - 1, 1)).getUTCDay();
    const totalDays = getDaysInMonthUTC(anchorYear, anchorMonth - 1);
    const cells: Array<{ dateKey: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < firstDow; i++) {
      cells.push({ dateKey: null, dayNum: null });
    }
    for (let d = 1; d <= totalDays; d++) {
      const mm = String(anchorMonth).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateKey: `${anchorYear}-${mm}-${dd}`, dayNum: d });
    }
    return cells;
  }, [anchorYear, anchorMonth]);

  const weekDaysList = useMemo(() => {
    const dt = new Date(Date.UTC(anchorYear, anchorMonth - 1, anchorDay));
    const dow = dt.getUTCDay();
    const sundayKey = addDaysToDateKey(anchorDateKey, -dow);
    return Array.from({ length: 7 }, (_, i) => addDaysToDateKey(sundayKey, i));
  }, [anchorDateKey, anchorYear, anchorMonth, anchorDay]);

  const monthLabel = new Date(Date.UTC(anchorYear, anchorMonth - 1, 15)).toLocaleDateString(
    'en-US',
    { month: 'long', year: 'numeric', timeZone: 'UTC' },
  );

  const renderEventPill = (ev: UnifiedCalendarEvent) => {
    const isApi = ev.sourceKind === 'api_deadline';
    const isPublished = ev.isPublished;
    const isOverdue = !isApi && !isPublished && ev.dateKey < todayKey;

    let colorClass = 'border-violet-500/40 bg-violet-500/15 text-violet-200';
    if (isApi) {
      colorClass =
        ev.urgency === 'urgent'
          ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
          : 'border-amber-500/40 bg-amber-500/15 text-amber-200';
    } else if (isPublished) {
      colorClass = 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200';
    } else if (isOverdue) {
      colorClass = 'border-rose-500/40 bg-rose-500/15 text-rose-200';
    }

    return (
      <div
        key={ev.id}
        draggable={ev.isDraggable}
        onDragStart={(e) => {
          if (!ev.isDraggable || !ev.localPost) return;
          e.stopPropagation();
          setDraggedPostId(ev.localPost.id);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelectEvent(ev);
        }}
        title={`${ev.title} (${ev.statusLabel})`}
        className={`rounded-md border px-2 py-1 text-[11px] cursor-pointer transition hover:brightness-110 ${colorClass}`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="font-semibold truncate">{ev.title}</span>
          <span className="text-[9px] opacity-80 shrink-0">{ev.timeLabel}</span>
        </div>
        <div className="text-[10px] opacity-80 truncate">
          {ev.platformOrKind} · {isOverdue ? 'Action Required' : ev.statusLabel}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Calendar Navigation & View Controls */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigatePeriod(-1)}
            className="rounded-lg border border-white/10 bg-[#1a1b21] p-1.5 text-zinc-300 hover:text-white"
            aria-label="Previous period"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onAnchorDateChange(todayKey)}
            className="rounded-lg border border-white/10 bg-[#1a1b21] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-violet-500/40"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => navigatePeriod(1)}
            className="rounded-lg border border-white/10 bg-[#1a1b21] p-1.5 text-zinc-300 hover:text-white"
            aria-label="Next period"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="text-sm font-semibold text-white px-2">{monthLabel}</span>

          <input
            type="date"
            aria-label="Jump to date"
            value={anchorDateKey}
            onChange={(e) => {
              if (e.target.value) onAnchorDateChange(e.target.value);
            }}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1 text-xs text-zinc-200"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Timezone selector"
            value={timezone}
            onChange={(e) => onTimezoneChange(e.target.value)}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
          >
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-white/10 bg-[#1a1b21] p-0.5">
            {(
              [
                { id: 'month', label: 'Month' },
                { id: 'week', label: 'Week' },
                { id: 'day', label: 'Day' },
                { id: 'agenda', label: 'Agenda' },
                { id: 'timeline', label: 'Timeline' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onViewModeChange(v.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  viewMode === v.id ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400 px-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
          Planned / Draft Post (Session, Draggable)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          Campaign / Project Deadline (API, Fixed)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          Manually Published (User-Reported)
        </span>
      </div>

      {/* VIEW 1: MONTHLY */}
      {viewMode === 'month' && (
        <div className="rounded-xl border border-white/10 bg-[#121215] overflow-hidden">
          <div className="grid grid-cols-7 border-b border-white/10 bg-[#0c0e13]">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2 px-2 text-center text-[11px] font-semibold text-zinc-400"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthDaysGrid.map((cell, idx) => {
              if (!cell.dateKey) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[110px] border-b border-r border-white/5 bg-[#0c0e13]/40"
                  />
                );
              }
              const dayEvents = eventsByDate.get(cell.dateKey) || [];
              const isToday = cell.dateKey === todayKey;

              return (
                <div
                  key={cell.dateKey}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedPostId && cell.dateKey) {
                      onRescheduleLocalPost(draggedPostId, cell.dateKey);
                      setDraggedPostId(null);
                    }
                  }}
                  onClick={() => cell.dateKey && onClickEmptyDate(cell.dateKey)}
                  className={`min-h-[110px] border-b border-r border-white/10 p-1.5 space-y-1 cursor-pointer hover:bg-white/[0.02] transition ${
                    isToday ? 'bg-violet-500/5' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-medium px-1.5 py-0.5 rounded ${
                        isToday ? 'bg-violet-600 text-white' : 'text-zinc-400'
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    <Plus className="w-3 h-3 text-zinc-600 opacity-0 hover:opacity-100" />
                  </div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => renderEventPill(ev))}
                    {dayEvents.length > 3 && (
                      <div className="text-[10px] text-zinc-400 px-1">
                        +{dayEvents.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: WEEKLY */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
          {weekDaysList.map((dk) => {
            const dayEvents = eventsByDate.get(dk) || [];
            const isToday = dk === todayKey;
            return (
              <div
                key={dk}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedPostId) {
                    onRescheduleLocalPost(draggedPostId, dk);
                    setDraggedPostId(null);
                  }
                }}
                onClick={() => onClickEmptyDate(dk)}
                className={`rounded-xl border p-3 space-y-2 min-h-[240px] cursor-pointer ${
                  isToday
                    ? 'border-violet-500/50 bg-violet-500/5'
                    : 'border-white/10 bg-[#121215]'
                }`}
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-semibold text-white">{dk}</span>
                  <Plus className="w-3.5 h-3.5 text-zinc-500" />
                </div>
                <div className="space-y-1.5">
                  {dayEvents.length === 0 ? (
                    <p className="text-[11px] text-zinc-600">No items</p>
                  ) : (
                    dayEvents.map((ev) => renderEventPill(ev))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 3: DAILY */}
      {viewMode === 'day' && (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-violet-400" />
              Schedule for {anchorDateKey} ({timezone})
            </h3>
            <button
              type="button"
              onClick={() => onClickEmptyDate(anchorDateKey)}
              className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Plan Post on This Day
            </button>
          </div>
          {(eventsByDate.get(anchorDateKey) || []).length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">
              No planned posts or deadlines on {anchorDateKey}.
            </p>
          ) : (
            <div className="space-y-2">
              {(eventsByDate.get(anchorDateKey) || []).map((ev) => renderEventPill(ev))}
            </div>
          )}
        </div>
      )}

      {/* VIEW 4: AGENDA */}
      {viewMode === 'agenda' && (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
          <h3 className="text-sm font-semibold text-white">Chronological Agenda</h3>
          {events.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">
              No events or deadlines match your filters.
            </p>
          ) : (
            <div className="space-y-2">
              {[...events]
                .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
                .map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => onSelectEvent(ev)}
                    className="rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 p-3 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{ev.title}</div>
                      <div className="text-[11px] text-zinc-400">
                        {ev.platformOrKind} · {ev.statusLabel}
                      </div>
                    </div>
                    <div className="text-xs text-zinc-300 font-mono flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-violet-400" />
                      {ev.dateKey} ({ev.timeLabel})
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW 5: TIMELINE */}
      {viewMode === 'timeline' && (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 overflow-x-auto">
          <h3 className="text-sm font-semibold text-white">7-Day Distribution Timeline</h3>
          <div className="min-w-[700px] space-y-2">
            {weekDaysList.map((dk) => {
              const dayEvents = eventsByDate.get(dk) || [];
              return (
                <div key={dk} className="flex items-start gap-3 border-b border-white/5 pb-2">
                  <div className="w-28 shrink-0 text-xs font-mono text-zinc-400 pt-1">{dk}</div>
                  <div className="flex-1 flex flex-wrap gap-2">
                    {dayEvents.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => onClickEmptyDate(dk)}
                        className="text-[11px] text-zinc-600 hover:text-violet-300"
                      >
                        + Add post
                      </button>
                    ) : (
                      dayEvents.map((ev) => renderEventPill(ev))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
