import {
  type JobApiRecord,
  getStatusMeta,
  getJobCategory,
  sanitizeErrorText,
  formatDuration,
} from './jobsConstants';

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, \t, \r), including leading whitespace/control chars.
 */
export function sanitizeCsvCell(raw: string | number | null | undefined): string {
  if (raw == null) return '';
  const str = String(raw);
  const strippedLeading = str.replace(/^[\s\u0000-\u001F]+/, '');
  const dangerous = /^[=+\-@\t\r]/.test(str) || /^[=+\-@]/.test(strippedLeading);
  const safe = dangerous ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export interface SafeExportedJob {
  id: string;
  type: string;
  category: string;
  statusLabel: string;
  progress: number | null;
  currentStage: string;
  attempts: number | null;
  maxAttempts: number | null;
  estimatedCost: number | null;
  actualCost: number | null;
  currency: string;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  duration: string;
  sanitizedError: string | null;
}

export function toSafeExportJob(job: JobApiRecord): SafeExportedJob {
  return {
    id: job._id,
    type: job.type,
    category: getJobCategory(job.type),
    statusLabel: getStatusMeta(job.status).label,
    progress: typeof job.progress === 'number' ? job.progress : null,
    currentStage: job.currentStage || '',
    attempts: typeof job.attempts === 'number' ? job.attempts : null,
    maxAttempts: typeof job.maxAttempts === 'number' ? job.maxAttempts : null,
    estimatedCost: typeof job.estimatedCost === 'number' ? job.estimatedCost : null,
    actualCost: typeof job.actualCost === 'number' ? job.actualCost : null,
    currency: job.currency || 'USD',
    createdAt: job.createdAt,
    startedAt: job.startedAt || null,
    completedAt: job.completedAt || null,
    duration: formatDuration(job.startedAt, job.completedAt),
    sanitizedError: job.error?.message ? sanitizeErrorText(job.error.message) : null,
  };
}

export function exportJobsCsv(jobs: JobApiRecord[], filenamePrefix = 'clipflow-jobs') {
  const headers = [
    'JobId',
    'Type',
    'Category',
    'Status',
    'Progress',
    'Stage',
    'Attempts',
    'MaxAttempts',
    'EstimatedCost',
    'ActualCost',
    'Currency',
    'CreatedAt',
    'Duration',
    'SanitizedError',
  ];
  const rows = jobs.map((j) => {
    const s = toSafeExportJob(j);
    return [
      s.id,
      s.type,
      s.category,
      s.statusLabel,
      s.progress ?? '',
      s.currentStage,
      s.attempts ?? '',
      s.maxAttempts ?? '',
      s.estimatedCost ?? '',
      s.actualCost ?? '',
      s.currency,
      s.createdAt,
      s.duration,
      s.sanitizedError ?? '',
    ];
  });
  const csv = [headers, ...rows].map((r) => r.map(sanitizeCsvCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportJobsJson(jobs: JobApiRecord[], filenamePrefix = 'clipflow-jobs') {
  const payload = {
    exportedAt: new Date().toISOString(),
    coverageNotice: 'GET /api/jobs returns a maximum of 100 recent records. Sensitive fields excluded via allowlist.',
    records: jobs.map(toSafeExportJob),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function buildSanitizedDiagnosticsText(jobs: JobApiRecord[]): string {
  const lines = [
    'Clipflow Studio — Recorded Job Diagnostics (Not Complete Execution Logs)',
    `Generated: ${new Date().toISOString()}`,
    `Records Included: ${jobs.length} (Max 100 from GET /api/jobs)`,
    '',
    ...jobs.map((j) => {
      const s = toSafeExportJob(j);
      return `[${s.createdAt}] ${s.id} | ${s.type} | ${s.statusLabel} | Stage: ${s.currentStage || 'N/A'} | Error: ${s.sanitizedError || 'None'}`;
    }),
  ];
  return lines.join('\n');
}
