'use client';

import React, { useMemo, useState } from 'react';
import { X, CalendarPlus, AlertTriangle, Info } from 'lucide-react';
import {
  type LocalPostItem,
  type PublishingPlatformId,
  type ProjectOption,
  PLATFORM_CAPABILITIES,
  addDaysToDateKey,
} from './calendarConstants';

interface BulkScheduleModalProps {
  open: boolean;
  defaultDateKey: string;
  timezone: string;
  workspaceId?: string;
  projects: ProjectOption[];
  existingPosts: LocalPostItem[];
  onClose: () => void;
  onAddPosts: (posts: LocalPostItem[]) => void;
}

export default function BulkScheduleModal({
  open,
  defaultDateKey,
  timezone,
  workspaceId,
  projects,
  existingPosts,
  onClose,
  onAddPosts,
}: BulkScheduleModalProps) {
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [customTitles, setCustomTitles] = useState('Short Cut #1\nShort Cut #2\nShort Cut #3');
  const [platform, setPlatform] = useState<PublishingPlatformId>('Instagram Reels');
  const [startDate, setStartDate] = useState(defaultDateKey);
  const [preferredTime, setPreferredTime] = useState('18:00');
  const [frequency, setFrequency] = useState<'daily' | 'every_2_days' | 'weekdays'>('daily');

  const sourceTitles = useMemo(() => {
    const fromProjects = selectedProjectIds
      .map((id) => {
        const p = projects.find((x) => x._id === id);
        return p ? p.title || p.name || 'Project Post' : null;
      })
      .filter((x): x is string => Boolean(x));

    const fromLines = customTitles
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    return fromProjects.length > 0 ? fromProjects : fromLines;
  }, [selectedProjectIds, projects, customTitles]);

  const proposedSlots = useMemo(() => {
    const slots: Array<{ title: string; dateKey: string; time: string; conflict: boolean }> = [];
    let cursor = startDate;
    let guard = 0;

    for (const itemTitle of sourceTitles) {
      while (frequency === 'weekdays' && guard < 60) {
        const [y, m, d] = cursor.split('-').map(Number);
        const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
        if (dow !== 0 && dow !== 6) break;
        cursor = addDaysToDateKey(cursor, 1);
        guard++;
      }

      const hasConflict = existingPosts.some(
        (ep) =>
          ep.scheduledDate === cursor &&
          ep.scheduledTime === preferredTime &&
          ep.platform === platform,
      );

      slots.push({
        title: itemTitle,
        dateKey: cursor,
        time: preferredTime,
        conflict: hasConflict,
      });

      cursor = addDaysToDateKey(cursor, frequency === 'every_2_days' ? 2 : 1);
      guard++;
    }
    return slots;
  }, [sourceTitles, startDate, frequency, preferredTime, existingPosts, platform]);

  if (!open) return null;

  const conflictCount = proposedSlots.filter((s) => s.conflict).length;

  const handleConfirm = () => {
    if (proposedSlots.length === 0) return;
    const nowIso = new Date().toISOString();
    const created: LocalPostItem[] = proposedSlots.map((slot, idx) => ({
      id: `bulk-${Date.now()}-${idx}`,
      title: slot.title,
      platform,
      contentSourceType: selectedProjectIds.length > 0 ? 'project' : 'text',
      projectId: selectedProjectIds[idx],
      caption: '',
      hashtags: '',
      scheduledDate: slot.dateKey,
      scheduledTime: slot.time,
      timezone,
      status: 'Planned',
      priority: 'Medium',
      workspaceId,
      createdAt: nowIso,
      updatedAt: nowIso,
      isSessionOnly: true,
    }));
    onAddPosts(created);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarPlus className="w-4 h-4 text-violet-400" />
            <div>
              <h2 className="text-base font-bold text-white">Bulk Schedule Planner</h2>
              <p className="text-[11px] text-zinc-400">
                Generate publishing plans across multiple days (Persisted to Account — Automated OAuth Publishing Pending).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
            aria-label="Close bulk schedule"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-200">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Proposed schedules are created as <strong>Local Publishing Plans</strong> (drafts). No automatic background publishing jobs are triggered.
            </span>
          </div>

          {projects.length > 0 && (
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1.5">
                Select Existing Projects (Optional)
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {projects.map((p) => {
                  const active = selectedProjectIds.includes(p._id);
                  return (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() =>
                        setSelectedProjectIds((prev) =>
                          prev.includes(p._id)
                            ? prev.filter((x) => x !== p._id)
                            : [...prev, p._id],
                        )
                      }
                      className={`rounded-md px-2.5 py-1 text-[11px] border ${
                        active
                          ? 'border-violet-500 bg-violet-500/20 text-violet-200'
                          : 'border-white/10 bg-[#1a1b21] text-zinc-300'
                      }`}
                    >
                      {p.title || p.name || p._id}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedProjectIds.length === 0 && (
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Or Enter Post Titles (one per line)
              </label>
              <textarea
                rows={3}
                value={customTitles}
                onChange={(e) => setCustomTitles(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as PublishingPlatformId)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
              >
                {PLATFORM_CAPABILITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Preferred Time</label>
              <input
                type="time"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as typeof frequency)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
              >
                <option value="daily">One Post Per Day</option>
                <option value="every_2_days">Every 2 Days</option>
                <option value="weekdays">Weekdays Only</option>
              </select>
            </div>
          </div>

          {conflictCount > 0 && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {conflictCount} proposed slot{conflictCount === 1 ? '' : 's'} conflict with an existing planned post at the same date, time, and platform.
              </span>
            </div>
          )}

          {/* Proposed Schedule Preview */}
          <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-3 space-y-2 max-h-48 overflow-y-auto">
            <div className="text-[11px] font-semibold text-zinc-400">
              Proposed Local Schedule ({proposedSlots.length})
            </div>
            {proposedSlots.map((slot, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-xs py-1 border-b border-white/5 last:border-0"
              >
                <span className="text-white truncate">{slot.title}</span>
                <span className={slot.conflict ? 'text-rose-300 font-mono' : 'text-zinc-400 font-mono'}>
                  {slot.dateKey} {slot.time} {slot.conflict ? '(Conflict)' : ''}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-white/10 bg-[#0c0e13] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-[#1a1b21] px-4 py-2 text-xs text-zinc-300"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={proposedSlots.length === 0}
            onClick={handleConfirm}
            className="rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white"
          >
            Confirm Local Plan ({proposedSlots.length})
          </button>
        </div>
      </div>
    </div>
  );
}
