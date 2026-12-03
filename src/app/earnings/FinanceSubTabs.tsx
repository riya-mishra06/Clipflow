'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Edit3,
  Trash2,
  Download,
  Copy,
  Check,
  Printer,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import {
  type ManualIncomeRecord,
  type ManualExpenseRecord,
  type ManualPaymentRecord,
  type FinancialGoalRecord,
  type FinancialGoalType,
  type EarningsApiResponse,
  type SettingsApiRecord,
  type WorkspaceApiRecord,
  type DataSourceHealth,
  GOAL_TYPES,
  SUPPORTED_CURRENCIES,
  VERIFIED_ROUTES,
  formatCurrency,
  formatPercent,
} from './financeConstants';
import {
  sumMoney,
  calcNetIncome,
  calcNetProfit,
  calcProfitMargin,
  calcRoiPercent,
  calcGoalProgress,
  calcNetSettledPayments,
  calcOutstandingPayment,
  sanitizeCsvCell,
} from './financeMetrics';

/* ========================================================================== */
/* 1. INCOME & EARNINGS TAB                                                   */
/* ========================================================================== */

export function IncomeTabView({
  incomes,
  payments,
  earningsApi,
  earningsError,
  onRetryEarnings,
  onAddIncome,
  onEditIncome,
  onDeleteIncome,
  onSettleIncome,
}: {
  incomes: ManualIncomeRecord[];
  payments: ManualPaymentRecord[];
  earningsApi: EarningsApiResponse | null;
  earningsError: string | null;
  onRetryEarnings: () => void;
  onAddIncome: () => void;
  onEditIncome: (r: ManualIncomeRecord) => void;
  onDeleteIncome: (id: string) => void;
  onSettleIncome: (r: ManualIncomeRecord, alreadySettled: number) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
        <span>
          <strong>Submission-Derived API Notice:</strong> <code>/api/earnings</code> returns up to 100 submission records with currency-stripped amounts. Internally approved rewards are not verified cash receipts. Manual records are session-only.
        </span>
        <button
          type="button"
          onClick={onAddIncome}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white"
        >
          <Plus className="w-3.5 h-3.5" /> Add Income
        </button>
      </div>

      {earningsError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-center justify-between">
          <span>Submission-Derived Earnings API: {earningsError}</span>
          <button type="button" onClick={onRetryEarnings} className="underline">Retry</button>
        </div>
      )}

      {/* Manual Income Table */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">User-Reported Income Records ({incomes.length})</h3>
          <span className="text-[11px] text-zinc-400">User-Reported — Not Externally Verified</span>
        </div>

        {incomes.length === 0 ? (
          <p className="text-xs text-zinc-500 py-4 text-center">
            No manual or imported income records yet. Click &ldquo;Add Income&rdquo; to log campaign, affiliate, UGC, or sponsorship income.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-500">
                  <th className="py-2 pr-3">Title &amp; Category</th>
                  <th className="py-2 px-3">Date</th>
                  <th className="py-2 px-3">Gross</th>
                  <th className="py-2 px-3">Fees</th>
                  <th className="py-2 px-3">Net Income</th>
                  <th className="py-2 px-3">Settled / Status</th>
                  <th className="py-2 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {incomes.map((inc) => {
                  const netInc = calcNetIncome(inc.grossAmount, inc.fees, inc.feesConfirmedZero, inc.currency);
                  const linkedPay = payments.filter((p) => p.targetKind === 'income' && p.targetId === inc.id);
                  const settled = calcNetSettledPayments(linkedPay, inc.currency);
                  return (
                    <tr key={inc.id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-white">{inc.title}</div>
                        <div className="text-[10px] text-zinc-400">{inc.category} · {inc.platform} · {inc.currency}</div>
                      </td>
                      <td className="py-2.5 px-3 text-zinc-300 font-mono">{inc.incomeDate}</td>
                      <td className="py-2.5 px-3 font-mono text-white">{formatCurrency(inc.grossAmount, inc.currency)}</td>
                      <td className="py-2.5 px-3 font-mono text-zinc-300">
                        {inc.fees != null ? formatCurrency(inc.fees, inc.currency) : inc.feesConfirmedZero ? formatCurrency(0, inc.currency) : 'Unconfirmed'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-emerald-300">
                        {netInc != null ? formatCurrency(netInc, inc.currency) : 'Not Available'}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="text-zinc-200">{inc.paymentStatus}</div>
                        <div className="text-[10px] text-zinc-500">Settled: {formatCurrency(settled, inc.currency)}</div>
                      </td>
                      <td className="py-2.5 pl-3 text-right space-x-2">
                        <button type="button" onClick={() => onSettleIncome(inc, settled)} className="text-emerald-300 hover:underline">
                          Settle
                        </button>
                        <button type="button" onClick={() => onEditIncome(inc)} className="text-zinc-300 hover:text-white">
                          <Edit3 className="w-3.5 h-3.5 inline" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Remove income "${inc.title}"?`)) onDeleteIncome(inc.id);
                          }}
                          className="text-rose-400 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Submission-Derived Records (Read-Only) */}
      {earningsApi && earningsApi.transactions.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Submission-Derived Rewards (/api/earnings · Max 100 · Currency Unverified)
            </h3>
            <Link href={VERIFIED_ROUTES.submissions} className="text-violet-300 hover:underline inline-flex items-center gap-1">
              Manage Submissions <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-white/10">
            {earningsApi.transactions.map((tx) => (
              <div key={tx._id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="text-white font-medium">{tx.projectTitle}</div>
                  <div className="text-[10px] text-zinc-400">{tx.campaignTitle} · {tx.cutVersion} · {tx.status}</div>
                </div>
                <div className="text-right font-mono text-zinc-200">{tx.amountFormatted}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 2. EXPENSES TAB                                                            */
/* ========================================================================== */

export function ExpensesTabView({
  expenses,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onDuplicateExpense,
  onMarkPaid,
}: {
  expenses: ManualExpenseRecord[];
  onAddExpense: () => void;
  onEditExpense: (e: ManualExpenseRecord) => void;
  onDeleteExpense: (id: string) => void;
  onDuplicateExpense: (e: ManualExpenseRecord) => void;
  onMarkPaid: (id: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
        <span>
          <strong>Session-Only Expenses:</strong> No backend expense API exists yet. Expenses are not synchronized from external banks or cards. Export before refreshing.
        </span>
        <button
          type="button"
          onClick={onAddExpense}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white"
        >
          <Plus className="w-3.5 h-3.5" /> Add Expense
        </button>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-4">
        {expenses.length === 0 ? (
          <p className="text-xs text-zinc-500 py-6 text-center">
            No manual expenses recorded yet. Missing expenses remain &ldquo;Not Available&rdquo; (never assumed to be $0.00).
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-500">
                  <th className="py-2 pr-3">Expense &amp; Category</th>
                  <th className="py-2 px-3">Vendor</th>
                  <th className="py-2 px-3">Date</th>
                  <th className="py-2 px-3">Amount</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {expenses.map((exp) => (
                  <tr key={exp.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-white">{exp.title}</div>
                      <div className="text-[10px] text-zinc-400">{exp.category} · {exp.isRecurring ? 'Recurring' : 'One-time'}</div>
                    </td>
                    <td className="py-2.5 px-3 text-zinc-300">{exp.vendor}</td>
                    <td className="py-2.5 px-3 font-mono text-zinc-300">{exp.expenseDate}</td>
                    <td
                      className={`py-2.5 px-3 font-mono ${exp.amount < 0 ? 'text-emerald-300' : 'text-white'}`}
                    >
                      {formatCurrency(exp.amount, exp.currency)}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-300">{exp.paymentStatus}</td>
                    <td className="py-2.5 pl-3 text-right space-x-2">
                      {exp.paymentStatus !== 'Paid — User Reported' && (
                        <button type="button" onClick={() => onMarkPaid(exp.id)} className="text-emerald-300 hover:underline">
                          Mark Paid
                        </button>
                      )}
                      <button type="button" onClick={() => onDuplicateExpense(exp)} className="text-zinc-300 hover:text-white">
                        <Copy className="w-3.5 h-3.5 inline" />
                      </button>
                      <button type="button" onClick={() => onEditExpense(exp)} className="text-zinc-300 hover:text-white">
                        <Edit3 className="w-3.5 h-3.5 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Remove expense "${exp.title}"?`)) onDeleteExpense(exp.id);
                        }}
                        className="text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 3. PAYMENTS & PAYOUTS TAB                                                  */
/* ========================================================================== */

export function PaymentsTabView({
  earningsApi,
  incomes,
  payments,
  settings,
  onSettleIncome,
}: {
  earningsApi: EarningsApiResponse | null;
  incomes: ManualIncomeRecord[];
  payments: ManualPaymentRecord[];
  settings: SettingsApiRecord | null;
  onSettleIncome: (r: ManualIncomeRecord, alreadySettled: number) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
        <strong>Payment &amp; Escrow Terminology Notice:</strong> Clipflow has no external escrow, bank transfer, or withdrawal API. Submission-derived <code>availableBalance</code> is labelled <strong>Internally Approved Rewards</strong> and <code>lockedEscrow</code> is labelled <strong>Rewards Pending Review</strong>.
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4">
          <div className="text-zinc-400">Internally Approved Rewards (Submission-Derived)</div>
          <div className="text-xl font-bold text-white font-mono mt-1">
            {earningsApi ? formatCurrency(earningsApi.summary.availableBalance, 'USD') : 'Not Available'}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Not withdrawable cash · Currency Unverified</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4">
          <div className="text-zinc-400">Rewards Pending Review (Submission-Derived)</div>
          <div className="text-xl font-bold text-amber-300 font-mono mt-1">
            {earningsApi ? formatCurrency(earningsApi.summary.lockedEscrow, 'USD') : 'Not Available'}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Not confirmed escrow funds</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4">
          <div className="text-zinc-400">Payout Preference (Settings String Only)</div>
          <div className="text-sm font-semibold text-white mt-1">
            {settings?.payoutDestination ? 'Preference Saved (Unverified)' : 'Not Configured'}
          </div>
          <Link href={VERIFIED_ROUTES.settings} className="text-[11px] text-violet-300 hover:underline mt-1 inline-block">
            Manage Payout Preferences in Settings →
          </Link>
        </div>
      </div>

      {/* Income Settlement Ledger */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 text-xs">
        <h3 className="text-sm font-semibold text-white">Expected vs Settled Income Ledger</h3>
        {incomes.length === 0 ? (
          <p className="text-zinc-500">Add manual income records to track partial payments, refunds, and outstanding balances.</p>
        ) : (
          <div className="divide-y divide-white/10">
            {incomes.map((inc) => {
              const linked = payments.filter((p) => p.targetKind === 'income' && p.targetId === inc.id);
              const settled = calcNetSettledPayments(linked, inc.currency);
              const outstanding = calcOutstandingPayment(inc.grossAmount, linked, inc.currency);
              return (
                <div key={inc.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-white">{inc.title}</div>
                    <div className="text-[10px] text-zinc-400">
                      Expected: {formatCurrency(inc.grossAmount, inc.currency)} · Settled: {formatCurrency(settled, inc.currency)} · Outstanding: {formatCurrency(outstanding, inc.currency)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSettleIncome(inc, settled)}
                    className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-200"
                  >
                    Record Payment / Partial
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Settlement History */}
      {payments.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2 text-xs">
          <h3 className="text-sm font-semibold text-white">Recorded Payment Settlements ({payments.length})</h3>
          <div className="divide-y divide-white/10">
            {payments.map((p) => (
              <div key={p.id} className="py-2 flex items-center justify-between">
                <div>
                  <div className="text-white">{p.targetTitle} ({p.settlementType})</div>
                  <div className="text-[10px] text-zinc-400">{p.paymentDate} · {p.verification}</div>
                </div>
                <div className="font-mono text-emerald-300">{formatCurrency(p.amount, p.currency)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 4. PROFITABILITY TAB                                                       */
/* ========================================================================== */

export function ProfitabilityTabView({
  incomes,
  expenses,
  workspaces,
}: {
  incomes: ManualIncomeRecord[];
  expenses: ManualExpenseRecord[];
  workspaces: WorkspaceApiRecord[];
}) {
  const [coverageConfirmed, setCoverageConfirmed] = useState(false);

  const byCurrency = useMemo(() => {
    const currencies = new Set<string>([
      ...incomes.map((i) => i.currency),
      ...expenses.map((e) => e.currency),
    ]);
    return Array.from(currencies).map((cur) => {
      const curIncomes = incomes.filter((i) => i.currency === cur);
      const curExpenses = expenses.filter((e) => e.currency === cur);
      const gross = curIncomes.length > 0 ? sumMoney(curIncomes.map((i) => i.grossAmount), cur) : null;
      const netParts = curIncomes
        .map((i) => calcNetIncome(i.grossAmount, i.fees, i.feesConfirmedZero, cur))
        .filter((v): v is number => v != null);
      const netInc =
        curIncomes.length > 0 && netParts.length === curIncomes.length
          ? sumMoney(netParts, cur)
          : null;
      const exp = curExpenses.length > 0 ? sumMoney(curExpenses.map((e) => e.amount), cur) : null;
      const profit = coverageConfirmed ? calcNetProfit(netInc, exp, cur) : null;
      const margin = coverageConfirmed ? calcProfitMargin(profit, netInc) : null;
      const roi = coverageConfirmed ? calcRoiPercent(profit, exp) : null;

      return { cur, gross, netInc, exp, profit, margin, roi };
    });
  }, [incomes, expenses, coverageConfirmed]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 text-xs text-violet-200 space-y-2">
        <div>
          <strong>Coverage &amp; Currency Accuracy:</strong> Missing expenses are never treated as $0.00, and incompatible currencies are never combined. Confirm below that your recorded income and expenses cover the selected scope to compute User-Reported Net Profit, Margin, and ROI.
        </div>
        <label className="inline-flex items-center gap-2 font-medium text-white cursor-pointer">
          <input
            type="checkbox"
            checked={coverageConfirmed}
            onChange={(e) => setCoverageConfirmed(e.target.checked)}
          />
          <span>I confirm my recorded income (with fees confirmed) and expenses cover this reporting scope</span>
        </label>
      </div>

      {byCurrency.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center text-xs text-zinc-500">
          Log user-reported income and expenses to evaluate profitability per currency.
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-zinc-500">
                <th className="py-2 pr-3">Currency</th>
                <th className="py-2 px-3">Gross Income</th>
                <th className="py-2 px-3">Net Income</th>
                <th className="py-2 px-3">Recorded Expenses</th>
                <th className="py-2 px-3">Net Profit</th>
                <th className="py-2 px-3">Margin</th>
                <th className="py-2 pl-3">ROI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {byCurrency.map((row) => {
                const isLoss = row.profit != null && row.profit < 0;
                return (
                  <tr key={row.cur}>
                    <td className="py-2.5 pr-3 font-semibold text-white">{row.cur}</td>
                    <td className="py-2.5 px-3 font-mono text-zinc-200">{formatCurrency(row.gross, row.cur)}</td>
                    <td className="py-2.5 px-3 font-mono text-zinc-200">{formatCurrency(row.netInc, row.cur)}</td>
                    <td className="py-2.5 px-3 font-mono text-zinc-200">{formatCurrency(row.exp, row.cur)}</td>
                    <td
                      className={`py-2.5 px-3 font-mono font-semibold ${isLoss ? 'text-rose-400' : 'text-emerald-300'}`}
                      style={isLoss ? { color: '#fb7185' } : undefined}
                    >
                      {coverageConfirmed ? formatCurrency(row.profit, row.cur) : 'Confirm Coverage'}
                      {isLoss && (
                        <span className="ml-1.5 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-200">
                          Loss
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-zinc-200">{formatPercent(row.margin)}</td>
                    <td className="py-2.5 pl-3 font-mono text-zinc-200">{formatPercent(row.roi)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="text-[11px] text-zinc-500 mt-2">
            Workspaces loaded: {workspaces.length}. Missing fees or missing expenses keep Net Income / Profit as &ldquo;Not Available&rdquo;.
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 5. FINANCIAL GOALS & PLANNING CALCULATOR TAB                               */
/* ========================================================================== */

export function GoalsAndPlannerTabView({
  goals,
  incomes,
  workspaces,
  onSaveGoal,
  onDeleteGoal,
}: {
  goals: FinancialGoalRecord[];
  incomes: ManualIncomeRecord[];
  workspaces: WorkspaceApiRecord[];
  onSaveGoal: (g: FinancialGoalRecord) => void;
  onDeleteGoal: (id: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [goalType, setGoalType] = useState<FinancialGoalType>('Monthly Income Target');
  const [targetStr, setTargetStr] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [targetDate, setTargetDate] = useState(new Date().toISOString().slice(0, 10));
  const [workspaceId, setWorkspaceId] = useState('');

  // Editable Planning Scenario Calculator (completely isolated from real records)
  const [planCampaign, setPlanCampaign] = useState('500');
  const [planAffiliate, setPlanAffiliate] = useState('200');
  const [planUgc, setPlanUgc] = useState('300');
  const [planAiCost, setPlanAiCost] = useState('50');
  const [planSubs, setPlanSubs] = useState('40');
  const [planProdExp, setPlanProdExp] = useState('110');
  const [targetProfit, setTargetProfit] = useState('1500');

  const expIncome = (Number(planCampaign) || 0) + (Number(planAffiliate) || 0) + (Number(planUgc) || 0);
  const expCost = (Number(planAiCost) || 0) + (Number(planSubs) || 0) + (Number(planProdExp) || 0);
  const estProfit = expIncome - expCost;
  const reqIncome = (Number(targetProfit) || 0) + expCost;

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const t = Number(targetStr);
    if (!title.trim() || !Number.isFinite(t) || t <= 0) return;
    onSaveGoal({
      id: `goal_${Date.now()}`,
      title: title.trim(),
      goalType,
      targetAmount: t,
      currency,
      startDate: new Date().toISOString().slice(0, 10),
      targetDate,
      workspaceId: workspaceId || undefined,
      createdAt: new Date().toISOString(),
    });
    setTitle('');
    setTargetStr('');
  };

  return (
    <div className="space-y-5">
      {/* Goals */}
      <form onSubmit={handleCreateGoal} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Create Financial Goal (Session-Only)</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Goal Title *" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          <select value={goalType} onChange={(e) => setGoalType(e.target.value as FinancialGoalType)} className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
            {GOAL_TYPES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          <input type="number" step="0.01" value={targetStr} onChange={(e) => setTargetStr(e.target.value)} placeholder="Target *" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
            {SUPPORTED_CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button type="submit" className="rounded-lg bg-violet-600 px-3 py-2 font-medium text-white">Add Goal</button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-white" />
          <select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)} className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-white">
            <option value="">All Workspaces</option>
            {workspaces.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
          </select>
        </div>
      </form>

      {goals.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {goals.map((g) => {
            const matching = incomes.filter((i) => i.currency === g.currency && (!g.workspaceId || i.workspaceId === g.workspaceId));
            const recorded = matching.length > 0 ? sumMoney(matching.map((i) => i.grossAmount), g.currency) : null;
            const pct = calcGoalProgress(recorded, g.targetAmount);
            return (
              <div key={g.id} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold text-white">{g.title}</div>
                    <div className="text-[10px] text-zinc-400">{g.goalType} · Due {g.targetDate}</div>
                  </div>
                  <button type="button" onClick={() => onDeleteGoal(g.id)} className="text-rose-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-zinc-400">Recorded: {recorded != null ? formatCurrency(recorded, g.currency) : 'Not Available'}</span>
                  <span className="text-white">Target: {formatCurrency(g.targetAmount, g.currency)} ({formatPercent(pct)})</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Scenario Planning Calculator */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">Financial Planning Calculator</h3>
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] text-amber-200">
            Planning Estimate — Not Actual Financial Performance
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className="space-y-1"><span className="text-zinc-400">Expected Campaigns</span><input type="number" value={planCampaign} onChange={(e) => setPlanCampaign(e.target.value)} className="w-full rounded bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white" /></label>
          <label className="space-y-1"><span className="text-zinc-400">Expected Affiliates</span><input type="number" value={planAffiliate} onChange={(e) => setPlanAffiliate(e.target.value)} className="w-full rounded bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white" /></label>
          <label className="space-y-1"><span className="text-zinc-400">Expected UGC</span><input type="number" value={planUgc} onChange={(e) => setPlanUgc(e.target.value)} className="w-full rounded bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white" /></label>
          <label className="space-y-1"><span className="text-zinc-400">Target Profit</span><input type="number" value={targetProfit} onChange={(e) => setTargetProfit(e.target.value)} className="w-full rounded bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white" /></label>
          <label className="space-y-1"><span className="text-zinc-400">Expected AI Costs</span><input type="number" value={planAiCost} onChange={(e) => setPlanAiCost(e.target.value)} className="w-full rounded bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white" /></label>
          <label className="space-y-1"><span className="text-zinc-400">Expected Subscriptions</span><input type="number" value={planSubs} onChange={(e) => setPlanSubs(e.target.value)} className="w-full rounded bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white" /></label>
          <label className="space-y-1"><span className="text-zinc-400">Expected Production Exp.</span><input type="number" value={planProdExp} onChange={(e) => setPlanProdExp(e.target.value)} className="w-full rounded bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white" /></label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded bg-[#0c0e13] p-3">
            <div className="text-zinc-500 text-[10px]">Estimated Profit (Planning)</div>
            <div className={`font-mono font-bold mt-1 ${estProfit < 0 ? 'text-rose-400' : 'text-emerald-300'}`}>
              {formatCurrency(estProfit, 'USD')}
            </div>
          </div>
          <div className="rounded bg-[#0c0e13] p-3">
            <div className="text-zinc-500 text-[10px]">Required Income for Target Profit</div>
            <div className="font-mono font-bold text-white mt-1">{formatCurrency(reqIncome, 'USD')}</div>
          </div>
          <div className="rounded bg-[#0c0e13] p-3">
            <div className="text-zinc-500 text-[10px]">Total Planned Expenses</div>
            <div className="font-mono font-bold text-amber-300 mt-1">{formatCurrency(expCost, 'USD')}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 6. REPORTS, TRANSACTIONS & INTEGRATION HEALTH TAB                          */
/* ========================================================================== */

export function ReportsAndTransactionsTabView({
  incomes,
  expenses,
  payments,
  sources,
  onRetrySource,
}: {
  incomes: ManualIncomeRecord[];
  expenses: ManualExpenseRecord[];
  payments: ManualPaymentRecord[];
  sources: DataSourceHealth[];
  onRetrySource: (key: string) => void;
}) {
  const [reportType, setReportType] = useState('Profit & Loss Report');
  const [copied, setCopied] = useState(false);

  const summaryText = [
    `Clipflow Finance & Budgets — ${reportType}`,
    `Generated: ${new Date().toISOString()}`,
    `Verification: User-Reported Session Records (Not Externally Verified)`,
    `Income Records: ${incomes.length} | Expense Records: ${expenses.length} | Settlements: ${payments.length}`,
    `Data Sources:`,
    ...sources.map((s) => `- ${s.label}: ${s.status} (${s.recordCount ?? 'N/A'} records)`),
  ].join('\n');

  const handleExportCsv = () => {
    const headers = ['Type', 'Title', 'Category', 'Amount', 'Currency', 'Date', 'Status', 'Verification'];
    const rows: string[][] = [
      ...incomes.map((i) => ['Income', i.title, i.category, String(i.grossAmount), i.currency, i.incomeDate, i.paymentStatus, i.verification]),
      ...expenses.map((e) => ['Expense', e.title, e.category, String(e.amount), e.currency, e.expenseDate, e.paymentStatus, e.verification]),
      ...payments.map((p) => ['Settlement', p.targetTitle, p.settlementType, String(p.amount), p.currency, p.paymentDate, 'Settled', p.verification]),
    ];
    const csv = [headers, ...rows].map((r) => r.map(sanitizeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clipflow-finance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const payload = {
      reportType,
      exportedAt: new Date().toISOString(),
      notice: 'Session-only user-reported financial records. Sensitive credentials excluded.',
      incomes,
      expenses,
      payments,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clipflow-finance-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">Financial Reports &amp; Exports</h3>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-white"
          >
            <option>Profit &amp; Loss Report</option>
            <option>Monthly Income Report</option>
            <option>Expense Report</option>
            <option>Cash Flow Report</option>
            <option>Budget Utilization Report</option>
            <option>AI Cost Report</option>
            <option>Subscription Report</option>
            <option>Payment Ledger Report</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white">
            <Download className="w-3.5 h-3.5" /> Export CSV (Formula-Safe)
          </button>
          <button type="button" onClick={handleExportJson} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200">
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(summaryText);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Summary Copied' : 'Copy Summary'}
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200">
            <Printer className="w-3.5 h-3.5" /> Print-Friendly
          </button>
        </div>
      </div>

      {/* Data Availability & Integration Health */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white">Data Availability &amp; Integration Health</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-zinc-500">
                <th className="py-2 pr-3">Source</th>
                <th className="py-2 px-3">Endpoint</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3">Records</th>
                <th className="py-2 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {sources.map((s) => (
                <tr key={s.key}>
                  <td className="py-2 pr-3 text-white font-medium">{s.label}</td>
                  <td className="py-2 px-3 font-mono text-zinc-400">{s.endpoint || 'Session-Only'}</td>
                  <td className="py-2 px-3">
                    <span className={s.status === 'Available' ? 'text-emerald-300 inline-flex items-center gap-1' : 'text-amber-300 inline-flex items-center gap-1'}>
                      {s.status === 'Available' ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                      {s.status}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-mono text-zinc-300">{s.recordCount ?? 'N/A'}</td>
                  <td className="py-2 pl-3 text-right">
                    {s.endpoint && (
                      <button type="button" onClick={() => onRetrySource(s.key)} className="text-violet-300 hover:underline">
                        Retry
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
