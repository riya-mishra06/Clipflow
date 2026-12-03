'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Copy,
  Archive,
  Edit3,
  Trash2,
  Check,
  ExternalLink,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import {
  type BudgetRecord,
  type ManualExpenseRecord,
  type SubscriptionRecord,
  type SubscriptionCategory,
  type SubscriptionCycle,
  type SubscriptionStatus,
  type AIBudgetApiRecord,
  type AIGenerationApiRecord,
  type WorkspaceApiRecord,
  SUBSCRIPTION_CATEGORIES,
  SUPPORTED_CURRENCIES,
  VERIFIED_ROUTES,
  formatCurrency,
  formatPercent,
} from './financeConstants';
import {
  sumMoney,
  calcBudgetUtilization,
  calcRemainingBudget,
  normalizeSubscriptionMonthly,
  normalizeSubscriptionAnnual,
  advanceRenewalDate,
} from './financeMetrics';
import { FinanceBarChart } from './FinanceCharts';

/* ========================================================================== */
/* 1. BUDGETS TAB                                                             */
/* ========================================================================== */

export function BudgetsTabView({
  budgets,
  expenses,
  workspaces,
  onCreateBudget,
  onEditBudget,
  onDuplicateBudget,
  onArchiveBudget,
}: {
  budgets: BudgetRecord[];
  expenses: ManualExpenseRecord[];
  workspaces: WorkspaceApiRecord[];
  onCreateBudget: () => void;
  onEditBudget: (b: BudgetRecord) => void;
  onDuplicateBudget: (b: BudgetRecord) => void;
  onArchiveBudget: (id: string) => void;
}) {
  const activeBudgets = budgets.filter((b) => !b.archived);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-violet-200">
        <span>
          <strong>Budget Rules (Session-Only):</strong> Planned budgets are not actual expenses. Overlapping parent/child budgets (e.g. Overall Monthly vs Workspace) are tracked independently without double-counting expenses in consolidated totals. Alerts are frontend-only indicators.
        </span>
        <button
          type="button"
          onClick={onCreateBudget}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white"
        >
          <Plus className="w-3.5 h-3.5" /> Create Budget
        </button>
      </div>

      {activeBudgets.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-white">No budgets created yet</p>
          <p className="text-xs text-zinc-400">
            Create monthly, workspace, project, or category budgets to track utilization against recorded expenses.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeBudgets.map((b) => {
            const matchingExpenses = expenses.filter((e) => {
              if (e.currency !== b.currency) return false;
              if (e.expenseDate < b.startDate || e.expenseDate > b.endDate) return false;
              if (b.workspaceId && e.workspaceId !== b.workspaceId) return false;
              if (b.projectId && e.projectId !== b.projectId) return false;
              if (b.expenseCategory && e.category !== b.expenseCategory) return false;
              return true;
            });

            const hasSpendingData = matchingExpenses.length > 0;
            const spent = hasSpendingData
              ? sumMoney(matchingExpenses.map((e) => e.amount), b.currency)
              : null;
            const util = calcBudgetUtilization(spent, b.allocatedAmount);
            const remaining = calcRemainingBudget(b.allocatedAmount, spent, b.currency);

            let statusLabel = 'Spending Data Unavailable';
            let statusColor = 'border-white/15 bg-white/5 text-zinc-300';
            if (util != null) {
              if (util > 100) {
                statusLabel = 'Over Budget';
                statusColor = 'border-rose-500/40 bg-rose-500/15 text-rose-200';
              } else if (util === 100) {
                statusLabel = 'Limit Reached';
                statusColor = 'border-amber-500/40 bg-amber-500/15 text-amber-200';
              } else if (util >= b.warningThresholdPct) {
                statusLabel = 'Approaching Limit';
                statusColor = 'border-amber-500/40 bg-amber-500/15 text-amber-200';
              } else {
                statusLabel = 'Within Budget';
                statusColor = 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200';
              }
            }

            const wsName = b.workspaceId
              ? workspaces.find((w) => w._id === b.workspaceId)?.name || b.workspaceId
              : 'All Workspaces';

            return (
              <div key={b.id} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-white">{b.name}</h4>
                    <p className="text-[11px] text-zinc-400">
                      {b.budgetType} · {b.period} ({b.startDate} → {b.endDate}) · {wsName}
                    </p>
                  </div>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusColor}`}>
                    {statusLabel}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="rounded bg-[#0c0e13] p-2">
                    <span className="text-[10px] text-zinc-500 block">Allocated</span>
                    <span className="font-mono text-white">{formatCurrency(b.allocatedAmount, b.currency)}</span>
                  </div>
                  <div className="rounded bg-[#0c0e13] p-2">
                    <span className="text-[10px] text-zinc-500 block">Recorded Spend</span>
                    <span className="font-mono text-white">
                      {spent != null ? formatCurrency(spent, b.currency) : 'Not Available'}
                    </span>
                  </div>
                  <div className="rounded bg-[#0c0e13] p-2">
                    <span className="text-[10px] text-zinc-500 block">Remaining</span>
                    <span
                      className={`font-mono font-semibold ${
                        remaining != null && remaining < 0 ? 'text-rose-400' : 'text-emerald-300'
                      }`}
                      style={remaining != null && remaining < 0 ? { color: '#fb7185' } : undefined}
                    >
                      {remaining != null ? formatCurrency(remaining, b.currency) : 'Not Available'}
                      {remaining != null && remaining < 0 && ' (Over)'}
                    </span>
                  </div>
                  <div className="rounded bg-[#0c0e13] p-2">
                    <span className="text-[10px] text-zinc-500 block">Utilization</span>
                    <span className="font-mono text-white">{formatPercent(util)}</span>
                  </div>
                </div>

                {util != null && (
                  <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${util > 100 ? 'bg-rose-500' : util >= b.warningThresholdPct ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(100, util)}%` }}
                    />
                  </div>
                )}

                <div className="flex flex-wrap gap-2 text-[11px]">
                  <button type="button" onClick={() => onEditBudget(b)} className="inline-flex items-center gap-1 text-zinc-300 hover:text-white">
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  <button type="button" onClick={() => onDuplicateBudget(b)} className="inline-flex items-center gap-1 text-zinc-300 hover:text-white">
                    <Copy className="w-3 h-3" /> Duplicate
                  </button>
                  <button type="button" onClick={() => onArchiveBudget(b.id)} className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200">
                    <Archive className="w-3 h-3" /> Archive
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 2. AI COSTS TAB                                                            */
/* ========================================================================== */

