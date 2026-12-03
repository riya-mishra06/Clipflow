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
  PLATFORM_OPTIONS,
  NICHE_OPTIONS,
  CONTENT_FORMATS,
  TIME_RANGE_OPTIONS,
  SORT_OPTIONS,
  type SourceVerificationStatus,
} from './trendConstants';

export interface TrendFilterState {
  search: string;
  platform: string;
  niche: string;
  format: string;
  timeRange: string;
  verification: 'all' | SourceVerificationStatus;
  language: string;
  region: string;
  minViews: string;
  durationRange: 'all' | 'short' | 'medium' | 'long';
  sortBy: string;
  workspaceOnly: boolean;
}

export const DEFAULT_TREND_FILTERS: TrendFilterState = {
  search: '',
  platform: 'All Platforms',
  niche: 'All Niches',
  format: 'All Formats',
  timeRange: 'all',
  verification: 'all',
  language: 'All',
  region: 'All',
  minViews: '',
  durationRange: 'all',
  sortBy: 'recent',
  workspaceOnly: false,
};

interface TrendFilterToolbarProps {
  filters: TrendFilterState;
  onChange: (next: TrendFilterState) => void;
  hasMetricData: boolean;
  hasGrowthData: boolean;
  viewMode?: 'grid' | 'list';
  onViewModeChange?: (mode: 'grid' | 'list') => void;
  workspaceName?: string;
  totalMatching: number;
}

export default function TrendFilterToolbar({
  filters,
  onChange,
  hasMetricData,
  hasGrowthData,
  viewMode,
  onViewModeChange,
  workspaceName,
  totalMatching,
}: TrendFilterToolbarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const selectedPlatformObj = PLATFORM_OPTIONS.find((p) => p.id === filters.platform);

  const activeChips: Array<{ key: keyof TrendFilterState; label: string; resetValue: unknown }> = [];
  if (filters.search.trim()) {
    activeChips.push({ key: 'search', label: `Search: "${filters.search.trim()}"`, resetValue: '' });
  }
  if (filters.platform !== 'All Platforms') {
    activeChips.push({ key: 'platform', label: `Platform: ${filters.platform}`, resetValue: 'All Platforms' });
  }
  if (filters.niche !== 'All Niches') {
    activeChips.push({ key: 'niche', label: `Niche: ${filters.niche}`, resetValue: 'All Niches' });
  }
  if (filters.format !== 'All Formats') {
    activeChips.push({ key: 'format', label: `Format: ${filters.format}`, resetValue: 'All Formats' });
  }
  if (filters.timeRange !== 'all') {
    const tLabel = TIME_RANGE_OPTIONS.find((t) => t.value === filters.timeRange)?.label || filters.timeRange;
    activeChips.push({ key: 'timeRange', label: `Time: ${tLabel}`, resetValue: 'all' });
  }
  if (filters.verification !== 'all') {
    activeChips.push({ key: 'verification', label: `Source: ${filters.verification}`, resetValue: 'all' });
  }
  if (filters.durationRange !== 'all') {
    activeChips.push({ key: 'durationRange', label: `Duration: ${filters.durationRange}`, resetValue: 'all' });
  }
  if (filters.minViews.trim()) {
    activeChips.push({ key: 'minViews', label: `Min Views: ${filters.minViews}`, resetValue: '' });
  }
  if (filters.workspaceOnly && workspaceName) {
    activeChips.push({ key: 'workspaceOnly', label: `Workspace: ${workspaceName}`, resetValue: false });
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5 space-y-3">
      {/* Primary Search + Quick Filters */}
      <div className="flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search by keyword, title, creator, hashtag, product, audio, editing style, or URL..."
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Platform filter"
            value={filters.platform}
            onChange={(e) => onChange({ ...filters, platform: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            {PLATFORM_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
                {p.supportLevel === 'integration_pending'
                  ? ' (Pending)'
                  : p.supportLevel === 'manual_only' && p.id !== 'All Platforms'
                    ? ' (Manual)'
                    : ''}
              </option>
            ))}
          </select>

          <select
            aria-label="Niche filter"
            value={filters.niche}
            onChange={(e) => onChange({ ...filters, niche: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            {NICHE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort trends"
            value={filters.sortBy}
            onChange={(e) => onChange({ ...filters, sortBy: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            {SORT_OPTIONS.map((s) => {
              const disabled =
                (s.value === 'views' && !hasMetricData) ||
                (s.value === 'engagement' && !hasMetricData) ||
                (s.value === 'growth' && !hasGrowthData);
              return (
                <option key={s.value} value={s.value} disabled={disabled}>
                  {s.label}
                  {disabled ? ' (No data)' : ''}
                </option>
              );
            })}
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

          {viewMode && onViewModeChange && (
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
          )}
        </div>
      </div>

      {/* Platform Support Status Notice when specific platform selected */}
      {selectedPlatformObj && selectedPlatformObj.id !== 'All Platforms' && (
        <div className="text-[11px] text-zinc-400 flex items-center gap-2 px-1">
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
              selectedPlatformObj.supportLevel === 'supported_inspection'
                ? 'bg-emerald-500/15 text-emerald-300'
                : selectedPlatformObj.supportLevel === 'manual_only'
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-zinc-700/60 text-zinc-300'
            }`}
          >
            {selectedPlatformObj.supportLevel === 'supported_inspection'
              ? 'URL Inspection Supported'
              : selectedPlatformObj.supportLevel === 'manual_only'
                ? 'Manual-Only'
                : 'Integration Pending'}
          </span>
          <span>{selectedPlatformObj.note}</span>
        </div>
      )}

      {/* Advanced Filters Drawer */}
      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-white/10">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Content Format
            </label>
            <select
              value={filters.format}
              onChange={(e) => onChange({ ...filters, format: e.target.value })}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              {CONTENT_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Time Range
            </label>
            <select
              value={filters.timeRange}
              onChange={(e) => onChange({ ...filters, timeRange: e.target.value })}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              {TIME_RANGE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Source Verification
            </label>
            <select
              value={filters.verification}
              onChange={(e) =>
                onChange({
                  ...filters,
                  verification: e.target.value as TrendFilterState['verification'],
                })
              }
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="all">All Sources</option>
              <option value="Verified API Data">Verified API Data</option>
              <option value="Saved Reference">Saved Reference</option>
              <option value="User-Provided Data">User-Provided Data</option>
              <option value="AI-Generated Insight">AI-Generated Insight</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Video Duration
            </label>
            <select
              value={filters.durationRange}
              onChange={(e) =>
                onChange({
                  ...filters,
                  durationRange: e.target.value as TrendFilterState['durationRange'],
                })
              }
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="all">Any Duration</option>
              <option value="short">Under 60s (Short-form)</option>
              <option value="medium">1–5 min</option>
              <option value="long">Over 5 min</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Min Views {hasMetricData ? '' : '(Unavailable)'}
            </label>
            <input
              type="number"
              disabled={!hasMetricData}
              value={filters.minViews}
              onChange={(e) => onChange({ ...filters, minViews: e.target.value })}
              placeholder={hasMetricData ? 'e.g. 10000' : 'No view metrics'}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200 disabled:opacity-50"
            />
          </div>
        </div>
      )}

      {/* Active Filter Chips & Result Count */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500 mr-1">
            {totalMatching} {totalMatching === 1 ? 'item' : 'items'}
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
            onClick={() => onChange(DEFAULT_TREND_FILTERS)}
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
