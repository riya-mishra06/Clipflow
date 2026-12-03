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
  PRODUCT_CATEGORIES,
  AFFILIATE_SOURCES_DIRECTORY,
} from './affiliateConstants';

export interface ProductFilterState {
  search: string;
  category: string;
  source: string;
  commissionModel: string;
  currency: string;
  availability: string;
  linkStatus: 'all' | 'has_link' | 'needs_link';
  minPrice: string;
  maxPrice: string;
  sortBy: 'recent' | 'price_asc' | 'price_desc' | 'commission_rate' | 'saved';
}

export const DEFAULT_PRODUCT_FILTERS: ProductFilterState = {
  search: '',
  category: 'All',
  source: 'All',
  commissionModel: 'All',
  currency: 'All',
  availability: 'All',
  linkStatus: 'all',
  minPrice: '',
  maxPrice: '',
  sortBy: 'recent',
};

interface ProductFilterToolbarProps {
  filters: ProductFilterState;
  onChange: (next: ProductFilterState) => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  hasPriceData: boolean;
  hasCommissionRateData: boolean;
  totalMatching: number;
}

export default function ProductFilterToolbar({
  filters,
  onChange,
  viewMode,
  onViewModeChange,
  hasPriceData,
  hasCommissionRateData,
  totalMatching,
}: ProductFilterToolbarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const activeChips: Array<{ key: keyof ProductFilterState; label: string; resetValue: string }> = [];
  if (filters.search.trim()) {
    activeChips.push({ key: 'search', label: `Search: "${filters.search.trim()}"`, resetValue: '' });
  }
  if (filters.category !== 'All') {
    activeChips.push({ key: 'category', label: `Category: ${filters.category}`, resetValue: 'All' });
  }
  if (filters.source !== 'All') {
    activeChips.push({ key: 'source', label: `Source: ${filters.source}`, resetValue: 'All' });
  }
  if (filters.commissionModel !== 'All') {
    activeChips.push({
      key: 'commissionModel',
      label: `Model: ${filters.commissionModel}`,
      resetValue: 'All',
    });
  }
  if (filters.currency !== 'All') {
    activeChips.push({ key: 'currency', label: `Currency: ${filters.currency}`, resetValue: 'All' });
  }
  if (filters.availability !== 'All') {
    activeChips.push({
      key: 'availability',
      label: `Availability: ${filters.availability}`,
      resetValue: 'All',
    });
  }
  if (filters.linkStatus !== 'all') {
    activeChips.push({
      key: 'linkStatus',
      label: filters.linkStatus === 'has_link' ? 'Has Affiliate Link' : 'Needs Affiliate Link',
      resetValue: 'all',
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
            placeholder="Search products by name, brand, merchant, network, category, tags, or URL..."
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Category filter"
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="All">All Categories</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Affiliate source filter"
            value={filters.source}
            onChange={(e) => onChange({ ...filters, source: e.target.value })}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="All">All Sources</option>
            {AFFILIATE_SOURCES_DIRECTORY.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort products"
            value={filters.sortBy}
            onChange={(e) =>
              onChange({ ...filters, sortBy: e.target.value as ProductFilterState['sortBy'] })
            }
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
          >
            <option value="recent">Recently Added</option>
            <option value="saved">Recently Saved</option>
            <option value="price_asc" disabled={!hasPriceData}>
              Price: Low to High {!hasPriceData ? '(No data)' : ''}
            </option>
            <option value="price_desc" disabled={!hasPriceData}>
              Price: High to Low {!hasPriceData ? '(No data)' : ''}
            </option>
            <option value="commission_rate" disabled={!hasCommissionRateData}>
              Highest Commission Rate {!hasCommissionRateData ? '(No data)' : ''}
            </option>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-white/10">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Commission Model
            </label>
            <select
              value={filters.commissionModel}
              onChange={(e) => onChange({ ...filters, commissionModel: e.target.value })}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="All">All Models</option>
              <option value="Percentage">Percentage</option>
              <option value="Fixed per Sale">Fixed per Sale</option>
              <option value="CPA">CPA</option>
              <option value="CPL">CPL</option>
              <option value="Recurring">Recurring</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Currency
            </label>
            <select
              value={filters.currency}
              onChange={(e) => onChange({ ...filters, currency: e.target.value })}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="All">All Currencies</option>
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Availability
            </label>
            <select
              value={filters.availability}
              onChange={(e) => onChange({ ...filters, availability: e.target.value })}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="All">Any</option>
              <option value="In Stock">In Stock</option>
              <option value="Limited Offer">Limited Offer</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Affiliate Link Status
            </label>
            <select
              value={filters.linkStatus}
              onChange={(e) =>
                onChange({
                  ...filters,
                  linkStatus: e.target.value as ProductFilterState['linkStatus'],
                })
              }
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              <option value="all">All</option>
              <option value="has_link">Has Affiliate Link</option>
              <option value="needs_link">Needs Affiliate Link</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Min Price
              </label>
              <input
                type="number"
                min="0"
                value={filters.minPrice}
                onChange={(e) => onChange({ ...filters, minPrice: e.target.value })}
                placeholder="0"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2 py-1.5 text-xs text-zinc-200"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Max Price
              </label>
              <input
                type="number"
                min="0"
                value={filters.maxPrice}
                onChange={(e) => onChange({ ...filters, maxPrice: e.target.value })}
                placeholder="Any"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2 py-1.5 text-xs text-zinc-200"
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500 mr-1">
            {totalMatching} {totalMatching === 1 ? 'product' : 'products'}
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
            onClick={() => onChange(DEFAULT_PRODUCT_FILTERS)}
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
