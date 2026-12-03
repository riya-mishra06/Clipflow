import {
  type LearningResource,
  type LearningNote,
  type LearningGoal,
  type StudyPlanTask,
  type LearningCategory,
  type DifficultyLevel,
  LEARNING_CATEGORIES,
  validateAndNormalizeResourceUrl,
} from './learningConstants';

export const LEARNING_BACKUP_VERSION = 1;
const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
const MAX_IMPORT_ROWS = 500;

export interface LearningBackupPayload {
  version: number;
  exportedAt: string;
  sessionOnlyNotice: string;
  completedLessonIds: string[];
  savedPathIds: string[];
  startedPathIds: string[];
  completedChallengeIds: string[];
  startedChallengeIds: string[];
  savedToolIds: string[];
  recordedStudyMinutes: number;
  resources: LearningResource[];
  notes: LearningNote[];
  goals: LearningGoal[];
  studyPlan: StudyPlanTask[];
}

export function sanitizeCsvCell(raw: string | number | null | undefined): string {
  if (raw == null) return '';
  const str = String(raw);
  const stripped = str.replace(/^[\s\u0000-\u001F]+/, '');
  const dangerous = /^[=+\-@\t\r]/.test(str) || /^[=+\-@]/.test(stripped);
  const safe = dangerous ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function parseCsvRfc4180(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export function exportLearningBackupJson(payload: Omit<LearningBackupPayload, 'version' | 'exportedAt' | 'sessionOnlyNotice'>) {
  const full: LearningBackupPayload = {
    version: LEARNING_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    sessionOnlyNotice: 'Session-only Clipflow Learning Hub backup.',
    ...payload,
  };
  const blob = new Blob([JSON.stringify(full, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `clipflow-learning-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportResourcesCsv(resources: LearningResource[]) {
  const headers = ['Title', 'URL', 'Category', 'Type', 'Difficulty', 'Language', 'Bookmarked', 'Completed', 'Source', 'Notes'];
  const rows = resources.map((r) => [
    r.title,
    r.url,
    r.category,
    r.resourceType,
    r.difficulty,
    r.language,
    r.bookmarked ? 'Yes' : 'No',
    r.completed ? 'Yes' : 'No',
    r.metadataSource,
    r.notes || '',
  ]);
  const csv = [headers, ...rows].map((r) => r.map(sanitizeCsvCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `clipflow-learning-resources-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportProgressCsv(stats: {
  completedLessons: number;
  totalLessons: number;
  completedChallenges: number;
  recordedMinutes: number;
  savedResources: number;
}) {
  const headers = ['Metric', 'Value', 'Notes'];
  const rows = [
    ['Completed Lessons', stats.completedLessons, `Out of ${stats.totalLessons} built-in lessons`],
    ['Completed Challenges', stats.completedChallenges, 'User-recorded'],
    ['Recorded Learning Time (Minutes)', stats.recordedMinutes, 'Manually logged'],
    ['Saved Resources', stats.savedResources, 'Session-only'],
  ];
  const csv = [headers, ...rows].map((r) => r.map(sanitizeCsvCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `clipflow-learning-progress-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function validateLearningBackupJson(rawText: string): {
  valid: boolean;
  data?: LearningBackupPayload;
  error?: string;
} {
  if (rawText.length > MAX_IMPORT_BYTES) return { valid: false, error: 'File exceeds 2 MB limit.' };
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== LEARNING_BACKUP_VERSION) {
      return { valid: false, error: 'Unsupported or invalid backup schema version.' };
    }
    const cleanIds = (arr: unknown): string[] =>
      Array.isArray(arr)
        ? Array.from(new Set(arr.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length < 100)))
        : [];
    const mins =
      typeof parsed.recordedStudyMinutes === 'number' &&
      Number.isFinite(parsed.recordedStudyMinutes) &&
      parsed.recordedStudyMinutes >= 0
        ? Math.round(parsed.recordedStudyMinutes)
        : 0;
    const validResources: LearningResource[] = Array.isArray(parsed.resources)
      ? parsed.resources
          .slice(0, MAX_IMPORT_ROWS)
          .filter((r: unknown): r is LearningResource => {
            if (!r || typeof r !== 'object') return false;
            const rec = r as Record<string, unknown>;
            if (typeof rec.title !== 'string' || !rec.title.trim()) return false;
            if (typeof rec.url !== 'string') return false;
            return validateAndNormalizeResourceUrl(rec.url).valid;
          })
      : [];
    return {
      valid: true,
      data: {
        version: LEARNING_BACKUP_VERSION,
        exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
        sessionOnlyNotice: 'Restored session backup',
        completedLessonIds: cleanIds(parsed.completedLessonIds),
        savedPathIds: cleanIds(parsed.savedPathIds),
        startedPathIds: cleanIds(parsed.startedPathIds),
        completedChallengeIds: cleanIds(parsed.completedChallengeIds),
        startedChallengeIds: cleanIds(parsed.startedChallengeIds),
        savedToolIds: cleanIds(parsed.savedToolIds),
        recordedStudyMinutes: mins,
        resources: validResources,
        notes: Array.isArray(parsed.notes) ? parsed.notes.slice(0, MAX_IMPORT_ROWS) : [],
        goals: Array.isArray(parsed.goals) ? parsed.goals.slice(0, MAX_IMPORT_ROWS) : [],
        studyPlan: Array.isArray(parsed.studyPlan) ? parsed.studyPlan.slice(0, MAX_IMPORT_ROWS) : [],
      },
    };
  } catch {
    return { valid: false, error: 'Malformed JSON file.' };
  }
}

export function parseResourcesCsvImport(
  rawText: string,
  existingNormalizedUrls: Set<string>,
): { validRows: LearningResource[]; errors: string[] } {
  if (rawText.length > MAX_IMPORT_BYTES) {
    return { validRows: [], errors: ['CSV exceeds 2 MB limit.'] };
  }
  const rows = parseCsvRfc4180(rawText);
  if (rows.length < 2) {
    return { validRows: [], errors: ['CSV must include a header row and at least 1 data row.'] };
  }
  if (rows.length - 1 > MAX_IMPORT_ROWS) {
    return { validRows: [], errors: [`Row limit exceeded (max ${MAX_IMPORT_ROWS}).`] };
  }
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const titleIdx = headers.indexOf('title');
  const urlIdx = headers.indexOf('url');
  const catIdx = headers.indexOf('category');
  const diffIdx = headers.indexOf('difficulty');
  if (titleIdx === -1 || urlIdx === -1) {
    return { validRows: [], errors: ['CSV must contain "title" and "url" columns.'] };
  }

  const validRows: LearningResource[] = [];
  const errors: string[] = [];
  const seen = new Set(existingNormalizedUrls);

  rows.slice(1).forEach((r, idx) => {
    const title = (r[titleIdx] || '').trim();
    const rawUrl = (r[urlIdx] || '').trim();
    if (!title) {
      errors.push(`Row ${idx + 1}: missing title.`);
      return;
    }
    const check = validateAndNormalizeResourceUrl(rawUrl);
    if (!check.valid || !check.normalized) {
      errors.push(`Row ${idx + 1}: ${check.error || 'invalid URL'}`);
      return;
    }
    if (seen.has(check.normalized)) {
      errors.push(`Row ${idx + 1}: duplicate URL "${rawUrl}".`);
      return;
    }
    seen.add(check.normalized);
    const rawCat = catIdx >= 0 ? (r[catIdx] || '').trim() : '';
    const cat: LearningCategory = LEARNING_CATEGORIES.includes(rawCat as LearningCategory)
      ? (rawCat as LearningCategory)
      : 'Clipflow Academy';
    const rawDiff = diffIdx >= 0 ? (r[diffIdx] || '').trim() : '';
    const diff: DifficultyLevel =
      rawDiff === 'Intermediate' || rawDiff === 'Advanced' ? rawDiff : 'Beginner';

    validRows.push({
      id: `res_imp_${Date.now()}_${idx}`,
      title: title.slice(0, 160),
      url: rawUrl,
      normalizedUrl: check.normalized,
      category: cat,
      resourceType: 'Article',
      difficulty: diff,
      language: 'English',
      tags: ['imported'],
      metadataSource: 'User-Entered Metadata',
      bookmarked: true,
      completed: false,
      createdAt: new Date().toISOString(),
    });
  });

  return { validRows, errors };
}
