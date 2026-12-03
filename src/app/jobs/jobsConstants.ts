export type JobsTab =
  | 'overview'
  | 'active'
  | 'completed'
  | 'failed'
  | 'history'
  | 'resources'
  | 'logs';

export const JOBS_TAB_ITEMS: Array<{ id: JobsTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'active', label: 'Active Jobs' },
  { id: 'completed', label: 'Completed Jobs' },
  { id: 'failed', label: 'Failed Jobs' },
  { id: 'history', label: 'Job History' },
  { id: 'resources', label: 'Processing & Resources' },
  { id: 'logs', label: 'Logs & Diagnostics' },
];

export type SourceHealthStatus =
  | 'Loading'
  | 'Available'
  | 'No Records'
  | 'Authentication Required'
  | 'Authorization Denied'
  | 'API Error'
  | 'Invalid Response'
  | 'Integration Pending';

export interface DataSourceHealth {
  key: string;
  label: string;
  endpoint: string;
  status: SourceHealthStatus;
  statusCode: number | null;
  recordCount: number | null;
  lastUpdatedAt: string | null;
  errorMessage?: string;
}

export type JobStatus =
  | 'QUEUED'
  | 'AWAITING_APPROVAL'
  | 'SCHEDULED'
  | 'PROCESSING'
  | 'RETRY_SCHEDULED'
  | 'CANCELLING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export interface JobApiRecord {
  _id: string;
  userId?: string;
  workspaceId?: string | null;
  projectId?: string | null;
  parentJobId?: string | null;
  type: string;
  status: string;
  priority?: number;
  progress?: number;
  currentStage?: string;
  dependencies?: string[];
  input?: Record<string, unknown>;
  output?: Record<string, unknown> | null;
  attempts?: number;
  maxAttempts?: number;
  approvalStatus?: string;
  estimatedCost?: number;
  actualCost?: number | null;
  currency?: string;
  scheduledAt?: string | null;
  nextRunAt?: string;
  error?: { message?: string; code?: string } | null;
  startedAt?: string | null;
  completedAt?: string | null;
  lastHeartbeatAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkerHealthResponse {
  healthy: boolean;
  activeWorkers: Array<{ status?: string; lastSeenAt?: string }>;
  activeHeavyJobs: number;
  queuedJobsForUser: number;
}

export interface ClipJobRecord {
  _id: string;
  projectId?: string;
  sourceUrl?: string;
  status: string;
  detectedClips?: Array<{ title?: string; viralScore?: number }>;
  error?: string;
  createdAt: string;
}

export interface UgcRecord {
  _id: string;
  title?: string;
  status?: string;
  createdAt?: string;
}

export interface AIGenerationRecord {
  _id: string;
  taskType: string;
  provider?: string;
  model?: string;
  status: string;
  actualCostUsd?: number;
  estimatedCostUsd?: number;
  createdAt: string;
}

export interface AIBudgetRecord {
  monthlyLimitUsd: number;
  reservedUsd: number;
  spentUsd: number;
  periodKey: string;
}

export interface ProjectRecord {
  _id: string;
  title?: string;
  name?: string;
  workspaceId?: string;
}

export interface WorkspaceRecord {
  _id: string;
  name: string;
}

export interface JobCapabilityEntry {
  type: string;
  category: 'Video Processing' | 'Audio Processing' | 'AI / Pipeline' | 'Maintenance';
  definedInModel: boolean;
  enqueueApiAvailable: boolean;
  workerHandlerImplemented: boolean;
  executionVerified: 'Pending Authenticated QA';
}

