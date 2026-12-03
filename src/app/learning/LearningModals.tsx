'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  X,
  CheckCircle2,
  Bookmark,
  RotateCcw,
  ExternalLink,
  Search,
  AlertCircle,
  Upload,
} from 'lucide-react';
import {
  type LearningPath,
  type LearningResource,
  type LearningCategory,
  type DifficultyLevel,
  type AIToolEntry,
  type PracticeChallenge,
  LEARNING_CATEGORIES,
  validateAndNormalizeResourceUrl,
} from './learningConstants';
import {
  type LearningBackupPayload,
  validateLearningBackupJson,
  parseResourcesCsvImport,
} from './learningImportExport';

/* ========================================================================== */
/* 1. LEARNING PATH DETAIL DRAWER                                             */
/* ========================================================================== */

export function LearningPathDrawer({
  path,
  completedLessonIds,
  isSaved,
  isStarted,
  noteValue,
  onClose,
  onStartPath,
  onToggleSavePath,
  onToggleLesson,
  onResetPathProgress,
  onSaveNote,
}: {
  path: LearningPath | null;
  completedLessonIds: string[];
  isSaved: boolean;
  isStarted: boolean;
  noteValue: string;
  onClose: () => void;
  onStartPath: (pathId: string) => void;
  onToggleSavePath: (pathId: string) => void;
  onToggleLesson: (lessonId: string) => void;
  onResetPathProgress: (lessonIds: string[]) => void;
  onSaveNote: (pathId: string, content: string) => void;
}) {
  if (!path) return null;

  const allLessonIds = path.modules.flatMap((m) => m.lessons.map((l) => l.id));
  const doneCount = allLessonIds.filter((id) => completedLessonIds.includes(id)).length;
  const pct = allLessonIds.length > 0 ? Math.round((doneCount / allLessonIds.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-2xl h-full overflow-y-auto bg-[#121215] border-l border-white/10 p-5 space-y-5 text-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-0.5 text-[10px] text-violet-200">
                {path.sourceLabel}
              </span>
              <span className="text-[11px] text-zinc-400">{path.category} · {path.difficulty}</span>
              <span className="text-[11px] text-zinc-500">{path.planningEstimateLabel}</span>
            </div>
            <h2 className="text-lg font-bold text-white mt-1.5">{path.title}</h2>
            <p className="text-zinc-400 mt-1">{path.description}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close path drawer" className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar & Actions */}
        <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">
              User-Recorded Progress: {doneCount}/{allLessonIds.length} lessons ({pct}%)
            </span>
            <span className="text-[10px] text-zinc-500">Not verified skill mastery</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-violet-500 rounded-full" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex flex-wrap gap-2">
            {!isStarted && (
              <button type="button" onClick={() => onStartPath(path.id)} className="rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white">
                Start Learning
              </button>
            )}
            <button type="button" onClick={() => onToggleSavePath(path.id)} className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200">
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'text-violet-400 fill-violet-400' : ''}`} />
              {isSaved ? 'Saved' : 'Save Path'}
            </button>
            <Link href={path.relatedRoute} className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-emerald-200">
              Apply in {path.relatedModuleLabel} <ExternalLink className="w-3 h-3" />
            </Link>
            {doneCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Reset all ${doneCount} completed lesson(s) for "${path.title}"?`)) {
                    onResetPathProgress(allLessonIds);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-3 py-1.5 text-rose-300 ml-auto"
              >
                <RotateCcw className="w-3 h-3" /> Reset Progress
              </button>
            )}
          </div>
        </div>

        {/* Objectives & Prerequisites */}
        <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-3.5 space-y-1.5">
          <div><strong className="text-white">Objective:</strong> <span className="text-zinc-300">{path.objective}</span></div>
          <div><strong className="text-white">Prerequisites:</strong> <span className="text-zinc-400">{path.prerequisites.join(', ')}</span></div>
          <div><strong className="text-white">Expected Skills:</strong> <span className="text-zinc-400">{path.expectedSkills.join(' · ')}</span></div>
        </div>

        {/* Modules & Readable Lessons */}
        <div className="space-y-4">
          {path.modules.map((mod) => (
            <div key={mod.id} className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-3">
              <h3 className="text-sm font-semibold text-white">{mod.title}</h3>
              <div className="space-y-3">
                {mod.lessons.map((les) => {
                  const done = completedLessonIds.includes(les.id);
                  return (
                    <div key={les.id} className="rounded-lg border border-white/10 bg-[#121215] p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold text-white">
                          {les.title} <span className="text-[10px] text-zinc-500 font-normal">(Planning Estimate: ~{les.planningMinutes}m)</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleLesson(les.id)}
                          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium ${
                            done
                              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/30'
                              : 'bg-white/5 text-zinc-200 border border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {done ? 'Completed (Undo)' : 'Mark Complete'}
                        </button>
                      </div>
                      <p className="text-zinc-300">{les.summary}</p>
                      <p className="text-zinc-400 leading-relaxed">{les.content}</p>
                      <div className="rounded bg-[#0c0e13] p-2 text-[11px] text-violet-200">
                        <strong>Example:</strong> {les.practicalExample}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Practical Exercise & Self-Review Checklist */}
        <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-2">
          <h3 className="text-sm font-semibold text-white">Practical Assignment: {path.exercise.title}</h3>
          <p className="text-zinc-300">{path.exercise.instructions}</p>
          <div className="text-zinc-400"><strong>Expected Deliverable:</strong> {path.exercise.deliverable}</div>
          <ul className="list-disc pl-5 text-zinc-400 space-y-0.5">
            {path.exercise.checklist.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>

        {/* Path Notes */}
        <label className="block space-y-1">
          <span className="font-semibold text-white">Personal Path Notes (Session-Only)</span>
          <textarea
            rows={3}
            value={noteValue}
            onChange={(e) => onSaveNote(path.id, e.target.value)}
            placeholder="Write takeaways, questions, or ideas from this learning path..."
            className="w-full rounded-lg bg-[#0c0e13] border border-white/10 p-2.5 text-white"
          />
        </label>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 2. ADD / EDIT RESOURCE MODAL (WITH OPTIONAL YOUTUBE/URL INSPECTION)        */
/* ========================================================================== */

export function ResourceModal({
  open,
  existingResources,
  editingResource,
  onClose,
  onSave,
}: {
  open: boolean;
  existingResources: LearningResource[];
  editingResource?: LearningResource | null;
  onClose: () => void;
  onSave: (res: LearningResource) => void;
}) {
  const [title, setTitle] = useState(editingResource?.title || '');
  const [url, setUrl] = useState(editingResource?.url || '');
  const [category, setCategory] = useState<LearningCategory>(editingResource?.category || 'Video Editing');
  const [resourceType, setResourceType] = useState<LearningResource['resourceType']>(
    editingResource?.resourceType || 'YouTube Video',
  );
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(editingResource?.difficulty || 'Beginner');
  const [language, setLanguage] = useState(editingResource?.language || 'English');
  const [tagsStr, setTagsStr] = useState(editingResource?.tags.join(', ') || '');
  const [notes, setNotes] = useState(editingResource?.notes || '');
  const [metadataSource, setMetadataSource] = useState<LearningResource['metadataSource']>(
    editingResource?.metadataSource || 'User-Entered Metadata',
  );
  const [inspectMsg, setInspectMsg] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleInspectUrl = async () => {
    setError(null);
    setInspectMsg(null);
    const check = validateAndNormalizeResourceUrl(url);
    if (!check.valid) return setError(check.error || 'Invalid URL');

    setInspecting(true);
    try {
      const res = await fetch('/api/references/inspect-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setInspectMsg(
          res.status === 401
            ? 'Authentication required for URL metadata inspection. Enter title manually below.'
            : `URL inspection unavailable (HTTP ${res.status}). Enter metadata manually.`,
        );
        return;
      }
      if (json?.data?.title) {
        setTitle(String(json.data.title));
        setMetadataSource('API-Inspected Metadata');
        setInspectMsg('Metadata populated via /api/references/inspect-url (no Reference record created).');
      } else {
        setInspectMsg('No title metadata returned; please enter title manually.');
      }
    } catch {
      setInspectMsg('Network error during inspection. Enter metadata manually.');
    } finally {
      setInspecting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateAndNormalizeResourceUrl(url);
    if (!check.valid || !check.normalized) return setError(check.error || 'Invalid URL.');
    if (!title.trim()) return setError('Resource title is required.');

    const dup = existingResources.some(
      (r) => r.id !== editingResource?.id && r.normalizedUrl === check.normalized,
    );
    if (dup) return setError('Duplicate resource: a resource with this URL already exists.');

    onSave({
      id: editingResource?.id || `res_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      url: url.trim(),
      normalizedUrl: check.normalized,
      category,
      resourceType,
      difficulty,
      language: language.trim() || 'English',
      tags: tagsStr.split(',').map((t) => t.trim()).filter(Boolean),
      notes: notes.trim() || undefined,
      metadataSource,
      bookmarked: editingResource?.bookmarked ?? true,
      completed: editingResource?.completed ?? false,
      createdAt: editingResource?.createdAt || new Date().toISOString(),
    });
    onClose();
  };

  const ytSearchHref = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    title.trim() || category,
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-4 text-xs">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              {editingResource ? 'Edit Learning Resource' : 'Add Learning Resource'}
            </h2>
            <p className="text-[11px] text-amber-300">Session-Only · Export JSON/CSV to keep backups</p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <span className="text-zinc-400">Resource URL (http/https only) *</span>
            <div className="flex gap-2">
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="flex-1 rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
              <button
                type="button"
                disabled={inspecting}
                onClick={handleInspectUrl}
                className="rounded-lg border border-white/15 px-3 py-2 text-zinc-200 hover:bg-white/5"
              >
                {inspecting ? 'Inspecting...' : 'Inspect URL'}
              </button>
            </div>
            {inspectMsg && <p className="text-[11px] text-amber-200">{inspectMsg}</p>}
          </div>

          <label className="block space-y-1">
            <span className="text-zinc-400">Resource Title *</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. DaVinci Resolve Audio Ducking Guide"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value as LearningCategory)} className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white">
              {LEARNING_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={resourceType} onChange={(e) => setResourceType(e.target.value as LearningResource['resourceType'])} className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white">
              <option value="YouTube Video">YouTube Video</option>
              <option value="Playlist">Playlist</option>
              <option value="Article">Article</option>
              <option value="Documentation">Documentation</option>
              <option value="Course">Course</option>
              <option value="Website">Website</option>
              <option value="PDF Link">PDF Link</option>
            </select>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)} className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white">
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="Language" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
            <input value={tagsStr} onChange={(e) => setTagsStr(e.target.value)} placeholder="Tags (comma-separated)" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          </div>

          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes..." className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <a href={ytSearchHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-violet-300 hover:underline">
              <Search className="w-3.5 h-3.5" /> Open YouTube Search <ExternalLink className="w-3 h-3" />
            </a>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-zinc-300">Cancel</button>
              <button type="submit" className="rounded-lg bg-violet-600 px-4 py-2 font-medium text-white">Save Resource</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 3. TOOL COMPARISON DRAWER (2-4 TOOLS, NO FABRICATED SCORES)                */
/* ========================================================================== */

export function ToolComparisonDrawer({
  open,
  tools,
  onClose,
  onRemove,
}: {
  open: boolean;
  tools: AIToolEntry[];
  onClose: () => void;
  onRemove: (id: string) => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl max-h-[85vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-4 text-xs">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Tool Comparison ({tools.length}/4)</h2>
            <p className="text-zinc-400">Side-by-side workflow guidance without fabricated numerical scores.</p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {tools.length < 2 ? (
          <p className="text-zinc-400 py-6 text-center">Select 2 to 4 tools from the AI Tools Directory to compare.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400">
                  <th className="py-2 pr-3">Criteria</th>
                  {tools.map((t) => (
                    <th key={t.id} className="py-2 px-3 text-white">
                      <div className="flex items-center justify-between gap-2">
                        <span>{t.name}</span>
                        <button type="button" onClick={() => onRemove(t.id)} className="text-rose-400 text-[10px]">Remove</button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                <tr>
                  <td className="py-2 pr-3 text-zinc-400">Category</td>
                  {tools.map((t) => <td key={t.id} className="py-2 px-3 text-zinc-200">{t.category}</td>)}
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-zinc-400">Primary Purpose</td>
                  {tools.map((t) => <td key={t.id} className="py-2 px-3 text-zinc-200">{t.purpose}</td>)}
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-zinc-400">Content Types</td>
                  {tools.map((t) => <td key={t.id} className="py-2 px-3 text-zinc-200">{t.contentTypes.join(', ')}</td>)}
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-zinc-400">Learning Difficulty</td>
                  {tools.map((t) => <td key={t.id} className="py-2 px-3 text-zinc-200">{t.learningDifficulty}</td>)}
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-zinc-400">Pricing</td>
                  {tools.map((t) => <td key={t.id} className="py-2 px-3 text-amber-200">{t.pricingNote}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 4. CHALLENGE DETAIL MODAL                                                  */
/* ========================================================================== */

export function ChallengeModal({
  challenge,
  isCompleted,
  noteValue,
  onClose,
  onToggleComplete,
  onSaveNote,
}: {
  challenge: PracticeChallenge | null;
  isCompleted: boolean;
  noteValue: string;
  onClose: () => void;
  onToggleComplete: (id: string) => void;
  onSaveNote: (id: string, content: string) => void;
}) {
  if (!challenge) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-4 text-xs">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[10px] text-violet-300">{challenge.category} · {challenge.difficulty}</span>
            <h2 className="text-base font-bold text-white mt-0.5">{challenge.title}</h2>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        <p className="text-zinc-300">{challenge.instructions}</p>
        <div className="rounded-lg bg-[#0c0e13] border border-white/10 p-3 space-y-1">
          <div className="text-white font-semibold">Expected Deliverable: {challenge.deliverable}</div>
          <ul className="list-disc pl-5 text-zinc-400">
            {challenge.checklist.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>

        <textarea
          rows={3}
          value={noteValue}
          onChange={(e) => onSaveNote(challenge.id, e.target.value)}
          placeholder="Personal notes or draft output..."
          className="w-full rounded-lg bg-[#0c0e13] border border-white/10 p-2.5 text-white"
        />

        <div className="flex flex-wrap justify-between gap-2">
          <Link href={challenge.relatedRoute} className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-zinc-200">
            Open {challenge.relatedLabel} <ExternalLink className="w-3 h-3" />
          </Link>
          <button
            type="button"
            onClick={() => onToggleComplete(challenge.id)}
            className="rounded-lg bg-violet-600 px-4 py-2 font-medium text-white"
          >
            {isCompleted ? 'Reopen Challenge' : 'Mark Challenge Complete'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 5. IMPORT MODAL (JSON BACKUP & CSV RESOURCES)                              */
/* ========================================================================== */

export function LearningImportModal({
  open,
  existingNormalizedUrls,
  onClose,
  onRestoreBackup,
  onImportResources,
}: {
  open: boolean;
  existingNormalizedUrls: Set<string>;
  onClose: () => void;
  onRestoreBackup: (payload: LearningBackupPayload, mode: 'merge' | 'replace') => void;
  onImportResources: (rows: LearningResource[]) => void;
}) {
  const [mode, setMode] = useState<'json_backup' | 'csv_resources'>('json_backup');
  const [mergeMode, setMergeMode] = useState<'merge' | 'replace'>('merge');
  const [rawText, setRawText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [previewBackup, setPreviewBackup] = useState<LearningBackupPayload | null>(null);
  const [previewCsv, setPreviewCsv] = useState<LearningResource[]>([]);

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRawText(await file.text());
  };

  const handleValidate = () => {
    setErr(null);
    setPreviewBackup(null);
    setPreviewCsv([]);
    if (mode === 'json_backup') {
      const res = validateLearningBackupJson(rawText);
      if (!res.valid || !res.data) return setErr(res.error || 'Invalid backup');
      setPreviewBackup(res.data);
    } else {
      const res = parseResourcesCsvImport(rawText, existingNormalizedUrls);
      if (res.errors.length > 0 && res.validRows.length === 0) return setErr(res.errors[0]);
      setPreviewCsv(res.validRows);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-3 text-xs">
        <div className="flex items-start justify-between">
          <h2 className="text-base font-bold text-white">Import Learning Backup / Resources</h2>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex gap-2">
          <select value={mode} onChange={(e) => setMode(e.target.value as 'json_backup' | 'csv_resources')} className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white">
            <option value="json_backup">JSON Learning Backup (v1)</option>
            <option value="csv_resources">CSV Resource List</option>
          </select>
          {mode === 'json_backup' && (
            <select value={mergeMode} onChange={(e) => setMergeMode(e.target.value as 'merge' | 'replace')} className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white">
              <option value="merge">Merge with Session</option>
              <option value="replace">Replace Session</option>
            </select>
          )}
          <label className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#1a1b21] px-3 py-2 text-zinc-200 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> File
            <input type="file" accept=".json,.csv" onChange={handleFile} className="hidden" />
          </label>
        </div>

        <textarea rows={5} value={rawText} onChange={(e) => setRawText(e.target.value)} placeholder="Paste JSON backup or CSV rows (title,url,category,difficulty)..." className="w-full rounded-lg bg-[#1a1b21] border border-white/10 p-2.5 text-white font-mono text-[11px]" />

        {err && <div className="rounded bg-rose-500/10 border border-rose-500/30 p-2 text-rose-200">{err}</div>}
        {previewBackup && (
          <div className="rounded bg-emerald-500/10 border border-emerald-500/30 p-2 text-emerald-200">
            Valid v1 backup: {previewBackup.completedLessonIds.length} lessons, {previewBackup.resources.length} resources, {previewBackup.recordedStudyMinutes} mins.
          </div>
        )}
        {previewCsv.length > 0 && (
          <div className="rounded bg-emerald-500/10 border border-emerald-500/30 p-2 text-emerald-200">
            {previewCsv.length} valid resource(s) ready to import.
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={handleValidate} className="rounded-lg border border-white/15 px-3 py-2 text-zinc-200">Validate</button>
          <button
            type="button"
            disabled={!previewBackup && previewCsv.length === 0}
            onClick={() => {
              if (previewBackup) onRestoreBackup(previewBackup, mergeMode);
              if (previewCsv.length > 0) onImportResources(previewCsv);
              onClose();
            }}
            className="rounded-lg bg-violet-600 disabled:opacity-40 px-4 py-2 font-medium text-white"
          >
            Confirm Import
          </button>
        </div>
      </div>
    </div>
  );
}
