'use client';

import React from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { LEARNING_CATEGORIES } from './learningConstants';

export interface LearningFilterState {
  search: string;
  category: string;
  difficulty: string;
  onlySaved: boolean;
}

export const DEFAULT_LEARNING_FILTERS: LearningFilterState = {
  search: '',
  category: 'All',
  difficulty: 'All',
  onlySaved: false,
};

export default function LearningFilterToolbar({
  filters,
  onChange,
}: {
  filters: LearningFilterState;
  onChange: (next: LearningFilterState) => void;
}) {
  const hasFilters =
    filters.search.trim() !== '' ||
    filters.category !== 'All' ||
    filters.difficulty !== 'All' ||
    filters.onlySaved;

  return (
    <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5 flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center text-xs">
      <div className="relative flex-1">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          aria-label="Search learning hub"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder="Search paths, lessons, tools, resources, challenges, or Help Center..."
          className="w-full rounded-lg bg-[#1a1b21] border border-white/10 pl-9 pr-3 py-2 text-white placeholder:text-zinc-500"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Learning category filter"
          value={filters.category}
          onChange={(e) => onChange({ ...filters, category: e.target.value })}
          className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-zinc-200"
        >
          <option value="All">All 12 Categories</option>
          {LEARNING_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          aria-label="Difficulty filter"
          value={filters.difficulty}
          onChange={(e) => onChange({ ...filters, difficulty: e.target.value })}
          className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-zinc-200"
        >
          <option value="All">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>

        <label className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#1a1b21] px-2.5 py-2 text-zinc-200 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.onlySaved}
            onChange={(e) => onChange({ ...filters, onlySaved: e.target.checked })}
          />
          <span>Saved Only</span>
        </label>

        {hasFilters && (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_LEARNING_FILTERS)}
            className="inline-flex items-center gap-1 text-zinc-400 hover:text-white px-2"
          >
            <RotateCcw className="w-3 h-3" /> Clear
          </button>
        )}
      </div>
    </div>
  );
}
