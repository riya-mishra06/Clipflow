'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Info,
  RefreshCw,
  Download,
  Copy,
  Check,
  Printer,
  Edit3,
  Trash2,
  Plus,
  ExternalLink,
} from 'lucide-react';
import {
  type ManualAnalyticsRecord,
  type ChannelRecord,
  type CampaignRecord,
  type SubmissionRecord,
  type EarningsResponse,
  type AIGenerationRecord,
  type AIBudgetRecord,
  type WorkspaceRecord,
  type ProjectRecord,
  type DataSourceHealth,
  VERIFIED_ROUTES,
  formatCurrencyAmount,
  formatPercent,
  parseNumericString,
} from './analyticsConstants';
import {
  engagementRateByViews,
  conversionRate,
  netProfit,
  profitMargin,
  roiPercent,
  sanitizeCsvCell,
} from './analyticsMetrics';
import { BarDistributionChart } from './AnalyticsCharts';
import { type ComparableAnalyticsEntity } from './ManualAndImportModals';

/* ========================================================================== */
/* 1. CONTENT ANALYTICS                                                       */
/* ========================================================================== */

export function ContentAnalyticsView({
  manualRecords,
  onOpenManual,
  onEditManual,
  onDeleteManual,
  onAddToCompare,
}: {
  manualRecords: ManualAnalyticsRecord[];
  onOpenManual: () => void;
  onEditManual: (r: ManualAnalyticsRecord) => void;
  onDeleteManual: (id: string) => void;
  onAddToCompare: (e: ComparableAnalyticsEntity) => void;
}) {
  const contentRows = manualRecords.filter(
    (r) => r.recordType === 'Content Performance' || r.recordType === 'Affiliate Performance',
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Content Analytics Integration Pending:</strong> Platform-verified video views, retention, watch time, and hook retention require future social OAuth APIs. You can log or import user-reported content observations below.
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenManual}
          className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Content Metrics
        </button>
      </div>

      {contentRows.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
          <p className="text-sm font-medium text-zinc-200">No content performance records</p>
          <p className="text-xs text-zinc-500">
            Log manual content observations or import a CSV/JSON report to analyze engagement rate by views.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-[#121215] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#0c0e13] text-zinc-500">
                <th className="py-2.5 px-4">Title</th>
                <th className="py-2.5 px-3">Platform</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Views</th>
                <th className="py-2.5 px-3">Eng. Rate (by Views)</th>
                <th className="py-2.5 px-3">Verification</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {contentRows.map((r) => {
                const eng = engagementRateByViews(r.likes, r.comments, r.shares, r.views);
                return (
                  <tr key={r.id}>
                    <td className="py-2.5 px-4 font-semibold text-white">{r.title}</td>
                    <td className="py-2.5 px-3 text-zinc-300">{r.platform}</td>
                    <td className="py-2.5 px-3 font-mono text-zinc-400">{r.observationDate}</td>
                    <td className="py-2.5 px-3 text-zinc-200">
                      {r.views != null ? r.views.toLocaleString() : 'Not Available'}
                    </td>
                    <td className="py-2.5 px-3 text-violet-300">{formatPercent(eng)}</td>
                    <td className="py-2.5 px-3 text-amber-300 text-[11px]">{r.verification}</td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onAddToCompare({
                              id: r.id,
                              label: r.title,
                              entityKind: 'Manual Record',
                              platformOrCategory: r.platform,
                              primaryCountLabel: 'Views',
                              primaryCount: r.views ?? null,
                              revenue: r.revenue ?? null,
                              currency: r.currency,
                              dataSource: 'User-Reported',
                            })
                          }
                          className="text-[11px] text-violet-300"
                        >
                          Compare
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditManual(r)}
                          className="text-zinc-300 hover:text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteManual(r.id)}
                          className="text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 2. SOCIAL ACCOUNTS ANALYTICS                                               */
/* ========================================================================== */

export function SocialAccountsAnalyticsView({
  channels,
  channelError,
  onRetryChannels,
  onAddToCompare,
}: {
  channels: ChannelRecord[];
  channelError: string | null;
  onRetryChannels: () => void;
  onAddToCompare: (e: ComparableAnalyticsEntity) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-violet-200">
        <span>
          <strong>Cumulative Snapshot Notice:</strong> YouTube public statistics represent lifetime cumulative totals, not period-specific activity or unique cross-platform reach.
        </span>
        <Link href={VERIFIED_ROUTES.channels} className="text-xs underline text-white">
          Manage Social Accounts →
        </Link>
      </div>

      {channelError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-center justify-between gap-2 text-xs text-rose-200">
          <span>{channelError}</span>
          <button
            type="button"
            onClick={onRetryChannels}
            className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-3 py-1 text-white"
          >
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}

      {channels.length === 0 && !channelError ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-8 text-center text-xs text-zinc-400">
          No stored social account records found.
        </div>
      ) : channels.length > 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#0c0e13] text-zinc-500">
                <th className="py-2.5 px-4">Account</th>
                <th className="py-2.5 px-3">Platform</th>
                <th className="py-2.5 px-3">Subs / Followers</th>
                <th className="py-2.5 px-3">Lifetime Views</th>
                <th className="py-2.5 px-3">Videos</th>
                <th className="py-2.5 px-3">Source &amp; Auth</th>
                <th className="py-2.5 px-3 text-right">Compare</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {channels.map((c) => (
                <tr key={c._id}>
                  <td className="py-2.5 px-4 font-semibold text-white">{c.accountName}</td>
                  <td className="py-2.5 px-3 capitalize text-zinc-300">{c.platform}</td>
                  <td className="py-2.5 px-3 text-zinc-200">{c.stats?.subscribers || 'Not Available'}</td>
                  <td className="py-2.5 px-3 text-zinc-200">{c.stats?.totalViews || 'Not Available'}</td>
                  <td className="py-2.5 px-3 text-zinc-200">{c.stats?.videoCount || 'Not Available'}</td>
                  <td className="py-2.5 px-3 text-amber-300 text-[11px]">
                    Stored Record · Auth Not Verified
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        onAddToCompare({
                          id: c._id,
                          label: c.accountName,
                          entityKind: 'Account',
                          platformOrCategory: c.platform,
                          primaryCountLabel: 'Subs/Followers',
                          primaryCount: parseNumericString(c.stats?.subscribers),
                          revenue: null,
                          currency: 'USD',
                          dataSource: c.stats?.subscribers ? 'Public YouTube API' : 'Unavailable',
                        })
                      }
                      className="text-violet-300 text-[11px]"
                    >
                      Compare
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

/* ========================================================================== */
/* 3. AUDIENCE ANALYTICS                                                      */
/* ========================================================================== */

export function AudienceAnalyticsView({ channels }: { channels: ChannelRecord[] }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1.5 text-xs text-amber-200">
        <div className="font-semibold">Audience Demographics &amp; Retention: Integration Pending</div>
        <p className="text-amber-200/80">
          Age, gender, country, city, active times, returning viewers, and watch-time retention require verified OAuth Analytics APIs. Demographics are never inferred from workspace niches.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {channels.length === 0 ? (
          <div className="sm:col-span-3 rounded-xl border border-white/10 bg-[#121215] p-8 text-center text-xs text-zinc-400">
            No public subscriber snapshots available.
          </div>
        ) : (
          channels.map((c) => (
            <div key={c._id} className="rounded-xl border border-white/10 bg-[#121215] p-4">
              <div className="text-xs font-semibold text-white">{c.accountName}</div>
              <div className="text-[11px] text-zinc-400 capitalize">{c.platform}</div>
              <div className="text-xl font-bold text-violet-300 mt-2">
                {c.stats?.subscribers || 'Not Available'}
              </div>
              <div className="text-[10px] text-zinc-500 mt-1">
                Current public snapshot (not unique cross-platform reach)
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 4. CAMPAIGN ANALYTICS                                                      */
/* ========================================================================== */

export function CampaignAnalyticsView({
  campaigns,
  submissions,
  subError,
}: {
  campaigns: CampaignRecord[];
  submissions: SubmissionRecord[];
  subError: string | null;
}) {
  const payoutDist = useMemo(() => {
    const m = new Map<string, number>();
    campaigns.forEach((c) => m.set(c.payoutModel, (m.get(c.payoutModel) || 0) + 1));
    return Array.from(m.entries()).map(([label, value]) => ({ label, value }));
  }, [campaigns]);

  const subStatusDist = useMemo(() => {
    const m = new Map<string, number>();
    submissions.forEach((s) => m.set(s.status, (m.get(s.status) || 0) + 1));
    return Array.from(m.entries()).map(([label, value]) => ({ label, value }));
  }, [submissions]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 text-xs text-violet-200">
        Campaign budgets and advertised rates are potential terms—not earned revenue. Internal submission approvals do not represent verified external platform payouts.
      </div>

      {subError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {subError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <BarDistributionChart
          title="Open Campaigns by Payment Model"
          dataSource="/api/campaigns"
          items={payoutDist}
          emptyMessage="No open campaigns returned."
        />
        <BarDistributionChart
          title="Internal Submissions by Status"
          dataSource="/api/submissions"
          items={subStatusDist}
          emptyMessage="No internal submission records available."
        />
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 5. AFFILIATE ANALYTICS                                                     */
/* ========================================================================== */

export function AffiliateAnalyticsView({
  manualRecords,
  onOpenManual,
}: {
  manualRecords: ManualAnalyticsRecord[];
  onOpenManual: () => void;
}) {
  const affRows = manualRecords.filter((r) => r.recordType === 'Affiliate Performance');
  const totalClicks = affRows.reduce((s, r) => s + (r.clicks || 0), 0);
  const totalConv = affRows.reduce((s, r) => s + (r.conversions || 0), 0);
  const convRateVal = conversionRate(totalConv, totalClicks);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
        <span>
          <strong>Affiliate Analytics Integration Pending:</strong> Affiliates module state is session-only and not persisted in the database. Log or import user-reported affiliate observations below.
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onOpenManual}
            className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white"
          >
            + Log Affiliate Metrics
          </button>
          <Link
            href={VERIFIED_ROUTES.affiliates}
            className="rounded-lg border border-amber-400/30 px-3 py-1.5 text-xs text-amber-100"
          >
            Open Affiliates →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Logged Observations</div>
          <div className="text-xl font-bold text-white mt-1">{affRows.length}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Reported Clicks</div>
          <div className="text-xl font-bold text-white mt-1">{totalClicks}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Reported Conversions</div>
          <div className="text-xl font-bold text-white mt-1">{totalConv}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Conversion Rate</div>
          <div className="text-xl font-bold text-violet-300 mt-1">{formatPercent(convRateVal)}</div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 6. REVENUE & PROFITABILITY (DEDUPLICATED, CURRENCY-SEPARATED)              */
/* ========================================================================== */

export function RevenueProfitabilityView({
  earnings,
  aiBudget,
  manualRecords,
}: {
  earnings: EarningsResponse | null;
  aiBudget: AIBudgetRecord | null;
  manualRecords: ManualAnalyticsRecord[];
}) {
  // Group manual financial records strictly by currency
  const byCurrency = useMemo(() => {
    const map = new Map<string, { revenue: number | null; expenses: number | null }>();
    manualRecords.forEach((r) => {
      if (r.revenue == null && r.expenses == null) return;
      const cur = r.currency || 'USD';
      const entry = map.get(cur) || { revenue: null, expenses: null };
      if (typeof r.revenue === 'number') entry.revenue = (entry.revenue ?? 0) + r.revenue;
      if (typeof r.expenses === 'number') entry.expenses = (entry.expenses ?? 0) + r.expenses;
      map.set(cur, entry);
    });
    return Array.from(map.entries()).map(([currency, vals]) => ({
      currency,
      revenue: vals.revenue,
      expenses: vals.expenses,
      profit: netProfit(vals.revenue, vals.expenses),
      margin: profitMargin(vals.revenue, vals.expenses),
      roi: roiPercent(vals.revenue, vals.expenses),
    }));
  }, [manualRecords]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 space-y-1">
        <div>
          <strong>Financial Deduplication &amp; Expense Rules:</strong> <code>/api/earnings</code> is derived from <code>Submission</code> records (so they are never summed together). Missing creator expenses are never treated as zero, and currencies are never merged without verified FX rates.
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4">
          <div className="text-xs text-zinc-400">Internally Approved Submissions</div>
          <div className="text-xl font-bold text-emerald-300 mt-1">
            {earnings ? formatCurrencyAmount(earnings.summary.availableBalance, 'USD') : 'Not Available'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            Derived from /api/earnings (not verified external payouts)
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121215] p-4">
          <div className="text-xs text-zinc-400">Pending Internal Review</div>
          <div className="text-xl font-bold text-amber-300 mt-1">
            {earnings ? formatCurrencyAmount(earnings.summary.lockedEscrow, 'USD') : 'Not Available'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">Submission pending_review total</div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121215] p-4">
          <div className="text-xs text-zinc-400">Recorded AI Spend (Partial Expense)</div>
          <div className="text-xl font-bold text-white mt-1">
            {aiBudget ? formatCurrencyAmount(aiBudget.spentUsd, 'USD') : 'Not Available'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            AI spend only (not total creator expenses)
          </div>
        </div>
      </div>

      {/* User-Reported Profitability per Currency */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white">
          User-Reported Revenue &amp; Profitability (By Currency)
        </h3>
        {byCurrency.length === 0 ? (
          <p className="text-xs text-zinc-500">
            No user-reported revenue/expense pairs logged yet. Add both Revenue and Expense manual records to compute Net Profit, Margin, and ROI.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-500">
                  <th className="py-2 pr-3">Currency</th>
                  <th className="py-2 px-3">User-Reported Revenue</th>
                  <th className="py-2 px-3">User-Reported Expenses</th>
                  <th className="py-2 px-3">Net Profit</th>
                  <th className="py-2 px-3">Margin</th>
                  <th className="py-2 px-3">ROI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {byCurrency.map((row) => (
                  <tr key={row.currency}>
                    <td className="py-2 pr-3 font-semibold text-white">{row.currency}</td>
                    <td className="py-2 px-3 text-zinc-200">
                      {formatCurrencyAmount(row.revenue, row.currency)}
                    </td>
                    <td className="py-2 px-3 text-zinc-200">
                      {formatCurrencyAmount(row.expenses, row.currency)}
                    </td>
                    <td
                      className={`py-2 px-3 font-semibold ${
                        (row.profit ?? 0) < 0 ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                      style={(row.profit ?? 0) < 0 ? { color: '#fb7185' } : undefined}
                    >
                      {formatCurrencyAmount(row.profit, row.currency)}
                      {row.profit != null && row.profit < 0 && (
                        <span className="ml-1.5 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-200">
                          Loss
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-zinc-200">{formatPercent(row.margin)}</td>
                    <td className="py-2 px-3 text-zinc-200">{formatPercent(row.roi)}</td>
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
/* 7. AI & PRODUCTIVITY                                                       */
/* ========================================================================== */

export function AIProductivityView({
  aiHistory,
  aiBudget,
  projects,
}: {
  aiHistory: AIGenerationRecord[];
  aiBudget: AIBudgetRecord | null;
  projects: ProjectRecord[];
}) {
  const completedAi = aiHistory.filter((a) => a.status === 'completed').length;
  const failedAi = aiHistory.filter((a) => a.status === 'failed').length;

  const taskDist = useMemo(() => {
    const m = new Map<string, number>();
    aiHistory.forEach((a) => m.set(a.taskType, (m.get(a.taskType) || 0) + 1));
    return Array.from(m.entries()).map(([label, value]) => ({ label, value }));
  }, [aiHistory]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Total AI Requests</div>
          <div className="text-xl font-bold text-white mt-1">{aiHistory.length}</div>
          <div className="text-[10px] text-zinc-500 mt-1">
            {completedAi} completed · {failedAi} failed
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Recorded Budget Spent</div>
          <div className="text-xl font-bold text-white mt-1">
            {aiBudget ? formatCurrencyAmount(aiBudget.spentUsd, 'USD') : 'Not Available'}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">
            {aiBudget ? `Reserved: ${formatCurrencyAmount(aiBudget.reservedUsd, 'USD')}` : 'No budget'}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Configured Limit</div>
          <div className="text-xl font-bold text-violet-300 mt-1">
            {aiBudget ? formatCurrencyAmount(aiBudget.monthlyLimitUsd, 'USD') : 'Not Available'}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Limit is not actual spend</div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Projects Created</div>
          <div className="text-xl font-bold text-white mt-1">{projects.length}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Time-saved metrics unavailable</div>
        </div>
      </div>

      <BarDistributionChart
        title="AI Requests by Task Type"
        dataSource="/api/ai/history"
        items={taskDist}
        emptyMessage="No persisted AI generation history available."
      />
    </div>
  );
}

/* ========================================================================== */
/* 8. WORKSPACE ANALYTICS                                                     */
/* ========================================================================== */

export function WorkspaceAnalyticsView({
  workspaces,
  projects,
  onAddToCompare,
}: {
  workspaces: WorkspaceRecord[];
  projects: ProjectRecord[];
  onAddToCompare: (e: ComparableAnalyticsEntity) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 text-xs text-violet-200">
        Only persisted <code>workspaceId</code> associations (such as Projects) are attributed below. Social accounts currently have no persisted <code>workspaceId</code>.
      </div>

      {workspaces.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-8 text-center text-xs text-zinc-400">
          No workspaces returned.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {workspaces.map((ws) => {
            const wsProjects = projects.filter((p) => p.workspaceId === ws._id);
            const completed = wsProjects.filter((p) => p.status === 'completed').length;
            return (
              <div
                key={ws._id}
                className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-white">{ws.name}</h4>
                    <p className="text-xs text-zinc-400">{ws.category || 'Workspace'}</p>
                  </div>
                  <Link
                    href={`${VERIFIED_ROUTES.workspaces}/${ws._id}`}
                    className="text-xs text-violet-300 inline-flex items-center gap-1"
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded bg-[#0c0e13] p-2">
                    <span className="text-[10px] text-zinc-500 block">Projects</span>
                    <span className="text-white font-semibold">{wsProjects.length}</span>
                  </div>
                  <div className="rounded bg-[#0c0e13] p-2">
                    <span className="text-[10px] text-zinc-500 block">Completed</span>
                    <span className="text-emerald-300 font-semibold">{completed}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onAddToCompare({
                      id: ws._id,
                      label: ws.name,
                      entityKind: 'Workspace',
                      platformOrCategory: ws.category || 'Workspace',
                      primaryCountLabel: 'Projects',
                      primaryCount: wsProjects.length,
                      revenue: null,
                      currency: 'USD',
                      dataSource: '/api/workspaces + /api/projects',
                    })
                  }
                  className="text-[11px] text-violet-300 hover:text-violet-200"
                >
                  + Add to Comparison
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 9. REPORTS, EXPORTS & DATA COVERAGE                                        */
/* ========================================================================== */

export function ReportsAndInsightsView({
  sources,
  manualRecords,
  projects,
  campaigns,
  onRetrySource,
}: {
  sources: DataSourceHealth[];
  manualRecords: ManualAnalyticsRecord[];
  projects: ProjectRecord[];
  campaigns: CampaignRecord[];
  onRetrySource: (key: string) => void;
}) {
  const [reportType, setReportType] = useState('Creator Performance Report');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const summaryText = useMemo(() => {
    return [
      `Clipflow Analytics Report — ${reportType}`,
      `Generated: ${new Date().toISOString()}`,
      `Projects Loaded: ${projects.length}`,
      `Open Campaigns: ${campaigns.length}`,
      `User-Reported Manual Observations: ${manualRecords.length}`,
      `Data Sources Health:`,
      ...sources.map((s) => `- ${s.label}: ${s.status} (${s.recordCount ?? 'N/A'} records)`),
    ].join('\n');
  }, [reportType, projects.length, campaigns.length, manualRecords.length, sources]);

  const handleDownloadCsv = () => {
    const header = [
      'RecordType',
      'Title',
      'Platform',
      'Date',
      'Views',
      'Revenue',
      'Expenses',
      'Currency',
      'Verification',
    ].join(',');
    const rows = manualRecords.map((r) =>
      [
        sanitizeCsvCell(r.recordType),
        sanitizeCsvCell(r.title),
        sanitizeCsvCell(r.platform),
        sanitizeCsvCell(r.observationDate),
        sanitizeCsvCell(r.views ?? ''),
        sanitizeCsvCell(r.revenue ?? ''),
        sanitizeCsvCell(r.expenses ?? ''),
        sanitizeCsvCell(r.currency),
        sanitizeCsvCell(r.verification),
      ].join(','),
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clipflow-analytics-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    const payload = {
      reportType,
      generatedAt: new Date().toISOString(),
      dataSources: sources,
      userReportedRecords: manualRecords,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clipflow-analytics-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Report Configuration & Export */}
      <section className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">Report Builder &amp; Exports</h3>
            <p className="text-xs text-zinc-400">
              CSV exports protect text cells against formula injection while keeping numeric values intact.
            </p>
          </div>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-xs text-zinc-200"
          >
            <option>Creator Performance Report</option>
            <option>Content Performance Report</option>
            <option>Campaign Performance Report</option>
            <option>Revenue &amp; Profitability Report</option>
            <option>AI Usage Report</option>
          </select>
        </div>

        <pre className="rounded-lg bg-[#0c0e13] border border-white/10 p-3 text-xs text-zinc-300 whitespace-pre-wrap">
          {summaryText}
        </pre>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(summaryText);
                setCopiedSummary(true);
                setTimeout(() => setCopiedSummary(false), 1800);
              } catch {
                // Clipboard restricted
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
          >
            {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedSummary ? 'Copied Summary' : 'Copy Summary'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
          >
            <Printer className="w-3.5 h-3.5" />
            Print-Friendly
          </button>
        </div>
      </section>

      {/* Data Coverage & Integration Health */}
      <section className="rounded-xl border border-white/10 bg-[#121215] overflow-hidden">
        <div className="p-4 border-b border-white/10">
          <h3 className="text-sm font-semibold text-white">
            Data Availability &amp; Integration Health
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#0c0e13] text-zinc-500">
                <th className="py-2.5 px-4">Source</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Records</th>
                <th className="py-2.5 px-3">Notes</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {sources.map((s) => (
                <tr key={s.key}>
                  <td className="py-2.5 px-4 font-semibold text-white">{s.label}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded border ${
                        s.status === 'Available'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : s.status === 'API Error'
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-zinc-300">
                    {s.recordCount !== null ? s.recordCount : 'N/A'}
                  </td>
                  <td className="py-2.5 px-3 text-zinc-400">{s.errorMessage || '—'}</td>
                  <td className="py-2.5 px-3 text-right">
                    {s.endpoint && (
                      <button
                        type="button"
                        onClick={() => onRetrySource(s.key)}
                        className="inline-flex items-center gap-1 text-[11px] text-violet-300 hover:text-violet-200"
                      >
                        <RefreshCw className="w-3 h-3" /> Retry
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
