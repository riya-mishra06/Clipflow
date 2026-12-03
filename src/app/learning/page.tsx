'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Plus,
  Download,
  Upload,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import {
  type LearningTab,
  type LearningPath,
  type LearningResource,
  type PracticeChallenge,
  type LearningNote,
  type LearningGoal,
  type StudyPlanTask,
  LEARNING_TAB_ITEMS,
  LEARNING_PATHS,
  PRACTICE_CHALLENGES,
  AI_TOOLS_DIRECTORY,
  VERIFIED_ROUTES,
} from './learningConstants';
import {
  exportLearningBackupJson,
  exportProgressCsv,
  type LearningBackupPayload,
} from './learningImportExport';
import LearningFilterToolbar, {
  DEFAULT_LEARNING_FILTERS,
  type LearningFilterState,
} from './LearningFilterToolbar';
import {
  LearningPathDrawer,
  ResourceModal,
  ToolComparisonDrawer,
  ChallengeModal,
  LearningImportModal,
} from './LearningModals';
import {
  LearningPathsView,
  CoursesTutorialsView,
  AIToolsDirectoryView,
  ResourceLibraryView,
  PracticeChallengesView,
  MyLearningView,
  HelpCenterView,
} from './LearningSubTabs';

export default function LearningHubPage() {
  const [activeTab, setActiveTab] = useState<LearningTab>('overview');
  const [filters, setFilters] = useState<LearningFilterState>(DEFAULT_LEARNING_FILTERS);

  // Session-only learning state (unique IDs to prevent duplicate counting)
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);
  const [startedPathIds, setStartedPathIds] = useState<string[]>([]);
  const [savedPathIds, setSavedPathIds] = useState<string[]>([]);
  const [completedChallengeIds, setCompletedChallengeIds] = useState<string[]>([]);
  const [savedToolIds, setSavedToolIds] = useState<string[]>([]);
  const [compareToolIds, setCompareToolIds] = useState<string[]>([]);
  const [recordedStudyMinutes, setRecordedStudyMinutes] = useState<number>(0);
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [notes, setNotes] = useState<LearningNote[]>([]);
  const [pathNotes, setPathNotes] = useState<Record<string, string>>({});
  const [challengeNotes, setChallengeNotes] = useState<Record<string, string>>({});
  const [goals, setGoals] = useState<LearningGoal[]>([]);
  const [studyPlan, setStudyPlan] = useState<StudyPlanTask[]>([]);

  // Drawers & Modals
  const [activePath, setActivePath] = useState<LearningPath | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<PracticeChallenge | null>(null);
  const [resourceModalOpen, setResourceModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<LearningResource | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  // AI Learning Prompt Builder
  const [aiTopic, setAiTopic] = useState('Explain Short-Form Hooks');
  const [customAiPrompt, setCustomAiPrompt] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const hasSessionProgress =
    completedLessonIds.length > 0 ||
    resources.length > 0 ||
    notes.length > 0 ||
    goals.length > 0 ||
    recordedStudyMinutes > 0 ||
    completedChallengeIds.length > 0;

  useEffect(() => {
    if (!hasSessionProgress) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasSessionProgress]);

  const totalBuiltInLessons = useMemo(
    () => LEARNING_PATHS.reduce((s, p) => s + p.modules.reduce((ms, m) => ms + m.lessons.length, 0), 0),
    [],
  );

  // Filtered lists
  const filteredPaths = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return LEARNING_PATHS.filter((p) => {
      if (filters.category !== 'All' && p.category !== filters.category) return false;
      if (filters.difficulty !== 'All' && p.difficulty !== filters.difficulty) return false;
      if (filters.onlySaved && !savedPathIds.includes(p.id)) return false;
      if (q && !`${p.title} ${p.description} ${p.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [filters, savedPathIds]);

  const filteredTools = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return AI_TOOLS_DIRECTORY.filter((t) => {
      if (filters.onlySaved && !savedToolIds.includes(t.id)) return false;
      if (q && !`${t.name} ${t.category} ${t.purpose}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [filters.search, filters.onlySaved, savedToolIds]);

  const filteredResources = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return resources.filter((r) => {
      if (filters.category !== 'All' && r.category !== filters.category) return false;
      if (filters.difficulty !== 'All' && r.difficulty !== filters.difficulty) return false;
      if (filters.onlySaved && !r.bookmarked) return false;
      if (q && !`${r.title} ${r.url} ${r.tags.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [resources, filters]);

  const filteredChallenges = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return PRACTICE_CHALLENGES.filter((c) => {
      if (filters.category !== 'All' && c.category !== filters.category) return false;
      if (filters.difficulty !== 'All' && c.difficulty !== filters.difficulty) return false;
      if (q && !`${c.title} ${c.objective} ${c.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [filters]);

  // KPI metrics (strictly from user-recorded state)
  const kpis = useMemo(() => {
    const activePathsCount = LEARNING_PATHS.filter((p) => {
      const ids = p.modules.flatMap((m) => m.lessons.map((l) => l.id));
      const done = ids.filter((id) => completedLessonIds.includes(id)).length;
      return startedPathIds.includes(p.id) || (done > 0 && done < ids.length);
    }).length;

    const skillsSet = new Set<string>();
    LEARNING_PATHS.forEach((p) => {
      const ids = p.modules.flatMap((m) => m.lessons.map((l) => l.id));
      const hasAny = startedPathIds.includes(p.id) || ids.some((id) => completedLessonIds.includes(id));
      if (hasAny) p.expectedSkills.forEach((sk) => skillsSet.add(sk));
    });

    return {
      activePathsCount,
      completedLessonsCount: completedLessonIds.length,
      recordedMinutes: recordedStudyMinutes,
      savedResourcesCount: resources.filter((r) => r.bookmarked).length,
      completedChallengesCount: completedChallengeIds.length,
      skillsInProgressCount: skillsSet.size,
    };
  }, [completedLessonIds, startedPathIds, recordedStudyMinutes, resources, completedChallengeIds]);

  const defaultAiPrompt = useMemo(() => {
    return [
      `Clipflow Learning Request — ${aiTopic}:`,
      `- Completed Lessons: ${kpis.completedLessonsCount}/${totalBuiltInLessons}`,
      `- Completed Practice Challenges: ${kpis.completedChallengesCount}/${PRACTICE_CHALLENGES.length}`,
      'Please explain this topic simply for a creator and suggest 1 practical 15-minute exercise.',
    ].join('\n');
  }, [aiTopic, kpis.completedLessonsCount, kpis.completedChallengesCount, totalBuiltInLessons]);

  const effectiveAiPrompt = customAiPrompt || defaultAiPrompt;

  const toggleUnique = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  const handleRestoreBackup = (payload: LearningBackupPayload, mode: 'merge' | 'replace') => {
    if (mode === 'replace') {
      setCompletedLessonIds(payload.completedLessonIds);
      setSavedPathIds(payload.savedPathIds);
      setStartedPathIds(payload.startedPathIds);
      setCompletedChallengeIds(payload.completedChallengeIds);
      setSavedToolIds(payload.savedToolIds);
      setRecordedStudyMinutes(payload.recordedStudyMinutes);
      setResources(payload.resources);
      setNotes(payload.notes);
      setGoals(payload.goals);
      setStudyPlan(payload.studyPlan);
    } else {
      setCompletedLessonIds((prev) => Array.from(new Set([...prev, ...payload.completedLessonIds])));
      setSavedPathIds((prev) => Array.from(new Set([...prev, ...payload.savedPathIds])));
      setStartedPathIds((prev) => Array.from(new Set([...prev, ...payload.startedPathIds])));
      setCompletedChallengeIds((prev) => Array.from(new Set([...prev, ...payload.completedChallengeIds])));
      setSavedToolIds((prev) => Array.from(new Set([...prev, ...payload.savedToolIds])));
      setRecordedStudyMinutes((prev) => prev + payload.recordedStudyMinutes);
      setResources((prev) => {
        const seen = new Set(prev.map((r) => r.normalizedUrl));
        return [...prev, ...payload.resources.filter((r) => !seen.has(r.normalizedUrl))];
      });
      setNotes((prev) => [...prev, ...payload.notes]);
      setGoals((prev) => [...prev, ...payload.goals]);
      setStudyPlan((prev) => [...prev, ...payload.studyPlan]);
    }
  };

  const kpiCards: Array<{ label: string; value: string; sub: string; tab: LearningTab }> = [
    { label: 'Active Learning Paths', value: String(kpis.activePathsCount), sub: 'Started or in-progress', tab: 'paths' },
    { label: 'Completed Lessons', value: `${kpis.completedLessonsCount}/${totalBuiltInLessons}`, sub: 'User-recorded only', tab: 'my_learning' },
    { label: 'Recorded Learning Time', value: `${kpis.recordedMinutes}m`, sub: 'Manually logged minutes', tab: 'my_learning' },
    { label: 'Saved Resources', value: String(kpis.savedResourcesCount), sub: 'Bookmarked in session', tab: 'library' },
    { label: 'Completed Challenges', value: `${kpis.completedChallengesCount}/${PRACTICE_CHALLENGES.length}`, sub: 'Practical exercises', tab: 'challenges' },
    { label: 'Skills in Progress', value: String(kpis.skillsInProgressCount), sub: 'From active learning paths', tab: 'my_learning' },
  ];

  const existingNormalizedUrls = useMemo(
    () => new Set(resources.map((r) => r.normalizedUrl)),
    [resources],
  );

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <GraduationCap className="w-6 h-6 text-violet-400" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Learning Hub</h1>
            <span className="text-[11px] rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-violet-200">
              Creator Academy · Session-Only Progress
            </span>
          </div>
          <p className="text-sm text-zinc-400 mt-1">
            Learn creator skills, discover useful resources and apply your knowledge to real projects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePath(LEARNING_PATHS[0])}
            className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-medium text-white"
          >
            Continue Learning
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingResource(null);
              setResourceModalOpen(true);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200"
          >
            <Plus className="w-3.5 h-3.5" /> Add Resource
          </button>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200"
          >
            <Upload className="w-3.5 h-3.5" /> Import Backup / CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportLearningBackupJson({
                completedLessonIds,
                savedPathIds,
                startedPathIds,
                completedChallengeIds,
                startedChallengeIds: [],
                savedToolIds,
                recordedStudyMinutes,
                resources,
                notes,
                goals,
                studyPlan,
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200"
          >
            <Download className="w-3.5 h-3.5" /> Backup JSON
          </button>
          <button
            type="button"
            onClick={() =>
              exportProgressCsv({
                completedLessons: kpis.completedLessonsCount,
                totalLessons: totalBuiltInLessons,
                completedChallenges: kpis.completedChallengesCount,
                recordedMinutes: recordedStudyMinutes,
                savedResources: kpis.savedResourcesCount,
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200"
          >
            <Download className="w-3.5 h-3.5" /> Progress CSV
          </button>
        </div>
      </div>

      {/* Session-Only Notice */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
        <strong>Session-Only Notice:</strong> No learning persistence API exists yet. Lesson completions, notes, bookmarks, challenges, and study plans remain in browser memory for this session—use <em>Backup JSON</em> before refreshing or navigating away.
      </div>

      {/* 6 Clickable KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpiCards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => setActiveTab(c.tab)}
            className={`text-left rounded-xl border p-3.5 transition-colors hover:border-violet-500/50 ${
              activeTab === c.tab ? 'border-violet-500/40 bg-[#16171d]' : 'border-white/10 bg-[#121215]'
            }`}
          >
            <div className="text-[11px] text-zinc-400">{c.label}</div>
            <div className="text-lg font-bold font-mono text-white mt-1">{c.value}</div>
            <div className="text-[10px] text-zinc-500 mt-0.5">{c.sub}</div>
          </button>
        ))}
      </div>

      {/* Shared Filters */}
      <LearningFilterToolbar filters={filters} onChange={setFilters} />

      {/* 8 Internal Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-white/10">
        {LEARNING_TAB_ITEMS.map((t) => (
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
        <div className="space-y-5 text-xs">
          {/* Rule-Based Recommended Paths */}
          <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Recommended Learning Paths</h2>
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] text-zinc-300">
                Rule-Based — Not AI-Generated
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {LEARNING_PATHS.slice(0, 3).map((p) => (
                <div key={p.id} className="rounded-lg border border-white/10 bg-[#0c0e13] p-3 space-y-2">
                  <div className="text-[10px] text-violet-300">{p.category} · {p.difficulty}</div>
                  <div className="font-semibold text-white">{p.title}</div>
                  <p className="text-zinc-400">{p.description}</p>
                  <button type="button" onClick={() => setActivePath(p)} className="text-violet-300 hover:underline">
                    Open Path →
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* AI Learning Assistant Prompt Builder */}
          <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-violet-400" />
                <h2 className="text-sm font-semibold text-white">AI Learning Assistant (Integration Pending)</h2>
              </div>
              <Link href={VERIFIED_ROUTES.aiAssistant} className="text-violet-300 hover:underline inline-flex items-center gap-1">
                Open AI Assistant <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                'Explain This Topic',
                'Explain Like a Beginner',
                'Create Learning Roadmap',
                'Generate Practice Questions',
                'Summarize My Notes',
              ].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setAiTopic(t);
                    setCustomAiPrompt('');
                  }}
                  className={`rounded-full border px-2.5 py-1 text-[11px] ${
                    aiTopic === t ? 'border-violet-500 bg-violet-500/20 text-white' : 'border-white/10 text-zinc-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <textarea
              rows={4}
              value={effectiveAiPrompt}
              onChange={(e) => setCustomAiPrompt(e.target.value)}
              className="w-full rounded-lg bg-[#0c0e13] border border-white/10 p-2.5 text-zinc-200 font-mono text-[11px]"
            />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(effectiveAiPrompt);
                setCopiedPrompt(true);
                setTimeout(() => setCopiedPrompt(false), 1500);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white"
            >
              {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedPrompt ? 'Prompt Copied' : 'Copy Editable Prompt'}
            </button>
          </div>

          {/* Creator Workflow Quick Links */}
          <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2">
            <div className="font-semibold text-white">Apply Learning to Clipflow Modules</div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'AI Assistant', href: VERIFIED_ROUTES.aiAssistant },
                { label: 'Clipping Studio', href: VERIFIED_ROUTES.clipping },
                { label: 'UGC Studio', href: VERIFIED_ROUTES.ugc },
                { label: 'Storyboards', href: VERIFIED_ROUTES.storyboards },
                { label: 'Audio & Voiceover', href: VERIFIED_ROUTES.audio },
                { label: 'Motion & Toolkit', href: VERIFIED_ROUTES.toolkit },
                { label: 'Asset Library', href: VERIFIED_ROUTES.assets },
                { label: 'Reference Library', href: VERIFIED_ROUTES.references },
                { label: 'Trend Discovery', href: VERIFIED_ROUTES.trends },
                { label: 'Campaigns', href: VERIFIED_ROUTES.campaigns },
                { label: 'Affiliates', href: VERIFIED_ROUTES.affiliates },
                { label: 'Calendar & Publish', href: VERIFIED_ROUTES.calendar },
                { label: 'Social Accounts', href: VERIFIED_ROUTES.channels },
                { label: 'Analytics', href: VERIFIED_ROUTES.analytics },
                { label: 'Finance & Budgets', href: VERIFIED_ROUTES.earnings },
                { label: 'Background Jobs', href: VERIFIED_ROUTES.jobs },
                { label: 'Settings', href: VERIFIED_ROUTES.settings },
              ].map((m) => (
                <Link key={m.href} href={m.href} className="rounded-lg border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-zinc-300 hover:text-white">
                  {m.label} →
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'paths' && (
        <LearningPathsView
          paths={filteredPaths}
          completedLessonIds={completedLessonIds}
          savedPathIds={savedPathIds}
          onOpenPath={(p) => setActivePath(p)}
          onToggleSavePath={(id) => setSavedPathIds((prev) => toggleUnique(prev, id))}
        />
      )}

      {activeTab === 'courses' && (
        <CoursesTutorialsView
          paths={filteredPaths}
          resources={filteredResources}
          onOpenPath={(p) => setActivePath(p)}
          onAddResource={() => {
            setEditingResource(null);
            setResourceModalOpen(true);
          }}
        />
      )}

      {activeTab === 'tools' && (
        <AIToolsDirectoryView
          tools={filteredTools}
          savedToolIds={savedToolIds}
          compareIds={compareToolIds}
          onToggleSaveTool={(id) => setSavedToolIds((prev) => toggleUnique(prev, id))}
          onToggleCompare={(id) =>
            setCompareToolIds((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev,
            )
          }
          onOpenCompareDrawer={() => setCompareOpen(true)}
        />
      )}

      {activeTab === 'library' && (
        <ResourceLibraryView
          resources={filteredResources}
          onAdd={() => {
            setEditingResource(null);
            setResourceModalOpen(true);
          }}
          onEdit={(r) => {
            setEditingResource(r);
            setResourceModalOpen(true);
          }}
          onDelete={(id) => setResources((prev) => prev.filter((r) => r.id !== id))}
          onToggleBookmark={(id) =>
            setResources((prev) =>
              prev.map((r) => (r.id === id ? { ...r, bookmarked: !r.bookmarked } : r)),
            )
          }
          onToggleComplete={(id) =>
            setResources((prev) =>
              prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)),
            )
          }
        />
      )}

      {activeTab === 'challenges' && (
        <PracticeChallengesView
          challenges={filteredChallenges}
          completedChallengeIds={completedChallengeIds}
          onOpenChallenge={(c) => setActiveChallenge(c)}
        />
      )}

      {activeTab === 'my_learning' && (
        <MyLearningView
          paths={LEARNING_PATHS}
          completedLessonIds={completedLessonIds}
          recordedStudyMinutes={recordedStudyMinutes}
          onAddStudyMinutes={(m) => setRecordedStudyMinutes((prev) => prev + m)}
          notes={notes}
          onAddNote={(n) => setNotes((prev) => [n, ...prev])}
          onDeleteNote={(id) => setNotes((prev) => prev.filter((n) => n.id !== id))}
          goals={goals}
          onAddGoal={(g) => setGoals((prev) => [g, ...prev])}
          onToggleGoal={(id) =>
            setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, completed: !g.completed } : g)))
          }
          onDeleteGoal={(id) => setGoals((prev) => prev.filter((g) => g.id !== id))}
          studyPlan={studyPlan}
          onGenerateStudyPlan={(tasks) => setStudyPlan(tasks)}
          onTogglePlanTask={(id) =>
            setStudyPlan((prev) =>
              prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
            )
          }
        />
      )}

      {activeTab === 'help' && <HelpCenterView />}

      {/* Modals & Drawers */}
      <LearningPathDrawer
        path={activePath}
        completedLessonIds={completedLessonIds}
        isSaved={activePath ? savedPathIds.includes(activePath.id) : false}
        isStarted={activePath ? startedPathIds.includes(activePath.id) : false}
        noteValue={activePath ? pathNotes[activePath.id] || '' : ''}
        onClose={() => setActivePath(null)}
        onStartPath={(id) => setStartedPathIds((prev) => (prev.includes(id) ? prev : [...prev, id]))}
        onToggleSavePath={(id) => setSavedPathIds((prev) => toggleUnique(prev, id))}
        onToggleLesson={(lid) => setCompletedLessonIds((prev) => toggleUnique(prev, lid))}
        onResetPathProgress={(lids) =>
          setCompletedLessonIds((prev) => prev.filter((id) => !lids.includes(id)))
        }
        onSaveNote={(pid, val) => setPathNotes((prev) => ({ ...prev, [pid]: val }))}
      />

      <ResourceModal
        key={editingResource ? editingResource.id : resourceModalOpen ? 'new-res' : 'closed-res'}
        open={resourceModalOpen}
        existingResources={resources}
        editingResource={editingResource}
        onClose={() => {
          setResourceModalOpen(false);
          setEditingResource(null);
        }}
        onSave={(res) =>
          setResources((prev) => {
            const idx = prev.findIndex((x) => x.id === res.id);
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = res;
              return next;
            }
            return [res, ...prev];
          })
        }
      />

      <ToolComparisonDrawer
        open={compareOpen}
        tools={AI_TOOLS_DIRECTORY.filter((t) => compareToolIds.includes(t.id))}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => setCompareToolIds((prev) => prev.filter((x) => x !== id))}
      />

      <ChallengeModal
        challenge={activeChallenge}
        isCompleted={activeChallenge ? completedChallengeIds.includes(activeChallenge.id) : false}
        noteValue={activeChallenge ? challengeNotes[activeChallenge.id] || '' : ''}
        onClose={() => setActiveChallenge(null)}
        onToggleComplete={(id) => setCompletedChallengeIds((prev) => toggleUnique(prev, id))}
        onSaveNote={(cid, val) => setChallengeNotes((prev) => ({ ...prev, [cid]: val }))}
      />

      <LearningImportModal
        open={importOpen}
        existingNormalizedUrls={existingNormalizedUrls}
        onClose={() => setImportOpen(false)}
        onRestoreBackup={handleRestoreBackup}
        onImportResources={(rows) => setResources((prev) => [...rows, ...prev])}
      />
    </div>
  );
}
