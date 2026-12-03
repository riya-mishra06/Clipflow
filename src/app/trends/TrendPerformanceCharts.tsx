'use client';

import React, { useState } from 'react';
import { BarChart3, LineChart, Info } from 'lucide-react';
import { type HistoricalSnapshot, formatCompactNumber } from './trendConstants';

interface HistoricalTrendChartProps {
  snapshots?: HistoricalSnapshot[];
  title?: string;
}

export function HistoricalTrendChart({ snapshots, title }: HistoricalTrendChartProps) {
  const [metric, setMetric] = useState<'views' | 'engagementRate' | 'popularityScore'>('views');

  if (!snapshots || snapshots.length < 2) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-5 text-center space-y-1.5">
        <LineChart className="w-5 h-5 text-zinc-500 mx-auto" />
        <p className="text-xs font-medium text-zinc-300">Historical data unavailable</p>
        <p className="text-[11px] text-zinc-500 max-w-md mx-auto">
          Time-series charts require at least two recorded historical snapshots. A single current metric is never extrapolated into a fake curve.
        </p>
      </div>
    );
  }

  const values = snapshots.map((s) => {
    if (metric === 'engagementRate') return s.engagementRate ?? 0;
    if (metric === 'popularityScore') return s.popularityScore ?? 0;
    return s.views ?? 0;
  });
  const maxVal = Math.max(...values, 1);

  return (
    <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white">{title || 'Historical Performance'}</span>
        <div className="flex items-center gap-1">
          {(['views', 'engagementRate', 'popularityScore'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetric(m)}
              className={`rounded-md px-2 py-1 text-[11px] transition ${
                metric === m ? 'bg-violet-600 text-white' : 'bg-[#1a1b21] text-zinc-400 hover:text-white'
              }`}
            >
              {m === 'views' ? 'Views' : m === 'engagementRate' ? 'Engagement' : 'Popularity'}
            </button>
          ))}
        </div>
      </div>

      <div className="h-36 flex items-end gap-2 pt-4">
        {snapshots.map((snap, idx) => {
          const val = values[idx];
          const pct = Math.max(6, Math.round((val / maxVal) * 100));
          return (
            <div key={snap.date} className="flex-1 flex flex-col items-center gap-1 group">
              <div className="text-[10px] text-zinc-400 opacity-0 group-hover:opacity-100 transition">
                {metric === 'views' ? formatCompactNumber(val) : val}
              </div>
              <div
                style={{ height: `${pct}%` }}
                className="w-full max-w-[36px] rounded-t-md bg-violet-500/70 group-hover:bg-violet-400 transition"
                title={`${snap.date}: ${val}`}
              />
              <span className="text-[10px] text-zinc-500 truncate max-w-full">{snap.date}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface DistributionChartProps {
  title: string;
  entries: Array<{ label: string; count: number }>;
  emptyLabel?: string;
}

export function DistributionChart({ title, entries, emptyLabel }: DistributionChartProps) {
  const nonZero = entries.filter((e) => e.count > 0);
  const maxCount = Math.max(...nonZero.map((e) => e.count), 1);

  return (
    <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
          <BarChart3 className="w-3.5 h-3.5 text-violet-400" />
          {title}
        </h4>
        <span className="text-[10px] text-zinc-500">Live loaded items</span>
      </div>

      {nonZero.length === 0 ? (
        <div className="py-4 text-center space-y-1">
          <Info className="w-4 h-4 text-zinc-600 mx-auto" />
          <p className="text-[11px] text-zinc-500">{emptyLabel || 'No distribution data available yet.'}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {nonZero.slice(0, 6).map((entry) => {
            const widthPct = Math.max(8, Math.round((entry.count / maxCount) * 100));
            return (
              <div key={entry.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-zinc-300 truncate">{entry.label}</span>
                  <span className="text-zinc-400 font-mono">{entry.count}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                  <div
                    style={{ width: `${widthPct}%` }}
                    className="h-full rounded-full bg-violet-500"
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
