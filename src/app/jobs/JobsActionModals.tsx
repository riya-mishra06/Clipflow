'use client';

import React, { useState } from 'react';
import { X, AlertTriangle, RefreshCw, Ban } from 'lucide-react';
import { type JobApiRecord, getStatusMeta, sanitizeErrorText } from './jobsConstants';

export function RetryConfirmationModal({
  job,
  onClose,
  onRetried,
}: {
  job: JobApiRecord | null;
  onClose: () => void;
  onRetried: (updated: JobApiRecord) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!job) return null;

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${job._id}/retry`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || `HTTP ${res.status} retry failed`);
        return;
      }
      if (json?.data) {
        onRetried(json.data as JobApiRecord);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-4 text-xs">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Confirm Job Retry</h2>
            <p className="text-zinc-400">{job.type} · {job._id}</p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200 space-y-1">
          <div className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Retry restarts the job from 0%</span>
          </div>
          <p>
            <code>POST /api/jobs/[id]/retry</code> resets status to <code>QUEUED</code>, progress to <code>0%</code>, and attempts to <code>0</code>. It does not resume from the previous stage and may generate additional processing or AI costs.
          </p>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-3 space-y-1">
          <div><span className="text-zinc-500">Current Status:</span> <span className="text-white">{getStatusMeta(job.status).label}</span></div>
          <div><span className="text-zinc-500">Previous Attempts:</span> <span className="text-white">{job.attempts ?? 0} / {job.maxAttempts ?? 3}</span></div>
          <div><span className="text-zinc-500">Estimated Cost:</span> <span className="text-white">{typeof job.estimatedCost === 'number' ? `$${job.estimatedCost.toFixed(4)} ${job.currency || 'USD'}` : 'Not Available'}</span></div>
          <div><span className="text-zinc-500">Previous Error:</span> <span className="text-rose-300">{sanitizeErrorText(job.error?.message)}</span></div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-rose-200">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-zinc-300">
            Close
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-2 font-medium text-white"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${submitting ? 'animate-spin' : ''}`} />
            {submitting ? 'Re-queuing...' : 'Confirm Retry'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CancelConfirmationModal({
  job,
  onClose,
  onCancelled,
}: {
  job: JobApiRecord | null;
  onClose: () => void;
  onCancelled: (updated: JobApiRecord) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!job) return null;

  const isProcessing = job.status === 'PROCESSING';

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${job._id}/cancel`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || `HTTP ${res.status} cancel failed`);
        return;
      }
      if (json?.data) {
        onCancelled(json.data as JobApiRecord);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-4 text-xs">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Confirm Job Cancellation</h2>
            <p className="text-zinc-400">{job.type} · {job._id}</p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200 space-y-1">
          <p>
            {isProcessing
              ? 'This job is currently PROCESSING. Cancellation will set status to CANCELLING (Cancellation Requested) while the worker checks cooperatively. Cancellation does not guarantee immediate stop or automatic cost refunds.'
              : 'This job is not currently processing and will transition to CANCELLED. Cancellation does not issue automatic cost refunds.'}
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-rose-200">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-zinc-300">
            Keep Job
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-4 py-2 font-medium text-white"
          >
            <Ban className="w-3.5 h-3.5" />
            {submitting ? 'Requesting...' : 'Confirm Cancellation'}
          </button>
        </div>
      </div>
    </div>
  );
}