export function AICostsTabView({
  aiBudget,
  aiHistory,
  budgetError,
  historyError,
  onRetryBudget,
  onRetryHistory,
  onBudgetUpdated,
}: {
  aiBudget: AIBudgetApiRecord | null;
  aiHistory: AIGenerationApiRecord[];
  budgetError: string | null;
  historyError: string | null;
  onRetryBudget: () => void;
  onRetryHistory: () => void;
  onBudgetUpdated: (next: AIBudgetApiRecord) => void;
}) {
  const [proposedLimit, setProposedLimit] = useState(
    aiBudget ? String(aiBudget.monthlyLimitUsd) : '0',
  );
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const remainingUnspent =
    aiBudget != null ? aiBudget.monthlyLimitUsd - aiBudget.spentUsd : null;
  const availableUnreserved =
    aiBudget != null ? aiBudget.monthlyLimitUsd - aiBudget.spentUsd - aiBudget.reservedUsd : null;

  const recentActual = sumMoney(
    aiHistory.map((h) => (typeof h.actualCostUsd === 'number' ? h.actualCostUsd : 0)),
    'USD',
  );
  const recentEstimated = sumMoney(
    aiHistory.map((h) => (typeof h.estimatedCostUsd === 'number' ? h.estimatedCostUsd : 0)),
    'USD',
  );
  const hasActual = aiHistory.some((h) => typeof h.actualCostUsd === 'number');
  const hasEstimated = aiHistory.some((h) => typeof h.estimatedCostUsd === 'number');

  const providerChart = useMemo(() => {
    const map = new Map<string, number>();
    aiHistory.forEach((h) => {
      if (typeof h.actualCostUsd === 'number') {
        const key = h.provider || 'Unspecified Provider';
        map.set(key, (map.get(key) || 0) + h.actualCostUsd);
      }
    });
    return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
  }, [aiHistory]);

  const handleUpdateBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg(null);
    const val = Number(proposedLimit);
    if (!Number.isFinite(val) || val < 0 || val > 500) {
      return setSaveMsg({ type: 'err', text: 'Limit must be between 0 and 500 USD.' });
    }
    if (!confirmChecked) {
      return setSaveMsg({ type: 'err', text: 'Check the confirmation box before updating persisted AI budget.' });
    }
    setSaving(true);
    try {
      const res = await fetch('/api/ai/budget', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monthlyLimitUsd: val }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSaveMsg({ type: 'err', text: json?.error || `HTTP ${res.status} update failed.` });
        return;
      }
      if (json?.data) {
        onBudgetUpdated(json.data as AIBudgetApiRecord);
        setConfirmChecked(false);
        setSaveMsg({ type: 'ok', text: `Persisted AI budget updated to ${formatCurrency(val, 'USD')}.` });
      }
    } catch (err) {
      setSaveMsg({ type: 'err', text: err instanceof Error ? err.message : 'Network error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 space-y-1">
        <div>
          <strong>AI Financial Accuracy:</strong> <code>/api/ai/history</code> returns only the latest 30 records (<strong>Recent AI Activity</strong>) and is never added to <code>/api/ai/budget</code> monthly <code>spentUsd</code>. Application-recorded costs are not externally verified provider invoices.
        </div>
        <div>
          Note: Setting <code>monthlyLimitUsd</code> to <code>$0.00</code> configures zero monthly AI allowance.
        </div>
      </div>

      {(budgetError || historyError) && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            {budgetError && `AI Budget: ${budgetError}`} {historyError && `| AI History: ${historyError}`}
          </span>
          <div className="flex gap-2">
            {budgetError && (
              <button type="button" onClick={onRetryBudget} className="underline">
                Retry Budget
              </button>
            )}
            {historyError && (
              <button type="button" onClick={onRetryHistory} className="underline">
                Retry History
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Configured Limit ({aiBudget?.periodKey || 'Current'})</div>
          <div className="text-lg font-bold text-white mt-1 font-mono">
            {aiBudget ? formatCurrency(aiBudget.monthlyLimitUsd, 'USD') : 'Not Available'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Recorded Monthly Spend</div>
          <div className="text-lg font-bold text-white mt-1 font-mono">
            {aiBudget ? formatCurrency(aiBudget.spentUsd, 'USD') : 'Not Available'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Reserved Budget</div>
          <div className="text-lg font-bold text-amber-300 mt-1 font-mono">
            {aiBudget ? formatCurrency(aiBudget.reservedUsd, 'USD') : 'Not Available'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Remaining Unspent</div>
          <div className="text-lg font-bold text-emerald-300 mt-1 font-mono">
            {remainingUnspent != null ? formatCurrency(remainingUnspent, 'USD') : 'Not Available'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Available Unreserved</div>
          <div className="text-lg font-bold text-violet-300 mt-1 font-mono">
            {availableUnreserved != null ? formatCurrency(availableUnreserved, 'USD') : 'Not Available'}
          </div>
        </div>
      </div>

      {/* Persisted AI Budget Update Form (requires explicit confirmation) */}
      <form onSubmit={handleUpdateBudget} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">Manage Persisted AI Budget (PATCH /api/ai/budget)</h3>
          <Link href={VERIFIED_ROUTES.aiAssistant} className="text-violet-300 hover:underline inline-flex items-center gap-1">
            Open AI Assistant <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <label className="space-y-1">
            <span className="text-zinc-400">
              Proposed Limit (0–500 USD) · Current: {aiBudget ? formatCurrency(aiBudget.monthlyLimitUsd, 'USD') : 'N/A'}
            </span>
            <input
              type="number"
              min="0"
              max="500"
              step="1"
              value={proposedLimit}
              onChange={(e) => setProposedLimit(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-zinc-300 py-2">
            <input
              type="checkbox"
              checked={confirmChecked}
              onChange={(e) => setConfirmChecked(e.target.checked)}
            />
            <span>Confirm persisted budget update</span>
          </label>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-2 font-medium text-white inline-flex items-center justify-center gap-1.5"
          >
            {saving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            Update AI Budget
          </button>
        </div>

        {saveMsg && (
          <div className={`rounded-lg p-2 ${saveMsg.type === 'ok' ? 'bg-emerald-500/10 text-emerald-200' : 'bg-rose-500/10 text-rose-200'}`}>
            {saveMsg.text}
          </div>
        )}
      </form>

      {/* Recent AI Activity (max 30) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <FinanceBarChart
          title="Recent AI Activity Cost by Provider (Last 30 Requests)"
          dataSource="/api/ai/history (actualCostUsd)"
          currency="USD"
          items={providerChart}
          emptyMessage="No actualCostUsd records in recent AI history."
        />
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Recent AI Activity Summary (Limit 30)</h3>
            <Sparkles className="w-4 h-4 text-violet-400" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded bg-[#0c0e13] p-3">
              <div className="text-zinc-500 text-[10px]">Recent Actual Cost Sum</div>
              <div className="text-white font-mono font-bold mt-1">
                {hasActual ? formatCurrency(recentActual, 'USD') : 'Not Available'}
              </div>
            </div>
            <div className="rounded bg-[#0c0e13] p-3">
              <div className="text-zinc-500 text-[10px]">Recent Estimated Cost Sum</div>
              <div className="text-amber-300 font-mono font-bold mt-1">
                {hasEstimated ? formatCurrency(recentEstimated, 'USD') : 'Not Available'}
              </div>
            </div>
          </div>
          <p className="text-[11px] text-zinc-400">
            Requests loaded: {aiHistory.length} ({aiHistory.filter((h) => h.status === 'completed').length} completed, {aiHistory.filter((h) => h.status === 'failed').length} failed). Token usage is never inferred from request counts.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 3. SUBSCRIPTIONS TAB                                                       */
/* ========================================================================== */

export function SubscriptionsTabView({
  subscriptions,
  expenses,
  onSaveSubscription,
  onDeleteSubscription,
  onRecordRenewal,
}: {
  subscriptions: SubscriptionRecord[];
  expenses: ManualExpenseRecord[];
  onSaveSubscription: (sub: SubscriptionRecord) => void;
  onDeleteSubscription: (id: string) => void;
  onRecordRenewal: (sub: SubscriptionRecord) => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SubscriptionRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [planName, setPlanName] = useState('');
  const [category, setCategory] = useState<SubscriptionCategory>('AI Tools');
  const [amountStr, setAmountStr] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [cycle, setCycle] = useState<SubscriptionCycle>('Monthly');
  const [customDays, setCustomDays] = useState('30');
  const [nextRenewalDate, setNextRenewalDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<SubscriptionStatus>('Active');
  const [providerUrl, setProviderUrl] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null);
    setName('');
    setProvider('');
    setPlanName('Pro');
    setCategory('AI Tools');
    setAmountStr('');
    setCurrency('USD');
    setCycle('Monthly');
    setNextRenewalDate(new Date().toISOString().slice(0, 10));
    setStatus('Active');
    setProviderUrl('');
    setErr(null);
    setFormOpen(true);
  };

  const openEdit = (s: SubscriptionRecord) => {
    setEditing(s);
    setName(s.name);
    setProvider(s.provider);
    setPlanName(s.planName);
    setCategory(s.category);
    setAmountStr(String(s.billingAmount));
    setCurrency(s.currency);
    setCycle(s.cycle);
    setCustomDays(String(s.customCycleDays || 30));
    setNextRenewalDate(s.nextRenewalDate);
    setStatus(s.status);
    setProviderUrl(s.providerUrl || '');
    setErr(null);
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!name.trim()) return setErr('Subscription name is required.');
    const amt = Number(amountStr);
    if (!Number.isFinite(amt) || amt < 0) return setErr('Billing amount must be >= 0.');
    if (!nextRenewalDate) return setErr('Next renewal date is required.');
    if (providerUrl && !/^https?:\/\//i.test(providerUrl.trim())) {
      return setErr('Provider URL must start with http:// or https://.');
    }

    onSaveSubscription({
      id: editing?.id || `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      provider: provider.trim() || name.trim(),
      planName: planName.trim() || 'Standard',
      category,
      billingAmount: amt,
      currency,
      cycle,
      customCycleDays: cycle === 'Custom' ? Number(customDays) || 30 : undefined,
      nextRenewalDate,
      status,
      autoRenew: true,
      providerUrl: providerUrl.trim() || undefined,
      createdAt: editing?.createdAt || new Date().toISOString(),
    });
    setFormOpen(false);
  };

  // Currency-separated recurring estimates
  const summaryByCurrency = useMemo(() => {
    const map = new Map<string, { monthly: number[]; annual: number[]; recorded: number[] }>();
    subscriptions
      .filter((s) => s.status === 'Active' || s.status === 'Renewal Upcoming' || s.status === 'Trial')
      .forEach((s) => {
        const entry = map.get(s.currency) || { monthly: [], annual: [], recorded: [] };
        const m = normalizeSubscriptionMonthly(s.billingAmount, s.cycle, s.customCycleDays, s.currency);
        const a = normalizeSubscriptionAnnual(s.billingAmount, s.cycle, s.customCycleDays, s.currency);
        if (m != null) entry.monthly.push(m);
        if (a != null) entry.annual.push(a);
        map.set(s.currency, entry);
      });
    expenses
      .filter((e) => Boolean(e.linkedSubscriptionId))
      .forEach((e) => {
        const entry = map.get(e.currency) || { monthly: [], annual: [], recorded: [] };
        entry.recorded.push(e.amount);
        map.set(e.currency, entry);
      });
    return Array.from(map.entries()).map(([cur, vals]) => ({
      currency: cur,
      estMonthly: sumMoney(vals.monthly, cur),
      estAnnual: sumMoney(vals.annual, cur),
      recordedSubExpenses: sumMoney(vals.recorded, cur),
    }));
  }, [subscriptions, expenses]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-violet-200">
        <span>
          <strong>Session-Only Subscription Tracker:</strong> Recurring estimates are forecasts—not actual paid expenses—until you click <em>Record Renewal Payment</em>. Clipflow never cancels or bills external subscriptions.
        </span>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white"
        >
          <Plus className="w-3.5 h-3.5" /> Add Subscription
        </button>
      </div>

      {summaryByCurrency.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {summaryByCurrency.map((s) => (
            <div key={s.currency} className="rounded-xl border border-white/10 bg-[#121215] p-3.5 text-xs space-y-1">
              <div className="font-semibold text-white">{s.currency} Recurring Forecast</div>
              <div className="flex justify-between text-zinc-400">
                <span>Est. Monthly Recurring:</span>
                <span className="font-mono text-white">{formatCurrency(s.estMonthly, s.currency)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Est. Annual Recurring:</span>
                <span className="font-mono text-white">{formatCurrency(s.estAnnual, s.currency)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Recorded Renewal Expenses:</span>
                <span className="font-mono text-emerald-300">{formatCurrency(s.recordedSubExpenses, s.currency)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {formOpen && (
        <form onSubmit={handleSave} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 text-xs">
          <div className="font-semibold text-white">{editing ? 'Edit Subscription' : 'New Subscription'}</div>
          {err && <div className="text-rose-300">{err}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Subscription Name *" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
            <input value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="Provider" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
            <input value={planName} onChange={(e) => setPlanName(e.target.value)} placeholder="Plan Name" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select value={category} onChange={(e) => setCategory(e.target.value as SubscriptionCategory)} className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              {SUBSCRIPTION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input type="number" step="0.01" value={amountStr} onChange={(e) => setAmountStr(e.target.value)} placeholder="Amount *" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              {SUPPORTED_CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={cycle} onChange={(e) => setCycle(e.target.value as SubscriptionCycle)} className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="Monthly">Monthly</option>
              <option value="Annual">Annual</option>
              <option value="Quarterly">Quarterly</option>
              <option value="Weekly">Weekly</option>
              <option value="Custom">Custom</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="date" value={nextRenewalDate} onChange={(e) => setNextRenewalDate(e.target.value)} className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
            <select value={status} onChange={(e) => setStatus(e.target.value as SubscriptionStatus)} className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="Active">Active</option>
              <option value="Trial">Trial</option>
              <option value="Renewal Upcoming">Renewal Upcoming</option>
              <option value="Cancelled — User Reported">Cancelled — User Reported</option>
              <option value="Paused">Paused</option>
              <option value="Expired">Expired</option>
            </select>
            <input value={providerUrl} onChange={(e) => setProviderUrl(e.target.value)} placeholder="https://provider.com (optional)" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-white/10 px-3 py-1.5 text-zinc-300">Cancel</button>
            <button type="submit" className="rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white">Save Subscription</button>
          </div>
        </form>
      )}

      {subscriptions.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center text-xs text-zinc-400">
          No subscriptions tracked yet. Add editing, AI, or cloud tools to monitor recurring costs.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subscriptions.map((sub) => {
            const estMonthly = normalizeSubscriptionMonthly(sub.billingAmount, sub.cycle, sub.customCycleDays, sub.currency);
            const estAnnual = normalizeSubscriptionAnnual(sub.billingAmount, sub.cycle, sub.customCycleDays, sub.currency);
            const alreadyRecorded = expenses.some(
              (e) => e.linkedSubscriptionId === sub.id && e.expenseDate === sub.nextRenewalDate,
            );
            const nextAfter = advanceRenewalDate(sub.nextRenewalDate, sub.cycle, sub.customCycleDays);

            return (
              <div key={sub.id} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-white">{sub.name}</h4>
                    <p className="text-[11px] text-zinc-400">
                      {sub.provider} · {sub.planName} · {sub.category}
                    </p>
                  </div>
                  <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-zinc-200">
                    {sub.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded bg-[#0c0e13] p-2">
                    <span className="text-[10px] text-zinc-500 block">{sub.cycle}</span>
                    <span className="font-mono text-white">{formatCurrency(sub.billingAmount, sub.currency)}</span>
                  </div>
                  <div className="rounded bg-[#0c0e13] p-2">
                    <span className="text-[10px] text-zinc-500 block">Est. Monthly</span>
                    <span className="font-mono text-zinc-200">{formatCurrency(estMonthly, sub.currency)}</span>
                  </div>
                  <div className="rounded bg-[#0c0e13] p-2">
                    <span className="text-[10px] text-zinc-500 block">Est. Annual</span>
                    <span className="font-mono text-zinc-200">{formatCurrency(estAnnual, sub.currency)}</span>
                  </div>
                </div>

                <div className="text-[11px] text-zinc-400">
                  Next Renewal: <span className="text-white font-mono">{sub.nextRenewalDate}</span> (after renewal: {nextAfter})
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={alreadyRecorded}
                    onClick={() => onRecordRenewal(sub)}
                    className="rounded bg-emerald-600/20 border border-emerald-500/30 px-2.5 py-1 text-emerald-200 disabled:opacity-40"
                  >
                    {alreadyRecorded ? 'Renewal Recorded' : 'Record Renewal Payment'}
                  </button>
                  <button type="button" onClick={() => openEdit(sub)} className="text-zinc-300 hover:text-white inline-flex items-center gap-1">
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const checklist = `Cancellation Checklist — ${sub.name} (${sub.provider})\n1. Export project/billing invoices\n2. Cancel auto-renew before ${sub.nextRenewalDate} on official site\n3. Update status to "Cancelled — User Reported" in Clipflow`;
                      navigator.clipboard?.writeText(checklist);
                      setCopiedId(sub.id);
                      setTimeout(() => setCopiedId(null), 1500);
                    }}
                    className="text-zinc-300 hover:text-white inline-flex items-center gap-1"
                  >
                    {copiedId === sub.id ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                    {copiedId === sub.id ? 'Copied' : 'Checklist'}
                  </button>
                  {sub.providerUrl && (
                    <a href={sub.providerUrl} target="_blank" rel="noopener noreferrer" className="text-violet-300 hover:underline inline-flex items-center gap-1">
                      Provider <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Remove subscription "${sub.name}"?`)) onDeleteSubscription(sub.id);
                    }}
                    className="text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 ml-auto"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
