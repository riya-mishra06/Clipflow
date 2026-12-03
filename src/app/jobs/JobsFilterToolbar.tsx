'use client';

import React from 'react';
import { Search, RotateCcw, AlertTriangle } from 'lucide-react';
import { type WorkspaceRecord, type ProjectRecord } from './jobsConstants';

export interface JobsFilterState {
  search: string;
  status: string;
  category: string;
  workspaceId: string;
  projectId: string;
  startDate: string;
  endDate: string;
}

export const DEFAULT_JOBS_FILTERS: JobsFilterState = {
  search: '',
  status: 'All',
  category: 'All',
  workspaceId: 'all',
  projectId: 'all',
  startDate: '',
  endDate: '',
};

export default function JobsFilterToolbar({
  filters,
  onChange,
  workspaces,
  projects,
}: {
  filters: JobsFilterState;
  onChange: (next: JobsFilterState) => void;
  workspaces: WorkspaceRecord[];
  projects: ProjectRecord[];
}) {
  const invalidDates =
    Boolean(filters.startDate) &&
    Boolean(filters.endDate) &&
    filters.startDate > filters.endDate;

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.status !== 'All' ||
    filters.category !== 'All' ||
    filters.workspaceId !== 'all' ||
    filters.projectId !== 'all' ||
    filters.startDate !== '' ||
    filters.endDate !== '';

  return (
    <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5 space-y-2.5 text-xs">
      <div className="flex flex-col xl:flex-row gap-2.5 items-stretch xl:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search jobs"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search by job ID, type, stage, or error..."
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 pl-9 pr-3 py-2 text-white placeholder:text-zinc-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Job status filter"
            value={filters.status}
            onChange={(e) => onChange({ ...filters, status: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-zinc-200"
          >
            <option value="All">All Statuses</option>
            <option value="QUEUED">Queued</option>
            <option value="PROCESSING">Processing</option>
            <option value="RETRY_SCHEDULED">Retry Scheduled</option>
            <option value="CANCELLING">Cancellation Requested</option>
            <option value="AWAITING_APPROVAL">Awaiting Approval</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            aria-label="Job category filter"
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-zinc-200"
          >
            <option value="All">All Categories</option>
            <option value="AI / Pipeline">AI / Pipeline</option>
            <option value="Video Processing">Video Processing</option>
            <option value="Audio Processing">Audio Processing</option>
            <option value="Maintenance">Maintenance</option>
          </select>

          <select
            aria-label="Workspace filter"
            value={filters.workspaceId}
            onChange={(e) => onChange({ ...filters, workspaceId: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-zinc-200"
          >
            <option value="all">All Workspaces</option>
            {workspaces.map((w) => (
              <option key={w._id} value={w._id}>{w.name}</option>
            ))}
          </select>

          <select
            aria-label="Project filter"
            value={filters.projectId}
            onChange={(e) => onChange({ ...filters, projectId: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-zinc-200"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>{p.title || p.name || p._id}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-zinc-500">Created:</span>
          <input
            type="date"
            aria-label="Start date"
            value={filters.startDate}
            onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1 text-white"
          />
          <span className="text-zinc-500">to</span>
          <input
            type="date"
            aria-label="End date"
            value={filters.endDate}
            onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1 text-white"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_JOBS_FILTERS)}
            className="inline-flex items-center gap-1 text-zinc-400 hover:text-white"
          >
            <RotateCcw className="w-3 h-3" /> Clear Filters
          </button>
        )}
      </div>

      {invalidDates && (
        <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>Start date cannot be after end date.</span>
        </div>
      )}
    </div>
  );
}
