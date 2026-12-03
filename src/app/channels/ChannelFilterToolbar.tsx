'use client';

import React, { useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  X,
  LayoutGrid,
  List,
  RotateCcw,
} from 'lucide-react';
import {
  PLATFORM_DIRECTORY,
  type WorkspaceOption,
} from './channelConstants';

export interface ChannelFilterState {
  search: string;
  platform: string;
  category: string;
  recordKind: 'all' | 'stored' | 'manual';
  status: 'all' | 'connected' | 'expired' | 'revoked' | 'manual';
  workspaceId: string;
  attentionOnly: boolean;
  groupBy: 'none' | 'platform' | 'workspace' | 'status';
  sortBy: 'recent' | 'name' | 'platform' | 'followers';
}

export const DEFAULT_CHANNEL_FILTERS: ChannelFilterState = {
  search: '',
  platform: 'All',
  category: 'All',
  recordKind: 'all',
  status: 'all',
  workspaceId: 'all',
  attentionOnly: false,
  groupBy: 'none',
  sortBy: 'recent',
};

interface ChannelFilterToolbarProps {
  filters: ChannelFilterState;
  onChange: (next: ChannelFilterState) => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  workspaces: WorkspaceOption[];
  hasFollowerData: boolean;
  totalMatching: number;
}

export default function ChannelFilterToolbar({
  filters,
  onChange,
  viewMode,
  onViewModeChange,
  workspaces,
  hasFollowerData,
  totalMatching,
}: ChannelFilterToolbarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const activeChips: Array<{ key: keyof ChannelFilterState; label: string; resetValue: unknown }> = [];
  if (filters.search.trim()) {
    activeChips.push({ key: 'search', label: `Search: "${filters.search.trim()}"`, resetValue: '' });
  }
  if (filters.platform !== 'All') {
    activeChips.push({ key: 'platform', label: `Platform: ${filters.platform}`, resetValue: 'All' });
  }
  if (filters.category !== 'All') {
    activeChips.push({ key: 'category', label: `Category: ${filters.category}`, resetValue: 'All' });
  }
  if (filters.recordKind !== 'all') {
    activeChips.push({
      key: 'recordKind',
      label: filters.recordKind === 'stored' ? 'Stored Account Record' : 'Manual Profile',
      resetValue: 'all',
    });
  }
  if (filters.status !== 'all') {
    activeChips.push({ key: 'status', label: `Status: ${filters.status}`, resetValue: 'all' });
  }
  if (filters.attentionOnly) {
    activeChips.push({ key: 'attentionOnly', label: 'Attention Required', resetValue: false });
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5 space-y-3">
      <div className="flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search by account name, handle, platform, category, or URL..."
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Platform filter"
            value={filters.platform}
            onChange={(e) => onChange({ ...filters, platform: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="All">All Platforms</option>
            {PLATFORM_DIRECTORY.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id}
              </option>
            ))}
          </select>

          <select
            aria-label="Record type filter"
            value={filters.recordKind}
            onChange={(e) =>
              onChange({
                ...filters,
                recordKind: e.target.value as ChannelFilterState['recordKind'],
              })
            }
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="all">All Record Types</option>
            <option value="stored">Stored Account Record</option>
            <option value="manual">Manual Profile</option>
          </select>

          <select
            aria-label="Group accounts"
            value={filters.groupBy}
            onChange={(e) =>
              onChange({
                ...filters,
                groupBy: e.target.value as ChannelFilterState['groupBy'],
              })
            }
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="none">No Grouping</option>
            <option value="platform">Group by Platform</option>
            <option value="workspace">Group by Workspace</option>
            <option value="status">Group by Status</option>
          </select>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
              showAdvanced
                ? 'border-violet-500/50 bg-violet-500/15 text-violet-200'
                : 'border-white/10 bg-[#1a1b21] text-zinc-300 hover:bg-white/5'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>

          <div className="inline-flex rounded-lg border border-white/10 bg-[#1a1b21] p-0.5">
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => onViewModeChange('grid')}
              className={`rounded-md p-1.5 transition ${
                viewMode === 'grid' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="List view"
              onClick={() => onViewModeChange('list')}
              className={`rounded-md p-1.5 transition ${
                viewMode === 'list' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-white/10">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Account Category
            </label>
            <select
              value={filters.category}
              onChange={(e) => onChange({ ...filters, category: e.target.value })}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="All">All Categories</option>
              <option value="clipping">Clipping</option>
              <option value="ugc">UGC</option>
              <option value="brand">Brand</option>
              <option value="personal">Personal</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Stored Status
            </label>
            <select
              value={filters.status}
              onChange={(e) =>
                onChange({ ...filters, status: e.target.value as ChannelFilterState['status'] })
              }
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="all">All Statuses</option>
              <option value="connected">Stored Account Record</option>
              <option value="expired">Expired — Stored Status</option>
              <option value="revoked">Revoked — Stored Status</option>
              <option value="manual">Manual Profile</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Workspace (Session)
            </label>
            <select
              value={filters.workspaceId}
              onChange={(e) => onChange({ ...filters, workspaceId: e.target.value })}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="all">All Workspaces</option>
              {workspaces.map((ws) => (
                <option key={ws._id} value={ws._id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Sort By
            </label>
            <select
              value={filters.sortBy}
              onChange={(e) =>
                onChange({ ...filters, sortBy: e.target.value as ChannelFilterState['sortBy'] })
              }
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="recent">Recently Added</option>
              <option value="name">Account Name</option>
              <option value="platform">Platform</option>
              <option value="followers" disabled={!hasFollowerData}>
                Reported Followers {!hasFollowerData ? '(No data)' : ''}
              </option>
            </select>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500 mr-1">
            {totalMatching} {totalMatching === 1 ? 'account' : 'accounts'}
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => onChange({ ...filters, [chip.key]: chip.resetValue })}
              className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 border border-violet-500/30 px-2.5 py-0.5 text-[11px] text-violet-200 hover:bg-violet-500/25"
            >
              <span>{chip.label}</span>
              <X className="w-3 h-3" />
            </button>
          ))}
        </div>

        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_CHANNEL_FILTERS)}
            className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white"
          >
            <RotateCcw className="w-3 h-3" />
            Clear Filters
          </button>
        )}
      </div>
    </div>
  );
}
