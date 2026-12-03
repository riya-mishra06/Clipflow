'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, RefreshCw } from 'lucide-react';
import {
  type AIProviderRegistry,
  type AIBudgetRecord,
  type AIGenerationRecord,
  type ChannelRecord,
  STATIC_INTEGRATION_DIRECTORY,
  VERIFIED_ROUTES,
} from './settingsConstants';

/* ========================================================================== */
/* 5. AI PROVIDERS                                                            */
/* ========================================================================== */

export function AIProvidersSection({
  providers,
  providerError,
  onRetry,
}: {
  providers: AIProviderRegistry | null;
  providerError: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-violet-200">
        <strong>Provider Configuration (Read-Only):</strong> Statuses come from <code>/api/ai/history</code> without exposing API keys. An <code>available: true</code> flag indicates server configuration—not verified live connectivity. Browser-side key editing is intentionally disabled.
      </div>

      {providerError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-200 flex justify-between">
          <span>AI Provider Registry: {providerError}</span>
          <button type="button" onClick={onRetry} className="underline">Retry</button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[
          { key: 'local', name: 'Local Heuristics', available: providers?.local?.available, model: 'Local Heuristic', note: 'Always available offline heuristic.' },
          { key: 'manualAssisted', name: 'Manual Assisted', available: providers?.manualAssisted?.available, model: 'Manual Import JSON', note: 'Paste external LLM JSON manually.' },
          { key: 'gemini', name: 'Google Gemini', available: providers?.gemini?.available, model: providers?.gemini?.model || 'Not reported', note: 'Server env key flag; live connectivity not probed here.' },
          { key: 'openai', name: 'OpenAI', available: providers?.openai?.available, model: providers?.openai?.model || 'Not reported', note: 'Server env key flag; live connectivity not probed here.' },
        ].map((p) => (
          <div key={p.key} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">{p.name}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] border ${p.available ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' : 'border-amber-500/30 bg-amber-500/10 text-amber-200'}`}>
                {providers == null ? 'Unavailable' : p.available ? 'Server Configured' : 'Not Configured'}
              </span>
            </div>
            <div className="text-[11px] text-zinc-400 font-mono">Model: {p.model}</div>
            <p className="text-[11px] text-zinc-500">{p.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 6. API & INTEGRATIONS                                                      */
/* ========================================================================== */

export function IntegrationsSection({ channels }: { channels: ChannelRecord[] }) {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
        <strong>Integration Accuracy:</strong> Stored social account records ({channels.length} loaded) do not indicate verified OAuth publishing connectivity.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {STATIC_INTEGRATION_DIRECTORY.map((item) => (
          <div key={item.id} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-white">{item.name}</span>
              <span className="text-[10px] text-amber-200">{item.statusLabel}</span>
            </div>
            <p className="text-zinc-400">{item.details}</p>
            <div className="flex gap-3 pt-1">
              {item.routeHref && (
                <Link href={item.routeHref} className="text-violet-300 hover:underline">
                  Open {item.routeLabel} →
                </Link>
              )}
              {item.docsUrl && (
                <a href={item.docsUrl} target="_blank" rel="noopener noreferrer" className="text-zinc-300 hover:underline inline-flex items-center gap-1">
                  Docs <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 7. AI BUDGET & USAGE                                                       */
/* ========================================================================== */

export function AIBudgetUsageSection({
  budget,
  history,
  budgetError,
  onRetryBudget,
  onBudgetUpdated,
}: {
  budget: AIBudgetRecord | null;
  history: AIGenerationRecord[];
  budgetError: string | null;
  onRetryBudget: () => void;
  onBudgetUpdated: () => Promise<void>;
}) {
  const [proposed, setProposed] = useState(budget ? String(budget.monthlyLimitUsd) : '0');
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const val = Number(proposed);
    if (!Number.isFinite(val) || val < 0 || val > 500) {
      return setMsg({ type: 'err', text: 'Monthly limit must be 0–500 USD.' });
    }
    if (!confirmChecked) {
      return setMsg({ type: 'err', text: 'Confirm before updating your persisted AI budget.' });
    }
    setSaving(true);
    try {
      const res = await fetch('/api/ai/budget', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monthlyLimitUsd: val }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setMsg({ type: 'err', text: json?.error || `HTTP ${res.status} update failed.` });
        return;
      }
      await onBudgetUpdated();
      setConfirmChecked(false);
      setMsg({ type: 'ok', text: `Persisted AI monthly budget updated to $${val.toFixed(2)} USD.` });
    } catch {
      setMsg({ type: 'err', text: 'Network error updating AI budget.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {budgetError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-200 flex justify-between">
          <span>AI Budget: {budgetError}</span>
          <button type="button" onClick={onRetryBudget} className="underline">Retry</button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Configured Limit ({budget?.periodKey || 'Current'})</div>
          <div className="text-lg font-bold font-mono text-white mt-1">
            {budget ? `$${budget.monthlyLimitUsd.toFixed(2)} USD` : 'Not Available'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Recorded Spend</div>
          <div className="text-lg font-bold font-mono text-white mt-1">
            {budget ? `$${budget.spentUsd.toFixed(2)} USD` : 'Not Available'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Reserved Budget</div>
          <div className="text-lg font-bold font-mono text-amber-300 mt-1">
            {budget ? `$${budget.reservedUsd.toFixed(2)} USD` : 'Not Available'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Recent AI History (Max 30)</div>
          <div className="text-lg font-bold font-mono text-violet-300 mt-1">{history.length}</div>
        </div>
      </div>

      <form onSubmit={handleSave} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">Update Monthly AI Budget (0–500 USD)</h3>
          <div className="flex gap-3">
            <Link href={VERIFIED_ROUTES.earnings} className="text-violet-300 hover:underline">Finance &amp; Budgets →</Link>
            <Link href={VERIFIED_ROUTES.analytics} className="text-violet-300 hover:underline">Analytics →</Link>
          </div>
        </div>
        <p className="text-[11px] text-zinc-400">
          Setting limit to $0.00 enforces a zero-dollar AI allowance. History shows latest 30 records only (not complete monthly/lifetime usage).
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <label className="space-y-1">
            <span className="text-zinc-400">Proposed Limit (USD)</span>
            <input type="number" min="0" max="500" step="1" value={proposed} onChange={(e) => setProposed(e.target.value)} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          </label>
          <label className="inline-flex items-center gap-2 text-zinc-300 py-2">
            <input type="checkbox" checked={confirmChecked} onChange={(e) => setConfirmChecked(e.target.checked)} />
            <span>Confirm persisted limit change</span>
          </label>
          <button type="submit" disabled={saving} className="rounded-lg bg-violet-600 px-4 py-2 font-medium text-white inline-flex items-center justify-center gap-1.5">
            {saving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            Save AI Budget
          </button>
        </div>
        {msg && <div className={msg.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'}>{msg.text}</div>}
      </form>
    </div>
  );
}
