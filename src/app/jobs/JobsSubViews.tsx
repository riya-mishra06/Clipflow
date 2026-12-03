'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Loader2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Ban,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  Download,
} from 'lucide-react';
import {
  type JobApiRecord,
  type WorkerHealthResponse,
  type AIBudgetRecord,
  type AIGenerationRecord,
  type DataSourceHealth,
  JOB_CAPABILITY_MATRIX,
  VERIFIED_ROUTES,
  getStatusMeta,
  getJobCategory,
  validateProgress,
  sanitizeErrorText,
  pickSafeDisplayFields,
  formatDuration,
} from './jobsConstants';
import { buildSanitizedDiagnosticsText } from './jobsExport';

export function JobProgressBar({ job }: { job: JobApiRecord }) {
  const p = validateProgress(job.progress);
  const isProcessing = job.status === 'PROCESSING' || job.status === 'CANCELLING';

  if (!p.valid) {
    return (
      <div className="space-y-1">
        <div className="text-[11px] text-amber-300">{p.note}</div>
        {isProcessing && (
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div className="h-full w-1/3 rounded-full bg-violet-500 animate-pulse" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-zinc-400">{job.currentStage || getStatusMeta(job.status).label}</span>
        <span className="font-mono text-white">
          {p.value}%{p.value === 100 && job.status !== 'COMPLETED' ? ' (Awaiting Completion)' : ''}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className={`h-full rounded-full ${
            job.status === 'FAILED'
              ? 'bg-rose-500'
              : job.status === 'COMPLETED'
                ? 'bg-emerald-500'
                : 'bg-violet-500'
          }`}
          style={{ width: `${p.value}%` }}
        />
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 1. ACTIVE JOBS VIEW                                                        */
/* ========================================================================== */

export function ActiveJobsView({
  jobs,
  onCancel,
}: {
  jobs: JobApiRecord[];
  onCancel: (job: JobApiRecord) => void;
}) {
  if (jobs.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
        <p className="text-sm font-semibold text-white">No active background jobs</p>
        <p className="text-xs text-zinc-400">
          Queued, processing, retry-scheduled, and cancelling jobs from Clipping, Audio, or Media pipelines will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {jobs.map((job) => {
        const meta = getStatusMeta(job.status);
        return (
          <div key={job._id} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {job.status === 'PROCESSING' && <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />}
                <Link href={`/jobs/${job._id}`} className="text-sm font-semibold text-white hover:underline">
                  {job.type}
                </Link>
                <span className={`rounded-full border px-2 py-0.5 text-[10px] ${meta.badgeClass}`}>
                  {meta.label}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-zinc-400 font-mono">Attempts: {job.attempts ?? 0}/{job.maxAttempts ?? 3}</span>
                <Link href={`/jobs/${job._id}`} className="text-violet-300 hover:underline">
                  Details →
                </Link>
                <button
                  type="button"
                  onClick={() => onCancel(job)}
                  className="inline-flex items-center gap-1 rounded border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-200 hover:bg-rose-500/20"
                >
                  <Ban className="w-3 h-3" /> Cancel
                </button>
              </div>
            </div>

            <JobProgressBar job={job} />

            <div className="flex flex-wrap gap-4 text-[11px] text-zinc-500">
              <span>Category: {getJobCategory(job.type)}</span>
              <span>Priority: {job.priority ?? 3}</span>
              <span>Created: {new Date(job.createdAt).toLocaleString()}</span>
              {job.lastHeartbeatAt && <span>Last Heartbeat: {new Date(job.lastHeartbeatAt).toLocaleString()}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ========================================================================== */
/* 2. COMPLETED JOBS VIEW                                                     */
/* ========================================================================== */

export function CompletedJobsView({ jobs }: { jobs: JobApiRecord[] }) {
  if (jobs.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
        <p className="text-sm font-semibold text-white">No completed jobs in loaded records</p>
        <p className="text-xs text-zinc-400">
          Completed media and pipeline jobs will appear here with verified output links when available.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {jobs.map((job) => {
        const safeOut = pickSafeDisplayFields(job.output, 'output');
        return (
          <div key={job._id} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <Link href={`/jobs/${job._id}`} className="text-sm font-semibold text-white hover:underline">
                  {job.type}
                </Link>
                <span className="text-[11px] text-zinc-400 font-mono">
                  Duration: {formatDuration(job.startedAt, job.completedAt)}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/jobs/${job._id}`} className="text-violet-300 hover:underline">
                  View Job Details →
                </Link>
                {job.projectId && (
                  <Link href={`${VERIFIED_ROUTES.projects}/${job.projectId}`} className="text-zinc-300 hover:underline">
                    Open Project
                  </Link>
                )}
                {safeOut.length > 0 && (
                  <Link href={VERIFIED_ROUTES.assets} className="text-emerald-300 hover:underline">
                    Open Asset Library
                  </Link>
                )}
              </div>
            </div>

            {safeOut.length > 0 ? (
              <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 flex flex-wrap gap-3 text-[11px]">
                {safeOut.map((f) => (
                  <span key={f.key} className="text-zinc-300">
                    <span className="text-zinc-500">{f.key}:</span> {f.value}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-[11px] text-zinc-500">
                Completed status recorded; no safe output metadata fields attached.
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ========================================================================== */
/* 3. FAILED JOBS & TROUBLESHOOTING VIEW                                      */
/* ========================================================================== */

export function FailedJobsView({
  jobs,
  onRetry,
}: {
  jobs: JobApiRecord[];
  onRetry: (job: JobApiRecord) => void;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [promptDraft, setPromptDraft] = useState('');

  if (jobs.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
        <p className="text-sm font-semibold text-white">No failed jobs in loaded records</p>
        <p className="text-xs text-zinc-400">
          Failed jobs appear here with sanitized error details and manual retry controls.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {jobs.map((job) => {
        const cleanErr = sanitizeErrorText(job.error?.message);
        const defaultPrompt = `Help troubleshoot failed Clipflow background job:\n- Type: ${job.type}\n- Stage: ${job.currentStage || 'Unknown'}\n- Error Code: ${job.error?.code || 'N/A'}\n- Sanitized Error: ${cleanErr}\nSuggest safe recovery steps.`;
        return (
          <div key={job._id} className="rounded-xl border border-rose-500/30 bg-[#121215] p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <Link href={`/jobs/${job._id}`} className="text-sm font-semibold text-white hover:underline">
                  {job.type}
                </Link>
                {job.error?.code && (
                  <span className="rounded border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] text-rose-200 font-mono">
                    {job.error.code}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(cleanErr);
                    setCopiedId(job._id);
                    setTimeout(() => setCopiedId(null), 1500);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-white/10 px-2.5 py-1 text-zinc-200"
                >
                  {copiedId === job._id ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                  {copiedId === job._id ? 'Copied' : 'Copy Sanitized Error'}
                </button>
                <button
                  type="button"
                  onClick={() => setPromptDraft(defaultPrompt)}
                  className="inline-flex items-center gap-1 rounded border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-violet-200"
                >
                  <Sparkles className="w-3 h-3" /> Prepare AI Prompt
                </button>
                <button
                  type="button"
                  onClick={() => onRetry(job)}
                  className="inline-flex items-center gap-1 rounded bg-violet-600 px-2.5 py-1 font-medium text-white"
                >
                  <RefreshCw className="w-3 h-3" /> Retry
                </button>
              </div>
            </div>

            <div className="rounded bg-[#0c0e13] p-2.5 text-rose-200 font-mono text-[11px]">
              {cleanErr}
            </div>
            <div className="text-[11px] text-zinc-500">
              Stage: {job.currentStage || 'N/A'} · Attempts: {job.attempts ?? 0}/{job.maxAttempts ?? 3} · Created: {new Date(job.createdAt).toLocaleString()}
            </div>
          </div>
        );
      })}

      {promptDraft && (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">Editable AI Troubleshooting Prompt (Review &amp; Redact Before Sending)</span>
            <Link href={VERIFIED_ROUTES.aiAssistant} className="text-violet-300 hover:underline inline-flex items-center gap-1">
              Open AI Assistant <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          <textarea
            rows={4}
            value={promptDraft}
            onChange={(e) => setPromptDraft(e.target.value)}
            className="w-full rounded-lg bg-[#0c0e13] border border-white/10 p-2.5 text-zinc-200 font-mono text-[11px]"
          />
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(promptDraft)}
            className="rounded-lg bg-violet-600 px-3 py-1.5 text-white font-medium"
          >
            Copy Prompt
          </button>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 4. PROCESSING & RESOURCES VIEW                                             */
/* ========================================================================== */

export function ResourcesTabView({
  health,
  healthError,
  onRetryHealth,
  aiBudget,
  aiHistory,
}: {
  health: WorkerHealthResponse | null;
  healthError: string | null;
  onRetryHealth: () => void;
  aiBudget: AIBudgetRecord | null;
  aiHistory: AIGenerationRecord[];
}) {
  return (
    <div className="space-y-5 text-xs">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-amber-200">
        <strong>Processing Infrastructure Monitoring — Integration Pending:</strong> <code>/api/jobs/health</code> reports worker heartbeat status and heavy job counts only. CPU, GPU, memory capacity, and worker hostnames/PIDs are intentionally omitted and not fabricated.
      </div>

      {healthError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-200 flex items-center justify-between">
          <span>Worker Health API: {healthError}</span>
          <button type="button" onClick={onRetryHealth} className="underline">Retry</button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-zinc-400 text-[11px]">Worker Heartbeat (30s)</div>
          <div className={`text-lg font-bold mt-1 ${health?.healthy ? 'text-emerald-300' : 'text-amber-300'}`}>
            {health ? (health.healthy ? 'Healthy' : 'No Active Worker') : 'Not Available'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-zinc-400 text-[11px]">Active Workers Reported</div>
          <div className="text-lg font-bold text-white mt-1 font-mono">
            {health ? health.activeWorkers.length : 'Not Available'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-zinc-400 text-[11px]">System Active Heavy Jobs</div>
          <div className="text-lg font-bold text-white mt-1 font-mono">
            {health ? health.activeHeavyJobs : 'Not Available'}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-zinc-400 text-[11px]">Your Queued Jobs</div>
          <div className="text-lg font-bold text-violet-300 mt-1 font-mono">
            {health ? health.queuedJobsForUser : 'Not Available'}
          </div>
        </div>
      </div>

      {/* Processing Costs Separation */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">AI Budget &amp; Recent Generation Costs (Separated)</h3>
          <div className="flex gap-3">
            <Link href={VERIFIED_ROUTES.earnings} className="text-violet-300 hover:underline">Finance &amp; Budgets →</Link>
            <Link href={VERIFIED_ROUTES.analytics} className="text-violet-300 hover:underline">Analytics →</Link>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded bg-[#0c0e13] p-3">
            <div className="text-zinc-500 text-[10px]">AI Monthly Limit / Spent</div>
            <div className="text-white font-mono mt-1">
              {aiBudget ? `$${aiBudget.spentUsd.toFixed(2)} / $${aiBudget.monthlyLimitUsd.toFixed(2)} USD` : 'Not Available'}
            </div>
          </div>
          <div className="rounded bg-[#0c0e13] p-3">
            <div className="text-zinc-500 text-[10px]">AI Reserved Budget</div>
            <div className="text-amber-300 font-mono mt-1">
              {aiBudget ? `$${aiBudget.reservedUsd.toFixed(2)} USD` : 'Not Available'}
            </div>
          </div>
          <div className="rounded bg-[#0c0e13] p-3">
            <div className="text-zinc-500 text-[10px]">Recent AI History Loaded (Max 30)</div>
            <div className="text-zinc-200 font-mono mt-1">{aiHistory.length} records (not queue jobs)</div>
          </div>
        </div>
      </div>

      {/* Capability Matrix */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 overflow-x-auto">
        <h3 className="text-sm font-semibold text-white">Queue Capability Matrix (Model vs Enqueue vs Worker Handler)</h3>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-zinc-500">
              <th className="py-2 pr-3">Job Type</th>
              <th className="py-2 px-3">Category</th>
              <th className="py-2 px-3">Model &amp; Enqueue API</th>
              <th className="py-2 px-3">Worker Handler (`src/worker/index.ts`)</th>
              <th className="py-2 pl-3">Runtime Execution</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {JOB_CAPABILITY_MATRIX.map((row) => (
              <tr key={row.type}>
                <td className="py-2 pr-3 font-mono text-white">{row.type}</td>
                <td className="py-2 px-3 text-zinc-300">{row.category}</td>
                <td className="py-2 px-3 text-emerald-300">Implemented</td>
                <td className="py-2 px-3 text-emerald-300">Implemented</td>
                <td className="py-2 pl-3 text-amber-300">{row.executionVerified}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 5. LOGS & DIAGNOSTICS VIEW                                                 */
/* ========================================================================== */

export function LogsDiagnosticsTabView({
  jobs,
  sources,
  onRetrySource,
}: {
  jobs: JobApiRecord[];
  sources: DataSourceHealth[];
  onRetrySource: (key: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const diagText = buildSanitizedDiagnosticsText(jobs);

  const handleDownloadDiag = () => {
    const blob = new Blob([diagText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clipflow-job-diagnostics-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-amber-200">
        <span>
          <strong>Recorded Job Diagnostics — Not Complete Execution Logs:</strong> Clipflow does not yet persist full stdout/stderr worker logs. Sanitized error summaries and stages are shown below.
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(diagText);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded bg-violet-600 px-3 py-1.5 text-white font-medium"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Safe Diagnostics'}
          </button>
          <button
            type="button"
            onClick={handleDownloadDiag}
            className="inline-flex items-center gap-1 rounded border border-white/15 px-3 py-1.5 text-zinc-200"
          >
            <Download className="w-3.5 h-3.5" /> Export Diagnostics
          </button>
        </div>
      </div>

      {/* Data Availability & Integration Health */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 overflow-x-auto">
        <h3 className="text-sm font-semibold text-white">Data Availability &amp; Integration Health</h3>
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
                <td className="py-2 pr-3 font-medium text-white">{s.label}</td>
                <td className="py-2 px-3 font-mono text-zinc-400">{s.endpoint}</td>
                <td className="py-2 px-3 text-amber-300">{s.status}</td>
                <td className="py-2 px-3 font-mono text-zinc-300">{s.recordCount ?? 'N/A'}</td>
                <td className="py-2 pl-3 text-right">
                  <button type="button" onClick={() => onRetrySource(s.key)} className="text-violet-300 hover:underline">
                    Retry
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
