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
  CAMPAIGN_SOURCES,
  CAMPAIGN_NICHES,
  PUBLISHING_PLATFORMS,
  PAYMENT_MODEL_FILTERS,
} from './campaignConstants';

export interface CampaignFilterState {
  search: string;
  source: string;
  publishingPlatform: string;
  niche: string;
  paymentModel: string;
  difficulty: string;
  minReward: string;
  maxDeadlineDays: string;
  sortBy: 'recent' | 'reward' | 'deadline' | 'relevant';
}

export const DEFAULT_CAMPAIGN_FILTERS: CampaignFilterState = {
  search: '',
  source: 'All Sources',
  publishingPlatform: 'All Platforms',
  niche: 'All',
  paymentModel: 'All Models',
  difficulty: 'All',
  minReward: '',
  maxDeadlineDays: '',
  sortBy: 'recent',
};

interface CampaignFilterToolbarProps {
  filters: CampaignFilterState;
  onChange: (next: CampaignFilterState) => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  totalMatching: number;
}

export default function CampaignFilterToolbar({
  filters,
  onChange,
  viewMode,
  onViewModeChange,
  totalMatching,
}: CampaignFilterToolbarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const activeChips: Array<{ key: keyof CampaignFilterState; label: string; resetValue: string }> = [];
  if (filters.search.trim()) {
    activeChips.push({ key: 'search', label: `Search: "${filters.search.trim()}"`, resetValue: '' });
  }
  if (filters.source !== 'All Sources') {
    activeChips.push({ key: 'source', label: `Source: ${filters.source}`, resetValue: 'All Sources' });
  }
  if (filters.publishingPlatform !== 'All Platforms') {
    activeChips.push({
      key: 'publishingPlatform',
      label: `Platform: ${filters.publishingPlatform}`,
      resetValue: 'All Platforms',
    });
  }
  if (filters.niche !== 'All') {
    activeChips.push({ key: 'niche', label: `Niche: ${filters.niche}`, resetValue: 'All' });
  }
  if (filters.paymentModel !== 'All Models') {
    activeChips.push({
      key: 'paymentModel',
      label: `Payout: ${filters.paymentModel}`,
      resetValue: 'All Models',
    });
  }
  if (filters.difficulty !== 'All') {
    activeChips.push({ key: 'difficulty', label: `Difficulty: ${filters.difficulty}`, resetValue: 'All' });
  }
  if (filters.minReward.trim()) {
    activeChips.push({ key: 'minReward', label: `Min Reward: $${filters.minReward}`, resetValue: '' });
  }
  if (filters.maxDeadlineDays.trim()) {
    activeChips.push({
      key: 'maxDeadlineDays',
      label: `<= ${filters.maxDeadlineDays}d left`,
      resetValue: '',
    });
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
            placeholder="Search campaigns by title, brand, source, niche, tags..."
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Source filter"
            value={filters.source}
            onChange={(e) => onChange({ ...filters, source: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            {CAMPAIGN_SOURCES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Niche filter"
            value={filters.niche}
            onChange={(e) => onChange({ ...filters, niche: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            {CAMPAIGN_NICHES.map((n) => (
              <option key={n} value={n}>
                {n === 'All' ? 'All Niches' : n}
              </option>
            ))}
          </select>

          <select
            aria-label="Payment model filter"
            value={filters.paymentModel}
            onChange={(e) => onChange({ ...filters, paymentModel: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            {PAYMENT_MODEL_FILTERS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort campaigns"
            value={filters.sortBy}
            onChange={(e) =>
              onChange({ ...filters, sortBy: e.target.value as CampaignFilterState['sortBy'] })
            }
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            <option value="recent">Recently Added</option>
            <option value="reward">Highest Base Rate</option>
            <option value="deadline">Deadline Approaching</option>
            <option value="relevant">Most Relevant</option>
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
              Publishing Platform
            </label>
            <select
              value={filters.publishingPlatform}
              onChange={(e) => onChange({ ...filters, publishingPlatform: e.target.value })}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="All Platforms">All Platforms</option>
              {PUBLISHING_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Difficulty
            </label>
            <select
              value={filters.difficulty}
              onChange={(e) => onChange({ ...filters, difficulty: e.target.value })}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="All">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Min Base Rate ($)
            </label>
            <input
              type="number"
              min="0"
              value={filters.minReward}
              onChange={(e) => onChange({ ...filters, minReward: e.target.value })}
              placeholder="e.g. 50"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Max Days Remaining
            </label>
            <input
              type="number"
              min="1"
              value={filters.maxDeadlineDays}
              onChange={(e) => onChange({ ...filters, maxDeadlineDays: e.target.value })}
              placeholder="e.g. 14"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500 mr-1">
            {totalMatching} {totalMatching === 1 ? 'campaign' : 'campaigns'}
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => onChange({ ...filters, [chip.key]: chip.resetValue })}
              className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 border border-violet-500/30 px-2.5 py-0.5 text-[11px] text-violet-200 hover:bg-violet-500/25 transition"
            >
              <span>{chip.label}</span>
              <X className="w-3 h-3" />
            </button>
          ))}
        </div>

        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_CAMPAIGN_FILTERS)}
            className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white transition"
          >
            <RotateCcw className="w-3 h-3" />
            Clear Filters
          </button>
        )}
      </div>
    </div>
  );
}
