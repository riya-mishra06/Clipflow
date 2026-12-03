'use client';

import React from 'react';
import { BarChart3, LineChart, Info } from 'lucide-react';

export interface DistributionBarItem {
  label: string;
  value: number;
  displayValue?: string;
}

interface BarDistributionChartProps {
  title: string;
  subtitle?: string;
  dataSource: string;
  items: DistributionBarItem[];
  emptyMessage?: string;
}

export function BarDistributionChart({
  title,
  subtitle,
  dataSource,
  items,
  emptyMessage,
}: BarDistributionChartProps) {
  const validItems = items.filter((i) => Number.isFinite(i.value));
  const maxAbs = Math.max(...validItems.map((i) => Math.abs(i.value)), 1);

  return (
    <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-violet-400" />
            {title}
          </h3>
          {subtitle && <p className="text-[11px] text-zinc-400 mt-0.5">{subtitle}</p>}
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-zinc-400 border border-white/10 shrink-0">
          {dataSource}
        </span>
      </div>

      {validItems.length === 0 ? (
        <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-6 text-center space-y-1">
          <Info className="w-4 h-4 text-zinc-500 mx-auto" />
          <p className="text-xs text-zinc-400">{emptyMessage || 'No supporting records available.'}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {validItems.map((item) => {
            const widthPct = Math.max(4, Math.round((Math.abs(item.value) / maxAbs) * 100));
            const isNegative = item.value < 0;
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-zinc-300 truncate">{item.label}</span>
                  <span
                    className={`font-mono font-medium ${
                      isNegative ? 'text-rose-300' : 'text-zinc-200'
                    }`}
                  >
                    {item.displayValue ?? item.value.toLocaleString()}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                  <div
                    style={{ width: `${widthPct}%` }}
                    className={`h-full rounded-full ${
                      isNegative ? 'bg-rose-500' : 'bg-violet-500'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface TimeSeriesPoint {
  dateLabel: string;
  value: number | null; // null = missing observation (never interpolated as 0)
  displayValue?: string;
}

interface TimeSeriesChartProps {
  title: string;
  unitLabel: string;
  dataSource: string;
  points: TimeSeriesPoint[];
  emptyMessage?: string;
}

export function TimeSeriesChart({
  title,
  unitLabel,
  dataSource,
  points,
  emptyMessage,
}: TimeSeriesChartProps) {
  const numericPoints = points.filter(
    (p): p is TimeSeriesPoint & { value: number } =>
      typeof p.value === 'number' && Number.isFinite(p.value),
  );

  if (numericPoints.length < 2) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
            <LineChart className="w-3.5 h-3.5 text-violet-400" />
            {title}
          </h3>
          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
            Integration Pending
          </span>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-6 text-center space-y-1">
          <LineChart className="w-5 h-5 text-zinc-500 mx-auto" />
          <p className="text-xs font-medium text-zinc-300">Historical data unavailable</p>
          <p className="text-[11px] text-zinc-500 max-w-md mx-auto">
            {emptyMessage ||
              'At least two dated observations are required. Single snapshots are never extrapolated into historical trends.'}
          </p>
        </div>
      </div>
    );
  }

  const minVal = Math.min(...numericPoints.map((p) => p.value), 0);
  const maxVal = Math.max(...numericPoints.map((p) => p.value), 1);
  const range = Math.max(maxVal - minVal, 1);

  return (
    <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
            <LineChart className="w-3.5 h-3.5 text-violet-400" />
            {title}
          </h3>
          <p className="text-[10px] text-zinc-500">Unit: {unitLabel}</p>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-zinc-400 border border-white/10">
          {dataSource}
        </span>
      </div>

      <div className="h-36 flex items-end gap-2 pt-4 border-b border-white/10 pb-2">
        {points.map((pt) => {
          if (pt.value === null || !Number.isFinite(pt.value)) {
            return (
              <div key={pt.dateLabel} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] text-zinc-600">—</span>
                <span className="text-[10px] text-zinc-500 truncate max-w-full">
                  {pt.dateLabel}
                </span>
              </div>
            );
          }
          const pct = Math.max(8, Math.round(((pt.value - minVal) / range) * 100));
          const isNeg = pt.value < 0;
          return (
            <div key={pt.dateLabel} className="flex-1 flex flex-col items-center gap-1 group">
              <span className="text-[10px] text-zinc-400 opacity-0 group-hover:opacity-100 transition font-mono">
                {pt.displayValue ?? pt.value.toLocaleString()}
              </span>
              <div
                style={{ height: `${pct}%` }}
                className={`w-full max-w-[32px] rounded-t-md transition ${
                  isNeg
                    ? 'bg-rose-500/80 group-hover:bg-rose-400'
                    : 'bg-violet-500/80 group-hover:bg-violet-400'
                }`}
                title={`${pt.dateLabel}: ${pt.displayValue ?? pt.value}`}
              />
              <span className="text-[10px] text-zinc-500 truncate max-w-full">{pt.dateLabel}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
