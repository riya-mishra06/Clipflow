'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, RefreshCw, Ban, AlertTriangle, Copy, Check } from 'lucide-react';
import {
  type JobApiRecord,
  VERIFIED_ROUTES,
  getStatusMeta,
  getJobCategory,
  sanitizeErrorText,
  pickSafeDisplayFields,
  formatDuration,
} from '../jobsConstants';
import { JobProgressBar } from '../JobsSubViews';
import { RetryConfirmationModal, CancelConfirmationModal } from '../JobsActionModals';

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const jobId = params?.id || '';

  const [job, setJob] = useState<JobApiRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<{ code: number | null; message: string } | null>(null);
  const [retryOpen, setRetryOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [copiedErr, setCopiedErr] = useState(false);

  const isValidObjectId = /^[a-fA-F0-9]{24}$/.test(jobId);

  const loadJob = useCallback(async () => {
    if (!isValidObjectId) {
      setErrorState({ code: 400, message: 'Invalid job identifier format.' });
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorState(null);
    try {
      const res = await fetch(`/api/jobs/${jobId}`, { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          res.status === 401
            ? 'Authentication required to view this job.'
            : res.status === 403
              ? 'Authorization denied for this job.'
              : res.status === 404
                ? 'Job not found or unavailable.'
                : json?.error || `HTTP ${res.status} error loading job.`;
        setErrorState({ code: res.status, message: msg });
        setJob(null);
        return;
      }
      if (!json?.data) {
        setErrorState({ code: null, message: 'Invalid API response structure.' });
        return;
      }
      setJob(json.data as JobApiRecord);
    } catch (err) {
      setErrorState({
        code: null,
        message: err instanceof Error ? err.message : 'Network error loading job.',
      });
    } finally {
      setLoading(false);
    }
  }, [jobId, isValidObjectId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      await loadJob();
    });
    return () => {
      cancelled = true;
    };
  }, [loadJob]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-6">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-8 text-center text-xs text-zinc-400">
          Loading job details...
        </div>
      </div>
    );
  }

  if (errorState || !job) {
    return (
      <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-6 space-y-4">
        <Link href={VERIFIED_ROUTES.jobs} className="inline-flex items-center gap-1.5 text-xs text-violet-300 hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Background Jobs
        </Link>
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 space-y-3 text-xs">
          <div className="flex items-center gap-2 text-rose-200 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4" />
            <span>{errorState?.message || 'Job unavailable'}</span>
          </div>
          <div className="text-zinc-400 font-mono">Requested ID: {jobId || 'N/A'}</div>
          {isValidObjectId && (
            <button type="button" onClick={loadJob} className="rounded-lg bg-violet-600 px-3 py-1.5 text-white font-medium">
              Retry Request
            </button>
          )}
        </div>
      </div>
    );
  }

  const meta = getStatusMeta(job.status);
  const canRetry = job.status === 'FAILED' || job.status === 'CANCELLED';
  const canCancel = !['COMPLETED', 'FAILED', 'CANCELLED'].includes(job.status);
  const safeInput = pickSafeDisplayFields(job.input, 'input');
  const safeOutput = pickSafeDisplayFields(job.output, 'output');
  const cleanErr = job.error?.message ? sanitizeErrorText(job.error.message) : null;

  const timelineEvents = [
    { label: 'Created', ts: job.createdAt },
    { label: 'Scheduled', ts: job.scheduledAt },
    { label: 'Started', ts: job.startedAt },
    { label: 'Last Heartbeat', ts: job.lastHeartbeatAt },
    { label: job.status === 'FAILED' ? 'Failed / Stopped' : job.status === 'CANCELLED' ? 'Cancelled' : 'Completed', ts: job.completedAt },
  ].filter((e) => Boolean(e.ts));

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link href={VERIFIED_ROUTES.jobs} className="inline-flex items-center gap-1 text-violet-300 hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Background Jobs
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-white">{job.type}</h1>
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] ${meta.badgeClass}`}>
              {meta.label}
            </span>
          </div>
          <div className="font-mono text-[11px] text-zinc-500">ID: {job._id} · Category: {getJobCategory(job.type)}</div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={loadJob} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-zinc-200">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          {canRetry && (
            <button type="button" onClick={() => setRetryOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 font-medium text-white">
              <RefreshCw className="w-3.5 h-3.5" /> Retry Job
            </button>
          )}
          {canCancel && (
            <button type="button" onClick={() => setCancelOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 font-medium text-white">
              <Ban className="w-3.5 h-3.5" /> Cancel Job
            </button>
          )}
        </div>
      </div>

      {/* Progress & Stage */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2">
        <div className="font-semibold text-white">Progress &amp; Current Stage</div>
        <JobProgressBar job={job} />
      </div>

      {/* Summary & Recorded Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2">
          <h2 className="text-sm font-semibold text-white">Job Summary &amp; Scheduling</h2>
          <div className="grid grid-cols-2 gap-2">
            <div><span className="text-zinc-500">Priority:</span> <span className="text-white">{job.priority ?? 3}</span></div>
            <div><span className="text-zinc-500">Attempts:</span> <span className="text-white">{job.attempts ?? 0} / {job.maxAttempts ?? 3}</span></div>
            <div><span className="text-zinc-500">Approval:</span> <span className="text-white">{job.approvalStatus || 'NOT_REQUIRED'}</span></div>
            <div><span className="text-zinc-500">Duration:</span> <span className="text-white">{formatDuration(job.startedAt, job.completedAt)}</span></div>
            <div><span className="text-zinc-500">Est. Cost:</span> <span className="text-white">{typeof job.estimatedCost === 'number' ? `$${job.estimatedCost.toFixed(4)} ${job.currency || 'USD'}` : 'Not Available'}</span></div>
            <div><span className="text-zinc-500">Actual Cost:</span> <span className="text-white">{typeof job.actualCost === 'number' ? `$${job.actualCost.toFixed(4)} ${job.currency || 'USD'}` : 'Not Available'}</span></div>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            {job.projectId && (
              <Link href={`${VERIFIED_ROUTES.projects}/${job.projectId}`} className="text-violet-300 hover:underline">
                Open Related Project →
              </Link>
            )}
            {job.workspaceId && (
              <Link href={`${VERIFIED_ROUTES.workspaces}/${job.workspaceId}`} className="text-violet-300 hover:underline">
                Open Workspace →
              </Link>
            )}
            {job.parentJobId && (
              <Link href={`/jobs/${job.parentJobId}`} className="text-violet-300 hover:underline">
                Parent Job →
              </Link>
            )}
          </div>
          {Array.isArray(job.dependencies) && job.dependencies.length > 0 && (
            <div className="pt-1">
              <span className="text-zinc-500">Dependencies: </span>
              {job.dependencies.map((dep) => (
                <Link key={dep} href={`/jobs/${dep}`} className="text-violet-300 hover:underline mr-2 font-mono">
                  {dep}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2">
          <h2 className="text-sm font-semibold text-white">Recorded Processing Timeline</h2>
          {timelineEvents.length === 0 ? (
            <p className="text-zinc-500">No timestamps recorded.</p>
          ) : (
            <div className="space-y-1.5">
              {timelineEvents.map((ev) => (
                <div key={ev.label} className="flex justify-between rounded bg-[#0c0e13] px-3 py-1.5">
                  <span className="text-zinc-300">{ev.label}</span>
                  <span className="font-mono text-zinc-400">{new Date(ev.ts!).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Safe Allowlisted Input & Output */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2">
          <h2 className="text-sm font-semibold text-white">Safe Input Metadata (Allowlisted)</h2>
          {safeInput.length === 0 ? (
            <p className="text-zinc-500">No allowlisted input fields available.</p>
          ) : (
            <div className="space-y-1">
              {safeInput.map((r) => (
                <div key={r.key} className="flex justify-between rounded bg-[#0c0e13] px-3 py-1.5">
                  <span className="text-zinc-400">{r.key}</span>
                  <span className="font-mono text-white">{r.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2">
          <h2 className="text-sm font-semibold text-white">Safe Output Metadata (Allowlisted)</h2>
          {safeOutput.length === 0 ? (
            <p className="text-zinc-500">Output unavailable or no allowlisted output fields recorded.</p>
          ) : (
            <div className="space-y-1">
              {safeOutput.map((r) => (
                <div key={r.key} className="flex justify-between rounded bg-[#0c0e13] px-3 py-1.5">
                  <span className="text-zinc-400">{r.key}</span>
                  <span className="font-mono text-emerald-300">{r.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sanitized Error Diagnostics */}
      {cleanErr && (
        <div className="rounded-xl border border-rose-500/30 bg-[#121215] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-rose-200">
              Recorded Job Diagnostics — Not Complete Execution Logs
            </h2>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(cleanErr);
                setCopiedErr(true);
                setTimeout(() => setCopiedErr(false), 1500);
              }}
              className="inline-flex items-center gap-1 rounded border border-white/10 px-2.5 py-1 text-zinc-200"
            >
              {copiedErr ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
              {copiedErr ? 'Copied' : 'Copy Sanitized Error'}
            </button>
          </div>
          <div className="rounded bg-[#0c0e13] p-3 font-mono text-rose-200">{cleanErr}</div>
        </div>
      )}

      <RetryConfirmationModal
        job={retryOpen ? job : null}
        onClose={() => setRetryOpen(false)}
        onRetried={(u) => setJob(u)}
      />

      <CancelConfirmationModal
        job={cancelOpen ? job : null}
        onClose={() => setCancelOpen(false)}
        onCancelled={(u) => setJob(u)}
      />
    </div>
  );
}
