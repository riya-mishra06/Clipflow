'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Plus,
  Trash2,
  Edit3,
  Scale,
  Copy,
  Check,
  Printer,
  AlertTriangle,
  Search,
} from 'lucide-react';
import {
  type LearningPath,
  type LearningResource,
  type AIToolEntry,
  type PracticeChallenge,
  type LearningNote,
  type LearningGoal,
  type StudyPlanTask,
  HELP_CENTER_GUIDES,
  TROUBLESHOOTING_GUIDES,
  VERIFIED_ROUTES,
} from './learningConstants';
import { exportResourcesCsv } from './learningImportExport';

/* ========================================================================== */
/* 1. LEARNING PATHS TAB                                                      */
/* ========================================================================== */

export function LearningPathsView({
  paths,
  completedLessonIds,
  savedPathIds,
  onOpenPath,
  onToggleSavePath,
}: {
  paths: LearningPath[];
  completedLessonIds: string[];
  savedPathIds: string[];
  onOpenPath: (p: LearningPath) => void;
  onToggleSavePath: (id: string) => void;
}) {
  if (paths.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center text-xs text-zinc-400">
        No learning paths match the active filters.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
      {paths.map((p) => {
        const allIds = p.modules.flatMap((m) => m.lessons.map((l) => l.id));
        const done = allIds.filter((id) => completedLessonIds.includes(id)).length;
        const pct = allIds.length > 0 ? Math.round((done / allIds.length) * 100) : 0;
        const saved = savedPathIds.includes(p.id);
        return (
          <div key={p.id} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border border-violet-500/30 bg-violet-500/15 px-2 py-0.5 text-[10px] text-violet-200">
                  {p.sourceLabel}
                </span>
                <span className="text-[11px] text-zinc-400">{p.category} · {p.difficulty}</span>
              </div>
              <h3 className="text-sm font-bold text-white">{p.title}</h3>
              <p className="text-zinc-400">{p.description}</p>
              <div className="text-[11px] text-zinc-500">{p.planningEstimateLabel} · {allIds.length} lessons</div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400">Progress: {done}/{allIds.length}</span>
                <span className="font-mono text-white">{pct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-violet-500 rounded-full" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button type="button" onClick={() => onOpenPath(p)} className="rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white">
                  {done > 0 ? 'Continue Learning' : 'Open Path'}
                </button>
                <button type="button" onClick={() => onToggleSavePath(p.id)} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-zinc-300">
                  <Bookmark className={`w-3.5 h-3.5 ${saved ? 'text-violet-400 fill-violet-400' : ''}`} />
                  {saved ? 'Saved' : 'Save'}
                </button>
                <Link href={`/learning/${p.id}`} className="text-zinc-400 hover:text-white ml-auto">
                  Standalone View →
                </Link>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ========================================================================== */
/* 2. COURSES & TUTORIALS (BUILT-IN LESSONS + USER RESOURCES)                 */
/* ========================================================================== */

export function CoursesTutorialsView({
  paths,
  resources,
  onOpenPath,
  onAddResource,
}: {
  paths: LearningPath[];
  resources: LearningResource[];
  onOpenPath: (p: LearningPath) => void;
  onAddResource: () => void;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-amber-200">
        <span>
          <strong>External Course Metadata Policy:</strong> Clipflow never fabricates external instructors, ratings, or prices. Explore original Clipflow Learning Guides below or add verified tutorial links manually.
        </span>
        <button type="button" onClick={onAddResource} className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white">
          <Plus className="w-3.5 h-3.5" /> Add Tutorial / URL
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {paths.flatMap((p) =>
          p.modules.flatMap((m) =>
            m.lessons.map((l) => (
              <div key={l.id} className="rounded-xl border border-white/10 bg-[#121215] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-zinc-400">
                  <span>{p.category} · {p.difficulty}</span>
                  <span>Planning Estimate: ~{l.planningMinutes}m</span>
                </div>
                <div className="font-semibold text-white">{l.title}</div>
                <p className="text-zinc-400">{l.summary}</p>
                <button type="button" onClick={() => onOpenPath(p)} className="text-violet-300 hover:underline">
                  Read in {p.title} →
                </button>
              </div>
            )),
          ),
        )}
      </div>

      {resources.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2">
          <h3 className="text-sm font-semibold text-white">User-Added Tutorials ({resources.length})</h3>
          <div className="divide-y divide-white/10">
            {resources.map((r) => (
              <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-white">{r.title}</div>
                  <div className="text-[10px] text-zinc-400">{r.resourceType} · {r.metadataSource}</div>
                </div>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-violet-300 hover:underline inline-flex items-center gap-1">
                  Open <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 3. AI TOOLS DIRECTORY                                                      */
/* ========================================================================== */

export function AIToolsDirectoryView({
  tools,
  savedToolIds,
  compareIds,
  onToggleSaveTool,
  onToggleCompare,
  onOpenCompareDrawer,
}: {
  tools: AIToolEntry[];
  savedToolIds: string[];
  compareIds: string[];
  onToggleSaveTool: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onOpenCompareDrawer: () => void;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-violet-200">
        <span>
          <strong>Directory Notice:</strong> Listing a tool here does not imply direct Clipflow API integration. Pricing and free credits are subject to change on each provider&apos;s official site.
        </span>
        <button type="button" onClick={onOpenCompareDrawer} className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white">
          <Scale className="w-3.5 h-3.5" /> Compare ({compareIds.length}/4)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tools.map((t) => {
          const saved = savedToolIds.includes(t.id);
          const inCompare = compareIds.includes(t.id);
          return (
            <div key={t.id} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] text-violet-300">{t.category}</span>
                  <h3 className="text-sm font-bold text-white">{t.name}</h3>
                </div>
                <a href={t.officialUrl} target="_blank" rel="noopener noreferrer" className="text-violet-300 hover:underline inline-flex items-center gap-1">
                  Official Site <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-zinc-300">{t.purpose}</p>
              <p className="text-[11px] text-zinc-400"><strong>When to use:</strong> {t.whenToUse}</p>
              <div className="text-[10px] text-amber-200">{t.pricingNote}</div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button type="button" onClick={() => onToggleSaveTool(t.id)} className="inline-flex items-center gap-1 rounded border border-white/10 px-2.5 py-1 text-zinc-200">
                  <Bookmark className={`w-3 h-3 ${saved ? 'text-violet-400 fill-violet-400' : ''}`} />
                  {saved ? 'Saved' : 'Save'}
                </button>
                <button type="button" onClick={() => onToggleCompare(t.id)} className={`rounded border px-2.5 py-1 ${inCompare ? 'border-violet-500 bg-violet-500/20 text-white' : 'border-white/10 text-zinc-300'}`}>
                  {inCompare ? 'In Comparison' : '+ Compare'}
                </button>
                <Link href={t.relatedRoute} className="text-zinc-400 hover:text-white ml-auto">
                  Related Module →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 4. RESOURCE LIBRARY                                                        */
/* ========================================================================== */

export function ResourceLibraryView({
  resources,
  onAdd,
  onEdit,
  onDelete,
  onToggleBookmark,
  onToggleComplete,
}: {
  resources: LearningResource[];
  onAdd: () => void;
  onEdit: (r: LearningResource) => void;
  onDelete: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onToggleComplete: (id: string) => void;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-zinc-400">Session-Only Resource Library ({resources.length} item(s))</span>
        <div className="flex gap-2">
          <button type="button" onClick={() => exportResourcesCsv(resources)} className="rounded-lg border border-white/10 px-3 py-1.5 text-zinc-200">
            Export CSV
          </button>
          <button type="button" onClick={onAdd} className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white">
            <Plus className="w-3.5 h-3.5" /> Add Resource
          </button>
        </div>
      </div>

      {resources.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-white">No saved learning resources yet</p>
          <p className="text-zinc-400">Add YouTube tutorials, documentation links, or articles to organize your study library.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {resources.map((r) => (
            <div key={r.id} className="rounded-xl border border-white/10 bg-[#121215] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-white hover:underline inline-flex items-center gap-1">
                    {r.title} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-zinc-300">
                    {r.metadataSource}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-400">{r.category} · {r.resourceType} · {r.difficulty}</div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => onToggleComplete(r.id)} className={`rounded border px-2 py-1 ${r.completed ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200' : 'border-white/10 text-zinc-300'}`}>
                  {r.completed ? 'Done' : 'Mark Done'}
                </button>
                <button type="button" onClick={() => onToggleBookmark(r.id)} className="text-zinc-300">
                  <Bookmark className={`w-4 h-4 ${r.bookmarked ? 'text-violet-400 fill-violet-400' : ''}`} />
                </button>
                <button type="button" onClick={() => onEdit(r)} className="text-zinc-300 hover:text-white"><Edit3 className="w-3.5 h-3.5" /></button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Remove resource "${r.title}"?`)) onDelete(r.id);
                  }}
                  className="text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 5. PRACTICE & CHALLENGES                                                   */
/* ========================================================================== */

export function PracticeChallengesView({
  challenges,
  completedChallengeIds,
  onOpenChallenge,
}: {
  challenges: PracticeChallenge[];
  completedChallengeIds: string[];
  onOpenChallenge: (c: PracticeChallenge) => void;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
      {challenges.map((c) => {
        const done = completedChallengeIds.includes(c.id);
        return (
          <div key={c.id} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-violet-300">{c.category} · {c.difficulty}</span>
                {done && <span className="text-[10px] text-emerald-300 inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Completed</span>}
              </div>
              <h3 className="text-sm font-bold text-white">{c.title}</h3>
              <p className="text-zinc-400">{c.objective}</p>
            </div>
            <div className="flex items-center justify-between pt-1">
              <button type="button" onClick={() => onOpenChallenge(c)} className="rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white">
                {done ? 'Review Challenge' : 'Start Challenge'}
              </button>
              <Link href={c.relatedRoute} className="text-zinc-400 hover:text-white">
                {c.relatedLabel} →
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ========================================================================== */
/* 6. MY LEARNING (NOTES, GOALS, STUDY TIME & DETERMINISTIC PLANNER)          */
/* ========================================================================== */

export function MyLearningView({
  paths,
  completedLessonIds,
  recordedStudyMinutes,
  onAddStudyMinutes,
  notes,
  onAddNote,
  onDeleteNote,
  goals,
  onAddGoal,
  onToggleGoal,
  onDeleteGoal,
  studyPlan,
  onGenerateStudyPlan,
  onTogglePlanTask,
}: {
  paths: LearningPath[];
  completedLessonIds: string[];
  recordedStudyMinutes: number;
  onAddStudyMinutes: (mins: number) => void;
  notes: LearningNote[];
  onAddNote: (n: LearningNote) => void;
  onDeleteNote: (id: string) => void;
  goals: LearningGoal[];
  onAddGoal: (g: LearningGoal) => void;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  studyPlan: StudyPlanTask[];
  onGenerateStudyPlan: (tasks: StudyPlanTask[]) => void;
  onTogglePlanTask: (id: string) => void;
}) {
  const [logMins, setLogMins] = useState('30');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDate, setGoalDate] = useState(new Date().toISOString().slice(0, 10));

  // Deterministic Study Planner
  const [planPathId, setPlanPathId] = useState(paths[0]?.id || '');
  const [planStart, setPlanStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [planTarget, setPlanTarget] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [studyDaysPerWeek, setStudyDaysPerWeek] = useState('4');
  const [dailyMins, setDailyMins] = useState('30');
  const [planError, setPlanError] = useState<string | null>(null);
  const [planWarning, setPlanWarning] = useState<string | null>(null);
  const [copiedPlan, setCopiedPlan] = useState(false);

  const handleBuildPlan = (e: React.FormEvent) => {
    e.preventDefault();
    setPlanError(null);
    setPlanWarning(null);
    const path = paths.find((p) => p.id === planPathId);
    if (!path) return setPlanError('Select a learning path.');
    if (!planStart || !planTarget || planTarget < planStart) {
      return setPlanError('Target date cannot be earlier than start date.');
    }
    const daysWk = Number(studyDaysPerWeek);
    const minsDay = Number(dailyMins);
    if (!Number.isFinite(daysWk) || daysWk <= 0 || daysWk > 7) {
      return setPlanError('Available study days/week must be between 1 and 7.');
    }
    if (!Number.isFinite(minsDay) || minsDay <= 0) {
      return setPlanError('Daily study duration must be > 0 minutes.');
    }

    const remaining = path.modules
      .flatMap((m) => m.lessons)
      .filter((l) => !completedLessonIds.includes(l.id));
    if (remaining.length === 0) {
      return setPlanError('All lessons in this path are already completed.');
    }

    const totalDaysWindow = Math.max(
      1,
      Math.round((new Date(planTarget).getTime() - new Date(planStart).getTime()) / 86400000) + 1,
    );
    const estStudySessions = Math.max(1, Math.floor((totalDaysWindow / 7) * daysWk));
    const availableTotalMins = estStudySessions * minsDay;
    const neededMins = remaining.reduce((s, l) => s + l.planningMinutes, 0);

    if (availableTotalMins < neededMins) {
      setPlanWarning(
        `Scheduling Warning: Remaining lessons have a planning estimate of ${neededMins} mins, but your selected window provides ~${availableTotalMins} mins. Extend your target date or increase daily minutes.`,
      );
    }

    const tasks: StudyPlanTask[] = remaining.map((l, idx) => {
      const offsetDays = Math.min(totalDaysWindow - 1, Math.floor((idx * totalDaysWindow) / remaining.length));
      const d = new Date(new Date(planStart).getTime() + offsetDays * 86400000).toISOString().slice(0, 10);
      return {
        id: `plan_${l.id}_${idx}`,
        dayIndex: idx + 1,
        date: d,
        lessonId: l.id,
        lessonTitle: l.title,
        planningMinutes: l.planningMinutes,
        completed: false,
      };
    });
    onGenerateStudyPlan(tasks);
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Manual Study Time Logger */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-semibold text-white">Manually Recorded Study Time: {recordedStudyMinutes} mins</div>
          <div className="text-[11px] text-zinc-400">Tab-open time is never counted automatically.</div>
        </div>
        <div className="flex items-center gap-2">
          <input type="number" min="1" max="600" value={logMins} onChange={(e) => setLogMins(e.target.value)} className="w-20 rounded bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white" />
          <button
            type="button"
            onClick={() => {
              const v = Number(logMins);
              if (Number.isFinite(v) && v > 0 && v <= 600) onAddStudyMinutes(Math.round(v));
            }}
            className="rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white"
          >
            + Log Study Time
          </button>
        </div>
      </div>

      {/* Deterministic Study Planner */}
      <form onSubmit={handleBuildPlan} className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">Personal Study Planner (Deterministic · Planning Estimates)</h3>
          <Link href={VERIFIED_ROUTES.calendar} className="text-violet-300 hover:underline">
            Plan in Calendar &amp; Publish →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          <select value={planPathId} onChange={(e) => setPlanPathId(e.target.value)} className="rounded bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white">
            {paths.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          <input type="date" value={planStart} onChange={(e) => setPlanStart(e.target.value)} className="rounded bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white" />
          <input type="date" value={planTarget} onChange={(e) => setPlanTarget(e.target.value)} className="rounded bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white" />
          <input type="number" min="1" max="7" value={studyDaysPerWeek} onChange={(e) => setStudyDaysPerWeek(e.target.value)} placeholder="Days/wk" className="rounded bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white" />
          <input type="number" min="5" max="480" value={dailyMins} onChange={(e) => setDailyMins(e.target.value)} placeholder="Mins/day" className="rounded bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white" />
        </div>
        {planError && <div className="rounded bg-rose-500/10 border border-rose-500/30 p-2 text-rose-200">{planError}</div>}
        {planWarning && (
          <div className="rounded bg-amber-500/10 border border-amber-500/30 p-2 text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{planWarning}</span>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white">Generate Study Plan</button>
          {studyPlan.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  const txt = studyPlan.map((t) => `${t.date}: ${t.lessonTitle} (~${t.planningMinutes}m)`).join('\n');
                  navigator.clipboard?.writeText(txt);
                  setCopiedPlan(true);
                  setTimeout(() => setCopiedPlan(false), 1500);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200"
              >
                {copiedPlan ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedPlan ? 'Copied' : 'Copy Plan'}
              </button>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200">
                <Printer className="w-3.5 h-3.5" /> Print-Friendly
              </button>
            </>
          )}
        </div>
        {studyPlan.length > 0 && (
          <div className="divide-y divide-white/10 pt-2">
            {studyPlan.map((t) => (
              <label key={t.id} className="py-2 flex items-center justify-between gap-2 cursor-pointer">
                <span className="flex items-center gap-2">
                  <input type="checkbox" checked={t.completed} onChange={() => onTogglePlanTask(t.id)} />
                  <span className={t.completed ? 'line-through text-zinc-500' : 'text-white'}>{t.lessonTitle}</span>
                </span>
                <span className="font-mono text-zinc-400">{t.date} (~{t.planningMinutes}m)</span>
              </label>
            ))}
          </div>
        )}
      </form>

      {/* Notes & Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
          <h3 className="text-sm font-semibold text-white">Learning Notes ({notes.length})</h3>
          <div className="space-y-2">
            <input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Note title" className="w-full rounded bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white" />
            <textarea rows={2} value={noteContent} onChange={(e) => setNoteContent(e.target.value)} placeholder="Write plain-text note..." className="w-full rounded bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white" />
            <button
              type="button"
              onClick={() => {
                if (!noteTitle.trim() || !noteContent.trim()) return;
                onAddNote({
                  id: `note_${Date.now()}`,
                  title: noteTitle.trim(),
                  scope: 'General',
                  content: noteContent.trim(),
                  updatedAt: new Date().toISOString(),
                });
                setNoteTitle('');
                setNoteContent('');
              }}
              className="rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white"
            >
              Save Note
            </button>
          </div>
          {notes.map((n) => (
            <div key={n.id} className="rounded bg-[#0c0e13] border border-white/10 p-2.5 space-y-1">
              <div className="flex justify-between font-semibold text-white">
                <span>{n.title}</span>
                <button type="button" onClick={() => { if (window.confirm(`Delete note "${n.title}"?`)) onDeleteNote(n.id); }} className="text-rose-400">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-zinc-300 whitespace-pre-wrap">{n.content}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
          <h3 className="text-sm font-semibold text-white">Learning Goals ({goals.length})</h3>
          <div className="flex gap-2">
            <input value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} placeholder="Goal (e.g. Finish Clipping Path)" className="flex-1 rounded bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white" />
            <input type="date" value={goalDate} onChange={(e) => setGoalDate(e.target.value)} className="rounded bg-[#1a1b21] border border-white/10 px-2 py-1.5 text-white" />
            <button
              type="button"
              onClick={() => {
                if (!goalTitle.trim()) return;
                onAddGoal({ id: `goal_${Date.now()}`, title: goalTitle.trim(), targetDate: goalDate, completed: false });
                setGoalTitle('');
              }}
              className="rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white"
            >
              Add
            </button>
          </div>
          {goals.map((g) => (
            <div key={g.id} className="rounded bg-[#0c0e13] border border-white/10 p-2.5 flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={g.completed} onChange={() => onToggleGoal(g.id)} />
                <span className={g.completed ? 'line-through text-zinc-500' : 'text-white'}>{g.title}</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-400 font-mono">{g.targetDate}</span>
                <button type="button" onClick={() => onDeleteGoal(g.id)} className="text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 7. HELP CENTER (21 MODULE GUIDES + TROUBLESHOOTING)                        */
/* ========================================================================== */

export function HelpCenterView() {
  const [helpQuery, setHelpQuery] = useState('');

  const filteredModules = useMemo(() => {
    const q = helpQuery.trim().toLowerCase();
    if (!q) return HELP_CENTER_GUIDES;
    return HELP_CENTER_GUIDES.filter((g) =>
      `${g.name} ${g.purpose} ${g.availableFeatures} ${g.limitations}`.toLowerCase().includes(q),
    );
  }, [helpQuery]);

  return (
    <div className="space-y-5 text-xs">
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={helpQuery}
          onChange={(e) => setHelpQuery(e.target.value)}
          placeholder="Search all 21 Clipflow module guides..."
          className="w-full rounded-xl bg-[#121215] border border-white/10 pl-9 pr-3 py-2.5 text-white"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredModules.map((g) => (
          <div key={g.id} className="rounded-xl border border-white/10 bg-[#121215] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Link href={g.route} className="font-semibold text-white hover:underline">
                {g.name} →
              </Link>
              <span className="text-[10px] text-amber-200">{g.status === 'Frontend Complete (Integration Pending)' ? 'Frontend Ready' : 'Studio'}</span>
            </div>
            <p className="text-zinc-300">{g.purpose}</p>
            <p className="text-[11px] text-zinc-400"><strong>Available:</strong> {g.availableFeatures}</p>
            <p className="text-[11px] text-zinc-500"><strong>Limitations:</strong> {g.limitations}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white">Practical Troubleshooting Guides</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {TROUBLESHOOTING_GUIDES.map((t) => (
            <div key={t.id} className="rounded-lg bg-[#0c0e13] border border-white/10 p-3 space-y-1">
              <div className="font-semibold text-white">{t.title}</div>
              <div className="text-zinc-400"><strong>Cause:</strong> {t.cause}</div>
              <div className="text-zinc-300"><strong>Action:</strong> {t.action}</div>
              <Link href={t.route} className="text-violet-300 hover:underline inline-block pt-0.5">Open Module →</Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
