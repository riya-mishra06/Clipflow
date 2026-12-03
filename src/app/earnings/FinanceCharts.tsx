'use client';

import React from 'react';
import { formatCurrency } from './financeConstants';

export interface FinanceBarItem {
  label: string;
  value: number;
  colorClass?: string;
}

export function FinanceBarChart({
  title,
  dataSource,
  currency,
  isCount = false,
  items,
  emptyMessage = 'No supporting financial records available for this chart.',
}: {
  title: string;
  dataSource: string;
  currency?: string;
  isCount?: boolean;
  items: FinanceBarItem[];
  emptyMessage?: string;
}) {
  const maxAbs = Math.max(1, ...items.map((i) => Math.abs(i.value)));

  return (
    <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="text-[11px] text-zinc-500">Source: {dataSource}</p>
        </div>
        {currency && (
          <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-zinc-300">
            {currency}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-white/10 bg-[#0c0e13] p-6 text-center text-xs text-zinc-500">
          {emptyMessage}
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const pct = Math.min(100, (Math.abs(item.value) / maxAbs) * 100);
            const isNeg = item.value < 0;
            const formatted = isCount
              ? item.value.toLocaleString()
              : formatCurrency(item.value, currency || 'USD');
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="text-zinc-300 truncate">{item.label}</span>
                  <span
                    className={`font-mono font-medium shrink-0 ${
                      isNeg ? 'text-rose-400' : 'text-white'
                    }`}
                    style={isNeg ? { color: '#fb7185' } : undefined}
                  >
                    {formatted}
                    {isNeg && ' (Loss)'}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isNeg
                        ? 'bg-rose-500'
                        : item.colorClass || 'bg-violet-500'
                    }`}
                    style={{ width: `${pct}%` }}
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

export interface FinanceTimePoint {
  dateLabel: string;
  value: number | null;
}

export function FinanceTimeSeriesChart({
  title,
  dataSource,
  currency = 'USD',
  points,
  emptyMessage = 'Historical data unavailable — at least 2 dated observations are required.',
}: {
  title: string;
  dataSource: string;
  currency?: string;
  points: FinanceTimePoint[];
  emptyMessage?: string;
}) {
  const valid = points.filter(
    (p): p is { dateLabel: string; value: number } =>
      typeof p.value === 'number' && Number.isFinite(p.value),
  );

  if (valid.length < 2) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="text-[11px] text-zinc-500">Source: {dataSource}</p>
        </div>
        <div className="rounded-lg border border-dashed border-white/10 bg-[#0c0e13] p-6 text-center text-xs text-zinc-500">
          {emptyMessage}
        </div>
      </div>
    );
  }

  const vals = valid.map((p) => p.value);
  const minVal = Math.min(0, ...vals);
  const maxVal = Math.max(0, ...vals);
  const span = maxVal - minVal || 1;
  const w = 520;
  const h = 160;
  const padX = 16;
  const padY = 18;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  const coords = valid.map((p, idx) => {
    const x = padX + (idx / (valid.length - 1)) * innerW;
    const y = padY + ((maxVal - p.value) / span) * innerH;
    return { x, y, ...p };
  });

  const zeroY = padY + ((maxVal - 0) / span) * innerH;
  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');

  return (
    <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="text-[11px] text-zinc-500">Source: {dataSource}</p>
        </div>
        <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-zinc-300">
          {currency}
        </span>
      </div>

      <div className="w-full overflow-hidden">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-40">
          <line
            x1={padX}
            y1={zeroY}
            x2={w - padX}
            y2={zeroY}
            stroke="rgba(255,255,255,0.15)"
            strokeDasharray="3 3"
          />
          <path d={pathD} fill="none" stroke="#8b5cf6" strokeWidth="2.5" />
          {coords.map((c) => (
            <circle
              key={c.dateLabel}
              cx={c.x}
              cy={c.y}
              r="4"
              fill={c.value < 0 ? '#fb7185' : '#10b981'}
            >
              <title>
                {c.dateLabel}: {formatCurrency(c.value, currency)}
              </title>
            </circle>
          ))}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono">
        <span>{valid[0].dateLabel} ({formatCurrency(valid[0].value, currency)})</span>
        <span>{valid[valid.length - 1].dateLabel} ({formatCurrency(valid[valid.length - 1].value, currency)})</span>
      </div>
    </div>
  );
}
