'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Wallet,
  RefreshCw,
  Plus,
  Upload,
  Download,
  Sparkles,
  Copy,
  Check,
  AlertTriangle,
  Info,
  ExternalLink,
} from 'lucide-react';
import {
  type FinanceTab,
  type DataSourceHealth,
  type SourceHealthStatus,
  type ManualIncomeRecord,
  type ManualExpenseRecord,
  type BudgetRecord,
  type SubscriptionRecord,
  type ManualPaymentRecord,
  type FinancialGoalRecord,
  type DeterministicFinanceInsight,
  type EarningsApiResponse,
  type AIBudgetApiRecord,
  type AIGenerationApiRecord,
  type ProjectApiRecord,
  type WorkspaceApiRecord,
  type CampaignApiRecord,
  type SettingsApiRecord,
  FINANCE_TAB_ITEMS,
  VERIFIED_ROUTES,
  formatCurrency,
  formatPercent,
  parseNumericString,
} from './financeConstants';
import {
  sumMoney,
  addMoney,
  calcNetIncome,
  calcNetProfit,
  calcBudgetUtilization,
  calcNetSettledPayments,
  advanceRenewalDate,
} from './financeMetrics';
import { FinanceBarChart, FinanceTimeSeriesChart } from './FinanceCharts';
import FinanceFilterToolbar, {
  DEFAULT_FINANCE_FILTERS,
  type FinanceFilterState,
} from './FinanceFilterToolbar';
import {
  ManualIncomeModal,
  ManualExpenseModal,
  BudgetModal,
  PaymentSettlementModal,
  FinanceImportModal,
} from './FinanceModals';
import {
  BudgetsTabView,
  AICostsTabView,
  SubscriptionsTabView,
} from './FinanceBudgetsAndSubs';
import {
  IncomeTabView,
  ExpensesTabView,
  PaymentsTabView,
  ProfitabilityTabView,
  GoalsAndPlannerTabView,
  ReportsAndTransactionsTabView,
} from './FinanceSubTabs';

