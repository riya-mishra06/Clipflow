'use client';

import React from 'react';
import { Search, RotateCcw, X, AlertTriangle } from 'lucide-react';
import {
  type DatePreset,
  type WorkspaceApiRecord,
  SUPPORTED_CURRENCIES,
} from './financeConstants';

export interface FinanceFilterState {
  search: string;
  datePreset: DatePreset;
  customStart: string;
  customEnd: string;
  workspaceId: string;
  currency: string;
  sourceFilter: string;
  statusFilter: string;
}

export const DEFAULT_FINANCE_FILTERS: FinanceFilterState = {
  search: '',
  datePreset: 'all',
  customStart: '',
  customEnd: '',
  workspaceId: 'all',
  currency: 'All',
  sourceFilter: 'All',
  statusFilter: 'All',
};

export default function FinanceFilterToolbar({
  filters,
  onChange,
  workspaces,
}: {
  filters: FinanceFilterState;
  onChange: (next: FinanceFilterState) => void;
  workspaces: WorkspaceApiRecord[];
}) {
  const invalidCustomRange =
    filters.datePreset === 'custom' &&
    Boolean(filters.customStart) &&
    Boolean(filters.customEnd) &&
    filters.customStart > filters.customEnd;

  const chips: Array<{ key: keyof FinanceFilterState; label: string; resetValue: string }> = [];
  if (filters.search.trim()) {
    chips.push({ key: 'search', label: `Search: "${filters.search.trim()}"`, resetValue: '' });
  }
  if (filters.workspaceId !== 'all') {
    const wsName = workspaces.find((w) => w._id === filters.workspaceId)?.name || filters.workspaceId;
    chips.push({ key: 'workspaceId', label: `Workspace: ${wsName}`, resetValue: 'all' });
  }
  if (filters.currency !== 'All') {
    chips.push({ key: 'currency', label: `Currency: ${filters.currency}`, resetValue: 'All' });
  }
  if (filters.sourceFilter !== 'All') {
    chips.push({ key: 'sourceFilter', label: `Source: ${filters.sourceFilter}`, resetValue: 'All' });
  }
  if (filters.statusFilter !== 'All') {
    chips.push({ key: 'statusFilter', label: `Status: ${filters.statusFilter}`, resetValue: 'All' });
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5 space-y-3">
      <div className="flex flex-col xl:flex-row gap-2.5 items-stretch xl:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search financial records"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search income, expenses, vendors, campaigns, references..."
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Date range preset"
            value={filters.datePreset}
            onChange={(e) => onChange({ ...filters, datePreset: e.target.value as DatePreset })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="this_month">This Month</option>
            <option value="prev_month">Previous Month</option>
            <option value="this_year">This Year</option>
            <option value="custom">Custom Range</option>
          </select>

          <select
            aria-label="Workspace filter"
            value={filters.workspaceId}
            onChange={(e) => onChange({ ...filters, workspaceId: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="all">All Workspaces</option>
            {workspaces.map((ws) => (
              <option key={ws._id} value={ws._id}>
                {ws.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Currency filter"
            value={filters.currency}
            onChange={(e) => onChange({ ...filters, currency: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="All">All Currencies</option>
            {SUPPORTED_CURRENCIES.map((cur) => (
              <option key={cur} value={cur}>
                {cur}
              </option>
            ))}
          </select>

          <select
            aria-label="Data source filter"
            value={filters.sourceFilter}
            onChange={(e) => onChange({ ...filters, sourceFilter: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="All">All Sources</option>
            <option value="API">API-Backed</option>
            <option value="Session">User-Reported (Session)</option>
          </select>
        </div>
      </div>

      {filters.datePreset === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            type="date"
            aria-label="Start date"
            value={filters.customStart}
            onChange={(e) => onChange({ ...filters, customStart: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-white"
          />
          <span className="text-xs text-zinc-500">to</span>
          <input
            type="date"
            aria-label="End date"
            value={filters.customEnd}
            onChange={(e) => onChange({ ...filters, customEnd: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-white"
          />
          {invalidCustomRange && (
            <div
              role="alert"
              className="w-full rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                Invalid custom date range: Start date cannot be after end date. Calculations for dated records are paused until corrected.
              </span>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => onChange({ ...filters, [c.key]: c.resetValue })}
              className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 border border-violet-500/30 px-2.5 py-0.5 text-[11px] text-violet-200"
            >
              <span>{c.label}</span>
              <X className="w-3 h-3" />
            </button>
          ))}
        </div>

        {(chips.length > 0 || filters.datePreset !== 'all') && (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_FINANCE_FILTERS)}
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