export const JOB_CAPABILITY_MATRIX: JobCapabilityEntry[] = [
  { type: 'CLIP_PIPELINE', category: 'AI / Pipeline', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'MEDIA_ANALYSIS', category: 'Video Processing', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'AUDIO_EXTRACTION', category: 'Audio Processing', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'TRANSCRIPTION', category: 'Audio Processing', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'SUBTITLE_RENDER', category: 'Video Processing', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'VIDEO_TRIM', category: 'Video Processing', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'VIDEO_SPLIT', category: 'Video Processing', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'VIDEO_CONCAT', category: 'Video Processing', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'SMART_CROP', category: 'Video Processing', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'THUMBNAIL_GENERATION', category: 'Video Processing', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'FRAME_EXTRACTION', category: 'Video Processing', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'TEMP_FILE_CLEANUP', category: 'Maintenance', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
  { type: 'NOOP_TEST', category: 'Maintenance', definedInModel: true, enqueueApiAvailable: true, workerHandlerImplemented: true, executionVerified: 'Pending Authenticated QA' },
];

export function getStatusMeta(status: string): {
  label: string;
  badgeClass: string;
  isActive: boolean;
} {
  switch (status) {
    case 'QUEUED':
      return { label: 'Queued', badgeClass: 'border-violet-500/30 bg-violet-500/15 text-violet-200', isActive: true };
    case 'AWAITING_APPROVAL':
      return { label: 'Awaiting Approval', badgeClass: 'border-amber-500/30 bg-amber-500/15 text-amber-200', isActive: false };
    case 'SCHEDULED':
      return { label: 'Scheduled', badgeClass: 'border-sky-500/30 bg-sky-500/15 text-sky-200', isActive: false };
    case 'PROCESSING':
      return { label: 'Processing', badgeClass: 'border-indigo-500/40 bg-indigo-500/20 text-indigo-200', isActive: true };
    case 'RETRY_SCHEDULED':
      return { label: 'Retry Scheduled', badgeClass: 'border-amber-500/30 bg-amber-500/15 text-amber-200', isActive: true };
    case 'CANCELLING':
      return { label: 'Cancellation Requested', badgeClass: 'border-amber-500/40 bg-amber-500/20 text-amber-200', isActive: true };
    case 'COMPLETED':
      return { label: 'Completed', badgeClass: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-200', isActive: false };
    case 'FAILED':
      return { label: 'Failed', badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-200', isActive: false };
    case 'CANCELLED':
      return { label: 'Cancelled', badgeClass: 'border-zinc-500/40 bg-zinc-500/15 text-zinc-300', isActive: false };
    default:
      return { label: `Unknown (${status || 'N/A'})`, badgeClass: 'border-zinc-500/30 bg-zinc-500/10 text-zinc-400', isActive: false };
  }
}

export function getJobCategory(type: string): string {
  const found = JOB_CAPABILITY_MATRIX.find((c) => c.type === type);
  return found ? found.category : 'Other';
}

export function validateProgress(progress: unknown): {
  valid: boolean;
  value: number | null;
  note?: string;
} {
  if (typeof progress !== 'number' || !Number.isFinite(progress)) {
    return { valid: false, value: null, note: 'Progress unavailable' };
  }
  if (progress < 0 || progress > 100) {
    return { valid: false, value: null, note: `Invalid backend progress (${progress}%)` };
  }
  return { valid: true, value: progress };
}

export function sanitizeErrorText(raw?: string | null): string {
  if (!raw) return 'No error message recorded.';
  return raw
    .replace(/(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, '$1[REDACTED]')
    .replace(/(mongodb(\+srv)?:\/\/)[^\s]+/gi, '$1[REDACTED]')
    .replace(/[A-Za-z]:\\[^\s]+/g, '[PATH_REDACTED]')
    .replace(/\/(Users|home|var|tmp|app)\/[^\s]+/g, '[PATH_REDACTED]')
    .slice(0, 400);
}

const SAFE_INPUT_ALLOWLIST = ['assetId', 'sourceVideoAssetId', 'startSec', 'endSec', 'format', 'language', 'aspectRatio', 'clipCount'];
const SAFE_OUTPUT_ALLOWLIST = ['assetId', 'outputAssetId', 'durationSec', 'width', 'height', 'clipCount', 'summary'];

export function pickSafeDisplayFields(
  obj: Record<string, unknown> | null | undefined,
  kind: 'input' | 'output',
): Array<{ key: string; value: string }> {
  if (!obj || typeof obj !== 'object') return [];
  const allow = kind === 'input' ? SAFE_INPUT_ALLOWLIST : SAFE_OUTPUT_ALLOWLIST;
  const rows: Array<{ key: string; value: string }> = [];
  for (const key of allow) {
    if (key in obj && obj[key] != null) {
      const v = obj[key];
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        rows.push({ key, value: String(v) });
      }
    }
  }
  return rows;
}

export function isSafeHttpOrRelativeUrl(url?: string | null): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatDuration(start?: string | null, end?: string | null): string {
  if (!start || !end) return 'Not Available';
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (!Number.isFinite(ms) || ms < 0) return 'Not Available';
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  return `${Math.floor(sec / 60)}m ${sec % 60}s`;
}

export const VERIFIED_ROUTES = {
  jobs: '/jobs',
  projects: '/projects',
  workspaces: '/workspaces',
  aiAssistant: '/ai-assistant',
  clipping: '/clipping',
  ugc: '/ugc',
  assets: '/assets',
  audio: '/audio',
  storyboards: '/storyboards',
  templates: '/templates',
  campaigns: '/campaigns',
  affiliates: '/affiliates',
  channels: '/channels',
  calendar: '/calendar',
  analytics: '/analytics',
  earnings: '/earnings',
  learning: '/learning',
  settings: '/settings',
} as const;