const INITIAL_SOURCES: DataSourceHealth[] = [
  { key: 'earnings', label: 'Submission Earnings', endpoint: '/api/earnings', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'submissions', label: 'Submissions', endpoint: '/api/submissions', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'aiBudget', label: 'AI Budget', endpoint: '/api/ai/budget', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'aiHistory', label: 'AI History (30)', endpoint: '/api/ai/history', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'projects', label: 'Projects', endpoint: '/api/projects', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'workspaces', label: 'Workspaces', endpoint: '/api/workspaces', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'campaigns', label: 'Campaigns', endpoint: '/api/campaigns', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'settings', label: 'Payout Preference', endpoint: '/api/settings', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'clipping', label: 'Clipping Studio', endpoint: '/api/clipping', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'ugc', label: 'UGC Studio', endpoint: '/api/ugc', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'financeTransactions', label: 'Finance Ledger', endpoint: '/api/finance/transactions?limit=100', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'financeBudgets', label: 'Finance Budgets', endpoint: '/api/finance/budgets', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'financeSubscriptions', label: 'Subscriptions', endpoint: '/api/finance/subscriptions', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
  { key: 'financeGoals', label: 'Financial Goals', endpoint: '/api/finance/goals', status: 'Loading', statusCode: null, recordCount: null, lastUpdatedAt: null },
];

function classifyHttp(code: number): SourceHealthStatus {
  if (code === 401) return 'Authentication Required';
  if (code === 403) return 'Authorization Denied';
  if (code === 404) return 'Integration Pending';
  return 'API Error';
}

function getDateRange(filters: FinanceFilterState): { start: string | null; end: string | null } {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString().slice(0, 10);

  switch (filters.datePreset) {
    case 'today':
      return { start: today, end: today };
    case '7d':
      return { start: daysAgo(7), end: today };
    case '30d':
      return { start: daysAgo(30), end: today };
    case '90d':
      return { start: daysAgo(90), end: today };
    case 'this_month':
      return { start: `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-01`, end: today };
    case 'prev_month': {
      const firstThis = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const lastPrev = new Date(firstThis.getTime() - 86400000);
      const firstPrev = new Date(Date.UTC(lastPrev.getUTCFullYear(), lastPrev.getUTCMonth(), 1));
      return { start: firstPrev.toISOString().slice(0, 10), end: lastPrev.toISOString().slice(0, 10) };
    }
    case 'this_year':
      return { start: `${now.getUTCFullYear()}-01-01`, end: today };
    case 'custom':
      return { start: filters.customStart || null, end: filters.customEnd || null };
    case 'all':
    default:
      return { start: null, end: null };
  }
}

export default function FinanceAndBudgetsPage() {
  const [activeTab, setActiveTab] = useState<FinanceTab>('overview');
  const [filters, setFilters] = useState<FinanceFilterState>(DEFAULT_FINANCE_FILTERS);
  const [sources, setSources] = useState<DataSourceHealth[]>(INITIAL_SOURCES);

  // Persisted API slices
  const [earningsApi, setEarningsApi] = useState<EarningsApiResponse | null>(null);
  const [aiBudget, setAiBudget] = useState<AIBudgetApiRecord | null>(null);
  const [aiHistory, setAiHistory] = useState<AIGenerationApiRecord[]>([]);
  const [projects, setProjects] = useState<ProjectApiRecord[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceApiRecord[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignApiRecord[]>([]);
  const [settings, setSettings] = useState<SettingsApiRecord | null>(null);

  // Session-only shared financial state
  const [incomes, setIncomes] = useState<ManualIncomeRecord[]>([]);
  const [expenses, setExpenses] = useState<ManualExpenseRecord[]>([]);
  const [budgets, setBudgets] = useState<BudgetRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [payments, setPayments] = useState<ManualPaymentRecord[]>([]);
  const [goals, setGoals] = useState<FinancialGoalRecord[]>([]);

  // Modals
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<ManualIncomeRecord | null>(null);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ManualExpenseRecord | null>(null);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetRecord | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [settleTarget, setSettleTarget] = useState<{
    income: ManualIncomeRecord;
    alreadySettled: number;
  } | null>(null);

  // AI prompt editor
  const [customAiPrompt, setCustomAiPrompt] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const hasSessionData =
    incomes.length > 0 ||
    expenses.length > 0 ||
    budgets.length > 0 ||
    subscriptions.length > 0 ||
    payments.length > 0 ||
    goals.length > 0;

  useEffect(() => {
    if (!hasSessionData) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasSessionData]);

  const updateSource = useCallback((key: string, patch: Partial<DataSourceHealth>) => {
    setSources((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  }, []);

  const fetchOneSource = useCallback(
    async (key: string) => {
      const target = INITIAL_SOURCES.find((s) => s.key === key);
      if (!target?.endpoint) return;
      updateSource(key, { status: 'Loading', errorMessage: undefined });

      try {
        const res = await fetch(target.endpoint, { cache: 'no-store' });
        if (!res.ok) {
          updateSource(key, {
            status: classifyHttp(res.status),
            statusCode: res.status,
            recordCount: null,
            lastUpdatedAt: new Date().toISOString(),
            errorMessage: `HTTP ${res.status}`,
          });
          return;
        }

        const json = await res.json();
        let count: number | null = null;
        switch (key) {
          case 'earnings':
            setEarningsApi(json as EarningsApiResponse);
            count = Array.isArray(json?.transactions) ? json.transactions.length : 0;
            break;
          case 'submissions':
            count = Array.isArray(json?.data) ? json.data.length : 0;
            break;
          case 'aiBudget':
            setAiBudget((json?.data || null) as AIBudgetApiRecord | null);
            count = json?.data ? 1 : 0;
            break;
          case 'aiHistory': {
            const list = Array.isArray(json?.data) ? json.data : [];
            setAiHistory(list);
            count = list.length;
            break;
          }
          case 'projects': {
            const list = Array.isArray(json?.projects) ? json.projects : Array.isArray(json) ? json : [];
            setProjects(list);
            count = list.length;
            break;
          }
          case 'workspaces': {
            const list = Array.isArray(json?.workspaces) ? json.workspaces : Array.isArray(json) ? json : [];
            setWorkspaces(list);
            count = list.length;
            break;
          }
          case 'campaigns': {
            const list = Array.isArray(json?.campaigns) ? json.campaigns : Array.isArray(json) ? json : [];
            setCampaigns(list);
            count = list.length;
            break;
          }
          case 'settings':
            setSettings((json?.data || null) as SettingsApiRecord | null);
            count = json?.data ? 1 : 0;
            break;
          case 'clipping':
            count = Array.isArray(json?.jobs) ? json.jobs.length : Array.isArray(json?.sessions) ? json.sessions.length : 0;
            break;
          case 'ugc':
            count = Array.isArray(json?.briefs) ? json.briefs.length : Array.isArray(json?.projects) ? json.projects.length : 0;
            break;
          case 'financeTransactions': {
            const rows = Array.isArray(json?.data) ? json.data : [];
            setIncomes(
              rows
                .filter((r: { type?: string }) => r.type === 'income')
                .map((r: Record<string, unknown>) => ({
                  ...r,
                  incomeDate: r.transactionDate,
                })) as ManualIncomeRecord[]
            );
            setExpenses(
              rows
                .filter((r: { type?: string }) => r.type === 'expense')
                .map((r: Record<string, unknown>) => ({
                  ...r,
                  amount: r.grossAmount,
                  expenseDate: r.transactionDate,
                })) as ManualExpenseRecord[]
            );
            count = rows.length;
            break;
          }
          case 'financeBudgets': {
            const rows = Array.isArray(json?.data) ? json.data : [];
            setBudgets(rows as BudgetRecord[]);
            count = rows.length;
            break;
          }
          case 'financeSubscriptions': {
            const rows = Array.isArray(json?.data) ? json.data : [];
            setSubscriptions(rows as SubscriptionRecord[]);
            count = rows.length;
            break;
          }
          case 'financeGoals': {
            const rows = Array.isArray(json?.data) ? json.data : [];
            setGoals(rows as FinancialGoalRecord[]);
            count = rows.length;
            break;
          }
        }

        updateSource(key, {
          status: count === 0 ? 'No Records' : 'Available',
          statusCode: res.status,
          recordCount: count,
          lastUpdatedAt: new Date().toISOString(),
          errorMessage: undefined,
        });
      } catch (err) {
        updateSource(key, {
          status: 'Invalid Response',
          statusCode: null,
          recordCount: null,
          lastUpdatedAt: new Date().toISOString(),
          errorMessage: err instanceof Error ? err.message : 'Network error',
        });
      }
    },
    [updateSource],
  );

  const loadAll = useCallback(async () => {
    await Promise.all(INITIAL_SOURCES.map((s) => fetchOneSource(s.key)));
  }, [fetchOneSource]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      await Promise.all(INITIAL_SOURCES.map((s) => fetchOneSource(s.key)));
    });
    return () => {
      cancelled = true;
    };
  }, [fetchOneSource]);

  const { start: dateStart, end: dateEnd } = useMemo(() => getDateRange(filters), [filters]);
  const invalidCustomRange =
    filters.datePreset === 'custom' &&
    Boolean(filters.customStart) &&
    Boolean(filters.customEnd) &&
    filters.customStart > filters.customEnd;

  const filteredIncomes = useMemo(() => {
    if (invalidCustomRange) return [];
    const q = filters.search.trim().toLowerCase();
    return incomes.filter((r) => {
      if (filters.sourceFilter === 'API') return false;
      if (filters.workspaceId !== 'all' && r.workspaceId !== filters.workspaceId) return false;
      if (filters.currency !== 'All' && r.currency !== filters.currency) return false;
      if (dateStart && r.incomeDate < dateStart) return false;
      if (dateEnd && r.incomeDate > dateEnd) return false;
      if (q && !`${r.title} ${r.category} ${r.sourceName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [incomes, filters, dateStart, dateEnd, invalidCustomRange]);

  const filteredExpenses = useMemo(() => {
    if (invalidCustomRange) return [];
    const q = filters.search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (filters.sourceFilter === 'API') return false;
      if (filters.workspaceId !== 'all' && e.workspaceId !== filters.workspaceId) return false;
      if (filters.currency !== 'All' && e.currency !== filters.currency) return false;
      if (dateStart && e.expenseDate < dateStart) return false;
      if (dateEnd && e.expenseDate > dateEnd) return false;
      if (q && !`${e.title} ${e.category} ${e.vendor}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [expenses, filters, dateStart, dateEnd, invalidCustomRange]);

  // Top KPI calculations (USD-scoped for top cards; multi-currency separated in Profitability)
  const kpi = useMemo(() => {
    const usdIncomes = filteredIncomes.filter((i) => i.currency === 'USD');
    const usdExpenses = filteredExpenses.filter((e) => e.currency === 'USD');

    const manualUsdIncome =
      usdIncomes.length > 0
        ? sumMoney(
            usdIncomes.map((i) => calcNetIncome(i.grossAmount, i.fees, i.feesConfirmedZero, 'USD') ?? i.grossAmount),
            'USD',
          )
        : null;
    const apiYield = earningsApi?.summary?.lifetimeYield ?? null;
    const recordedIncomeUsd =
      manualUsdIncome != null || apiYield != null
        ? addMoney(manualUsdIncome ?? 0, apiYield ?? 0, 'USD')
        : null;

    const usdPayments = payments.filter((p) => p.currency === 'USD' && p.targetKind === 'income');
    const receivedPaymentsUsd =
      usdPayments.length > 0 ? calcNetSettledPayments(usdPayments, 'USD') : null;

    const apiPending = earningsApi?.summary?.lockedEscrow ?? null;
    const pendingPaymentsUsd = apiPending;

    const manualUsdExp = usdExpenses.length > 0 ? sumMoney(usdExpenses.map((e) => e.amount), 'USD') : null;
    const aiSpendUsd = aiBudget ? aiBudget.spentUsd : null;
    const recordedExpensesUsd =
      manualUsdExp != null || aiSpendUsd != null
        ? addMoney(manualUsdExp ?? 0, aiSpendUsd ?? 0, 'USD')
        : null;

    const recordedNetProfitUsd = calcNetProfit(recordedIncomeUsd, recordedExpensesUsd, 'USD');

    const activeUsdBudget = budgets.find((b) => !b.archived && b.currency === 'USD');
    const budgetUtil = activeUsdBudget
      ? calcBudgetUtilization(manualUsdExp, activeUsdBudget.allocatedAmount)
      : aiBudget && aiBudget.monthlyLimitUsd > 0
        ? calcBudgetUtilization(aiBudget.spentUsd, aiBudget.monthlyLimitUsd)
        : null;

    const estPipelineVals = projects
      .filter((p) => filters.workspaceId === 'all' || p.workspaceId === filters.workspaceId)
      .map((p) => parseNumericString(p.estPayout))
      .filter((n): n is number => n != null);
    const estPipeline = estPipelineVals.length > 0 ? sumMoney(estPipelineVals, 'USD') : null;

    return {
      recordedIncomeUsd,
      receivedPaymentsUsd,
      pendingPaymentsUsd,
      recordedExpensesUsd,
      recordedNetProfitUsd,
      budgetUtil,
      aiSpendUsd,
      estPipeline,
    };
  }, [filteredIncomes, filteredExpenses, earningsApi, payments, aiBudget, budgets, projects, filters.workspaceId]);

  // Overview charts (only genuine data)
  const incomeVsExpChart = useMemo(() => {
    const items = [];
    if (kpi.recordedIncomeUsd != null) {
      items.push({ label: 'Recorded Income (USD)', value: kpi.recordedIncomeUsd, colorClass: 'bg-emerald-500' });
    }
    if (kpi.recordedExpensesUsd != null) {
      items.push({ label: 'Recorded Expenses (USD)', value: kpi.recordedExpensesUsd, colorClass: 'bg-amber-500' });
    }
    if (kpi.recordedNetProfitUsd != null) {
      items.push({ label: 'Recorded Net Profit (USD)', value: kpi.recordedNetProfitUsd });
    }
    return items;
  }, [kpi]);

  const expenseDistChart = useMemo(() => {
    const map = new Map<string, number>();
    filteredExpenses
      .filter((e) => e.currency === 'USD')
      .forEach((e) => map.set(e.category, addMoney(map.get(e.category) || 0, e.amount, 'USD')));
    return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
  }, [filteredExpenses]);

  const profitTimeSeries = useMemo(() => {
    const dates = new Set<string>([
      ...filteredIncomes.filter((i) => i.currency === 'USD').map((i) => i.incomeDate),
      ...filteredExpenses.filter((e) => e.currency === 'USD').map((e) => e.expenseDate),
    ]);
    return Array.from(dates)
      .sort()
      .map((d) => {
        const inc = sumMoney(
          filteredIncomes.filter((i) => i.currency === 'USD' && i.incomeDate === d).map((i) => i.grossAmount),
          'USD',
        );
        const exp = sumMoney(
          filteredExpenses.filter((e) => e.currency === 'USD' && e.expenseDate === d).map((e) => e.amount),
          'USD',
        );
        return { dateLabel: d, value: inc - exp };
      });
  }, [filteredIncomes, filteredExpenses]);

  // Deterministic Rule-Based Insights
  const insights = useMemo<DeterministicFinanceInsight[]>(() => {
    const out: DeterministicFinanceInsight[] = [];
    if (kpi.recordedNetProfitUsd != null && kpi.recordedNetProfitUsd < 0) {
      out.push({
        id: 'net-loss',
        severity: 'warning',
        title: 'Recorded Expenses Exceed Recorded Income (USD)',
        supportingRecord: 'USD P&L Summary',
        metric: formatCurrency(kpi.recordedNetProfitUsd, 'USD'),
        reason: 'Recorded Net Profit is negative.',
        suggestedAction: 'Review expenses and confirm coverage in Profitability.',
      });
    }
    if (kpi.budgetUtil != null && kpi.budgetUtil >= 80) {
      out.push({
        id: 'budget-warn',
        severity: 'warning',
        title: `Budget Utilization at ${kpi.budgetUtil.toFixed(1)}%`,
        supportingRecord: 'Active Budget',
        metric: formatPercent(kpi.budgetUtil),
        reason: 'Budget utilization reached or exceeded 80%.',
        suggestedAction: 'Inspect attributed expenses in Budgets.',
      });
    }
    if (subscriptions.length > 0) {
      out.push({
        id: 'sub-renewals',
        severity: 'info',
        title: `${subscriptions.length} Tracked Subscription(s)`,
        supportingRecord: subscriptions[0].name,
        metric: `Next: ${subscriptions[0].nextRenewalDate}`,
        reason: 'Active recurring software commitments exist in session.',
        suggestedAction: 'Review renewal dates in Subscriptions.',
      });
    }
    if (out.length === 0) {
      out.push({
        id: 'no-risk',
        severity: 'info',
        title: 'No Deterministic Financial Risk Alerts',
        supportingRecord: 'Loaded Financial State',
        metric: '0 alerts',
        reason: 'No net loss or budget overrun detected in currently loaded records.',
        suggestedAction: 'Add income, expenses, or budgets to track real-time alerts.',
      });
    }
    return out;
  }, [kpi.recordedNetProfitUsd, kpi.budgetUtil, subscriptions]);

  const defaultAiPrompt = useMemo(() => {
    return [
      'Analyze my Clipflow Studio creator financial snapshot (non-sensitive summary):',
      `- Recorded USD Income: ${formatCurrency(kpi.recordedIncomeUsd, 'USD')}`,
      `- Recorded USD Expenses: ${formatCurrency(kpi.recordedExpensesUsd, 'USD')}`,
      `- Recorded USD Net Profit: ${formatCurrency(kpi.recordedNetProfitUsd, 'USD')}`,
      `- Tracked Subscriptions: ${subscriptions.length} | Active Budgets: ${budgets.filter((b) => !b.archived).length}`,
      'Suggest 3 practical ways to optimize expenses, budgets, and creator ROI.',
    ].join('\n');
  }, [kpi, subscriptions.length, budgets]);

  const effectiveAiPrompt = customAiPrompt || defaultAiPrompt;

  const kpiCards: Array<{
    label: string;
    value: string;
    subtext: string;
    tab: FinanceTab;
    negative?: boolean;
  }> = [
    {
      label: 'Recorded Income',
      value: formatCurrency(kpi.recordedIncomeUsd, 'USD'),
      subtext: 'Manual USD + Submission-Derived (not cash)',
      tab: 'income',
    },
    {
      label: 'Received Payments',
      value: formatCurrency(kpi.receivedPaymentsUsd, 'USD'),
      subtext: 'User-reported settled receipts only',
      tab: 'payments',
    },
    {
      label: 'Pending Payments',
      value: formatCurrency(kpi.pendingPaymentsUsd, 'USD'),
      subtext: 'Rewards Pending Review (unverified)',
      tab: 'payments',
    },
    {
      label: 'Recorded Expenses',
      value: formatCurrency(kpi.recordedExpensesUsd, 'USD'),
      subtext: 'Manual USD + AI spend (partial coverage)',
      tab: 'expenses',
    },
    {
      label: 'Recorded Net Profit',
      value: formatCurrency(kpi.recordedNetProfitUsd, 'USD'),
      subtext: 'USD Net Income minus USD Expenses',
      tab: 'profitability',
      negative: kpi.recordedNetProfitUsd != null && kpi.recordedNetProfitUsd < 0,
    },
    {
      label: 'Budget Utilization',
      value: formatPercent(kpi.budgetUtil),
      subtext: 'Eligible expenses / allocated budget',
      tab: 'budgets',
    },
    {
      label: 'Recorded AI Spending',
      value: formatCurrency(kpi.aiSpendUsd, 'USD'),
      subtext: 'From /api/ai/budget (not provider invoice)',
      tab: 'ai_costs',
    },
    {
      label: 'Estimated Pipeline Value',
      value: formatCurrency(kpi.estPipeline, 'USD'),
      subtext: 'Project estPayout (not realized income)',
      tab: 'income',
    },
  ];

  const earningsSource = sources.find((s) => s.key === 'earnings');
  const aiBudgetSource = sources.find((s) => s.key === 'aiBudget');
  const aiHistorySource = sources.find((s) => s.key === 'aiHistory');
  const availableCount = sources.filter((s) => s.status === 'Available' || s.status === 'No Records').length;

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <Wallet className="w-6 h-6 text-violet-400" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Finance &amp; Budgets</h1>
            <span className="text-[11px] rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-violet-200">
              {availableCount}/{sources.length} APIs Ready
            </span>
          </div>
          <p className="text-sm text-zinc-400 mt-1">
            Manage creator earnings, expenses, budgets and profitability in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={loadAll} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200 hover:bg-white/5">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingIncome(null);
              setIncomeModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-medium text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Add Income
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200 hover:bg-white/5"
          >
            <Plus className="w-3.5 h-3.5" /> Add Expense
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingBudget(null);
              setBudgetModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200 hover:bg-white/5"
          >
            <Plus className="w-3.5 h-3.5" /> Create Budget
          </button>
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200 hover:bg-white/5"
          >
            <Upload className="w-3.5 h-3.5" /> Import
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 hover:bg-emerald-500/20"
          >
            <Download className="w-3.5 h-3.5" /> Export Report
          </button>
        </div>
      </div>

      {/* Session-Only Warning Banner */}
      {hasSessionData && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Session-Only Notice:</strong> Manual income, expenses, budgets, subscriptions, settlements, and goals are stored in browser memory only and will be lost on page refresh. Export your data before leaving.
          </span>
          <button type="button" onClick={() => setActiveTab('reports')} className="underline text-white font-medium">
            Export Now →
          </button>
        </div>
      )}

      {/* 8 Clickable KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {kpiCards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => setActiveTab(c.tab)}
            className={`text-left rounded-xl border p-4 transition-colors hover:border-violet-500/50 ${
              activeTab === c.tab ? 'border-violet-500/40 bg-[#16171d]' : 'border-white/10 bg-[#121215]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-zinc-400">{c.label}</span>
              <span className="text-[10px] text-violet-300">Open →</span>
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <div
                className={`text-xl font-bold font-mono ${c.negative ? 'text-rose-400' : 'text-white'}`}
                style={c.negative ? { color: '#fb7185' } : undefined}
              >
                {c.value}
              </div>
              {c.negative && (
                <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                  Loss
                </span>
              )}
            </div>
            <div className="text-[11px] text-zinc-500 mt-1">{c.subtext}</div>
          </button>
        ))}
      </div>

      {/* Shared Filters */}
      <FinanceFilterToolbar filters={filters} onChange={setFilters} workspaces={workspaces} />

      {/* 10 Internal Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-white/10">
        {FINANCE_TAB_ITEMS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === t.id ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Source Coverage Strip */}
          <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">Financial Data Sources (Independent Fetching)</span>
              <button type="button" onClick={() => setActiveTab('reports')} className="text-violet-300 hover:underline">
                View Health Table →
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {sources.map((s) => (
                <div
                  key={s.key}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] ${
                    s.status === 'Available' || s.status === 'No Records'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  <span>{s.label}</span>
                  <span className="opacity-75">{s.status}</span>
                  {s.status !== 'Available' && s.status !== 'No Records' && s.status !== 'Loading' && (
                    <button type="button" onClick={() => fetchOneSource(s.key)} className="underline text-white">
                      Retry
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FinanceBarChart
              title="Income vs Expenses vs Net Profit (USD)"
              dataSource="User-Reported Session + /api/earnings + /api/ai/budget"
              currency="USD"
              items={incomeVsExpChart}
            />
            <FinanceBarChart
              title="Expense Distribution by Category (USD)"
              dataSource="User-Reported Session Expenses"
              currency="USD"
              items={expenseDistChart}
              emptyMessage="No USD expenses recorded yet."
            />
          </div>

          <FinanceTimeSeriesChart
            title="User-Reported Net Profit Over Time (USD)"
            dataSource="Dated User-Reported Income & Expenses"
            currency="USD"
            points={profitTimeSeries}
          />

          {/* Insights & AI Financial Assistant */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Financial Insights</h3>
                <span className="text-[10px] rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-zinc-300">
                  Rule-Based — Not AI-Generated
                </span>
              </div>
              <div className="space-y-2">
                {insights.map((ins) => (
                  <div
                    key={ins.id}
                    className={`rounded-lg border p-3 text-xs space-y-1 ${
                      ins.severity === 'warning'
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-100'
                        : 'border-white/10 bg-[#0c0e13] text-zinc-200'
                    }`}
                  >
                    <div className="font-semibold flex items-center gap-1.5">
                      {ins.severity === 'warning' ? <AlertTriangle className="w-3.5 h-3.5" /> : <Info className="w-3.5 h-3.5 text-violet-300" />}
                      <span>{ins.title}</span>
                    </div>
                    <p className="text-[11px] opacity-90">{ins.reason} {ins.suggestedAction}</p>
                    <div className="text-[10px] opacity-70">{ins.supportingRecord} · {ins.metric}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-violet-400" />
                  <h3 className="text-sm font-semibold text-white">AI Financial Assistant (Integration Pending)</h3>
                </div>
                <Link href={VERIFIED_ROUTES.aiAssistant} className="text-xs text-violet-300 hover:underline inline-flex items-center gap-1">
                  Open AI Assistant <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
              <p className="text-xs text-zinc-400">
                Review or redact sensitive amounts before copying to AI Assistant. Private records are never sent automatically.
              </p>
              <textarea
                rows={5}
                value={effectiveAiPrompt}
                onChange={(e) => setCustomAiPrompt(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 text-[11px] text-zinc-200 font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(effectiveAiPrompt);
                  setCopiedPrompt(true);
                  setTimeout(() => setCopiedPrompt(false), 1500);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedPrompt ? 'Prompt Copied' : 'Copy Editable Prompt'}
              </button>
            </div>
          </div>

          {/* Safe Cross-Module Navigation */}
          <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2 text-xs">
            <div className="font-semibold text-white">Connected Creator Modules</div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Campaigns', href: VERIFIED_ROUTES.campaigns },
                { label: 'Submissions', href: VERIFIED_ROUTES.submissions },
                { label: 'Affiliates', href: VERIFIED_ROUTES.affiliates },
                { label: 'UGC Studio', href: VERIFIED_ROUTES.ugc },
                { label: 'Clipping Studio', href: VERIFIED_ROUTES.clipping },
                { label: 'Projects', href: VERIFIED_ROUTES.projects },
                { label: 'Workspaces', href: VERIFIED_ROUTES.workspaces },
                { label: 'Analytics', href: VERIFIED_ROUTES.analytics },
                { label: 'Calendar & Publish', href: VERIFIED_ROUTES.calendar },
                { label: 'Social Accounts', href: VERIFIED_ROUTES.channels },
                { label: 'Asset Library', href: VERIFIED_ROUTES.assets },
                { label: 'Learning Hub', href: VERIFIED_ROUTES.learning },
                { label: 'Settings (Payout Pref)', href: VERIFIED_ROUTES.settings },
              ].map((m) => (
                <Link key={m.href} href={m.href} className="rounded-lg border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-zinc-300 hover:text-white hover:border-violet-500/40">
                  {m.label} →
                </Link>
              ))}
              <span className="rounded-lg border border-white/5 bg-[#0c0e13] px-2.5 py-1 text-zinc-500">
                Background Jobs (/jobs/[id] unavailable)
              </span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'income' && (
        <IncomeTabView
          incomes={filteredIncomes}
          payments={payments}
          earningsApi={earningsApi}
          earningsError={
            earningsSource && earningsSource.status !== 'Available' && earningsSource.status !== 'No Records'
              ? earningsSource.errorMessage || earningsSource.status
              : null
          }
          onRetryEarnings={() => fetchOneSource('earnings')}
          onAddIncome={() => {
            setEditingIncome(null);
            setIncomeModalOpen(true);
          }}
          onEditIncome={(r) => {
            setEditingIncome(r);
            setIncomeModalOpen(true);
          }}
          onDeleteIncome={(id) => setIncomes((prev) => prev.filter((i) => i.id !== id))}
          onSettleIncome={(income, alreadySettled) => setSettleTarget({ income, alreadySettled })}
        />
      )}

      {activeTab === 'expenses' && (
        <ExpensesTabView
          expenses={filteredExpenses}
          onAddExpense={() => {
            setEditingExpense(null);
            setExpenseModalOpen(true);
          }}
          onEditExpense={(e) => {
            setEditingExpense(e);
            setExpenseModalOpen(true);
          }}
          onDeleteExpense={(id) => setExpenses((prev) => prev.filter((e) => e.id !== id))}
          onDuplicateExpense={(e) =>
            setExpenses((prev) => [
              { ...e, id: `exp_${Date.now()}`, title: `${e.title} (Copy)`, createdAt: new Date().toISOString() },
              ...prev,
            ])
          }
          onMarkPaid={(id) =>
            setExpenses((prev) =>
              prev.map((e) => (e.id === id ? { ...e, paymentStatus: 'Paid — User Reported' } : e)),
            )
          }
        />
      )}

      {activeTab === 'budgets' && (
        <BudgetsTabView
          budgets={budgets}
          expenses={filteredExpenses}
          workspaces={workspaces}
          onCreateBudget={() => {
            setEditingBudget(null);
            setBudgetModalOpen(true);
          }}
          onEditBudget={(b) => {
            setEditingBudget(b);
            setBudgetModalOpen(true);
          }}
          onDuplicateBudget={(b) =>
            setBudgets((prev) => [
              { ...b, id: `bdg_${Date.now()}`, name: `${b.name} (Copy)`, createdAt: new Date().toISOString() },
              ...prev,
            ])
          }
          onArchiveBudget={(id) =>
            setBudgets((prev) => prev.map((b) => (b.id === id ? { ...b, archived: true } : b)))
          }
        />
      )}

      {activeTab === 'ai_costs' && (
        <AICostsTabView
          aiBudget={aiBudget}
          aiHistory={aiHistory}
          budgetError={
            aiBudgetSource && aiBudgetSource.status !== 'Available' && aiBudgetSource.status !== 'No Records'
              ? aiBudgetSource.errorMessage || aiBudgetSource.status
              : null
          }
          historyError={
            aiHistorySource && aiHistorySource.status !== 'Available' && aiHistorySource.status !== 'No Records'
              ? aiHistorySource.errorMessage || aiHistorySource.status
              : null
          }
          onRetryBudget={() => fetchOneSource('aiBudget')}
          onRetryHistory={() => fetchOneSource('aiHistory')}
          onBudgetUpdated={(next) => setAiBudget(next)}
        />
      )}

      {activeTab === 'subscriptions' && (
        <SubscriptionsTabView
          subscriptions={subscriptions}
          expenses={expenses}
          onSaveSubscription={(sub) =>
            setSubscriptions((prev) => {
              const idx = prev.findIndex((s) => s.id === sub.id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = sub;
                return next;
              }
              return [sub, ...prev];
            })
          }
          onDeleteSubscription={(id) => setSubscriptions((prev) => prev.filter((s) => s.id !== id))}
          onRecordRenewal={(sub) => {
            const exists = expenses.some(
              (e) => e.linkedSubscriptionId === sub.id && e.expenseDate === sub.nextRenewalDate,
            );
            if (!exists) {
              setExpenses((prev) => [
                {
                  id: `exp_sub_${Date.now()}`,
                  title: `${sub.name} Renewal`,
                  category: 'AI Tool Subscriptions',
                  vendor: sub.provider,
                  amount: sub.billingAmount,
                  currency: sub.currency,
                  expenseDate: sub.nextRenewalDate,
                  paymentStatus: 'Paid — User Reported',
                  isRecurring: true,
                  linkedSubscriptionId: sub.id,
                  verification: 'User-Reported — Not Externally Verified',
                  sourceOrigin: 'manual_entry',
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
            }
            const nextDate = advanceRenewalDate(sub.nextRenewalDate, sub.cycle, sub.customCycleDays);
            setSubscriptions((prev) =>
              prev.map((s) => (s.id === sub.id ? { ...s, nextRenewalDate: nextDate } : s)),
            );
          }}
        />
      )}

      {activeTab === 'payments' && (
        <PaymentsTabView
          earningsApi={earningsApi}
          incomes={filteredIncomes}
          payments={payments}
          settings={settings}
          onSettleIncome={(income, alreadySettled) => setSettleTarget({ income, alreadySettled })}
        />
      )}

      {activeTab === 'profitability' && (
        <ProfitabilityTabView
          incomes={filteredIncomes}
          expenses={filteredExpenses}
          workspaces={workspaces}
        />
      )}

      {activeTab === 'goals' && (
        <GoalsAndPlannerTabView
          goals={goals}
          incomes={filteredIncomes}
          workspaces={workspaces}
          onSaveGoal={async (g) => {
            const res = await fetch('/api/finance/goals', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                workspaceId: g.workspaceId || undefined,
                title: g.title,
                targetAmount: g.targetAmount,
                currentAmount: 0,
                currency: g.currency || 'USD',
                targetDate: g.targetDate || null,
                status: 'Active',
                notes: g.notes || '',
              }),
            });
            const j = await res.json().catch(() => ({}));
            if (res.ok && j.data) {
              setGoals((prev) => [j.data, ...prev]);
            }
          }}
          onDeleteGoal={async (id) => {
            const res = await fetch(`/api/finance/goals/${encodeURIComponent(id)}`, { method: 'DELETE' });
            if (res.ok) setGoals((prev) => prev.filter((g) => g.id !== id));
          }}
        />
      )}

      {activeTab === 'reports' && (
        <ReportsAndTransactionsTabView
          incomes={filteredIncomes}
          expenses={filteredExpenses}
          payments={payments}
          sources={sources}
          onRetrySource={fetchOneSource}
        />
      )}

      {/* Modals */}
      <ManualIncomeModal
        key={editingIncome ? editingIncome.id : incomeModalOpen ? 'new-inc' : 'closed-inc'}
        open={incomeModalOpen}
        workspaces={workspaces}
        projects={projects}
        campaigns={campaigns}
        existingRecords={incomes}
        editingRecord={editingIncome}
        onClose={() => {
          setIncomeModalOpen(false);
          setEditingIncome(null);
        }}
        onSave={(rec) =>
          setIncomes((prev) => {
            const idx = prev.findIndex((i) => i.id === rec.id);
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = rec;
              return next;
            }
            return [rec, ...prev];
          })
        }
      />

      <ManualExpenseModal
        key={editingExpense ? editingExpense.id : expenseModalOpen ? 'new-exp' : 'closed-exp'}
        open={expenseModalOpen}
        workspaces={workspaces}
        projects={projects}
        existingRecords={expenses}
        editingRecord={editingExpense}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={(rec) =>
          setExpenses((prev) => {
            const idx = prev.findIndex((e) => e.id === rec.id);
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = rec;
              return next;
            }
            return [rec, ...prev];
          })
        }
      />

      <BudgetModal
        key={editingBudget ? editingBudget.id : budgetModalOpen ? 'new-bdg' : 'closed-bdg'}
        open={budgetModalOpen}
        workspaces={workspaces}
        projects={projects}
        editingBudget={editingBudget}
        onClose={() => {
          setBudgetModalOpen(false);
          setEditingBudget(null);
        }}
        onSave={(b) =>
          setBudgets((prev) => {
            const idx = prev.findIndex((x) => x.id === b.id);
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = b;
              return next;
            }
            return [b, ...prev];
          })
        }
      />

      {settleTarget && (
        <PaymentSettlementModal
          open={true}
          targetKind="income"
          targetId={settleTarget.income.id}
          targetTitle={settleTarget.income.title}
          expectedAmount={settleTarget.income.grossAmount}
          alreadySettled={settleTarget.alreadySettled}
          currency={settleTarget.income.currency}
          onClose={() => setSettleTarget(null)}
          onSave={(p) => setPayments((prev) => [p, ...prev])}
        />
      )}

      <FinanceImportModal
        open={importModalOpen}
        existingIncomes={incomes}
        existingExpenses={expenses}
        onClose={() => setImportModalOpen(false)}
        onImportIncomes={(rows) => setIncomes((prev) => [...rows, ...prev])}
        onImportExpenses={(rows) => setExpenses((prev) => [...rows, ...prev])}
      />
    </div>
  );
}
