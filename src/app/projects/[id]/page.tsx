'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Save,
  Plus,
  Copy,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowUpRight,
  Scissors,
  Sparkles,
  Wand2,
  Film,
  Calendar,
  Share2,
  DollarSign,
  TrendingUp,
  Bookmark,
  Upload,
  CheckSquare,
  Cpu,
  Send,
  Wrench,
  Edit3,
  Trash2,
} from 'lucide-react';

interface ProjectOutput {
  id: string;
  title: string;
  timestamps?: string;
  duration?: string;
  aspectRatio: string;
  hook?: string;
  script?: string;
  subtitles?: string;
  thumbnailUrl?: string;
  caption?: string;
  hashtags?: string;
  editingStatus: 'pending' | 'editing' | 'ready';
  reviewStatus: 'pending' | 'approved' | 'changes_requested';
  exportStatus: 'not_exported' | 'exported';
  publishingStatus: 'unpublished' | 'scheduled' | 'published';
  estEarnings?: string;
  createdAt: string;
}

interface ProjectTask {
  id: string;
  label: string;
  category: string;
  completed: boolean;
}

interface ProjectDraft {
  id: string;
  version: string;
  filename: string;
  videoUrl: string;
  notes?: string;
  status: 'Ready' | 'In Review' | 'Approved';
  createdAt: string;
}

interface ProjectDetail {
  _id: string;
  title: string;
  projectType?: string;
  kind?: string;
  status: string;
  workspaceId?: string | null;
  campaignId?: string;
  campaignTitle?: string;
  description?: string;
  brief?: string;
  sourceType?: string;
  sourceUrl?: string;
  targetPlatform: string;
  targetAudience?: string;
  contentLanguage?: string;
  aspectRatio: string;
  targetDuration?: string;
  expectedOutputsCount?: number;
  conceptHook?: string;
  scriptNotes?: string;
  researchNotes?: string;
  additionalInstructions?: string;
  linkedAssetIds?: string[];
  tasks?: ProjectTask[];
  drafts?: ProjectDraft[];
  outputs?: ProjectOutput[];
  estPayout?: string;
  deadlineDays?: number;
  deadlineDate?: string;
  lastSavedAt?: string;
}

interface RelatedData {
  jobs: { _id: string; type: string; status: string; error?: string; createdAt?: string }[];
  assets: { _id: string; name: string; category: string; kind: string }[];
  channels: { _id: string; platform: string; accountName: string; status: string }[];
  submissions: {
    _id: string;
    cutVersion: string;
    status: string;
    payoutAmount: string;
    createdAt: string;
  }[];
}

const STAGES = [
  { key: 'overview', label: '1. Overview & Brief' },
  { key: 'research', label: '2. Research & Refs' },
  { key: 'script', label: '3. Script & Plan' },
  { key: 'assets', label: '4. Assets' },
  { key: 'production', label: '5. Production' },
  { key: 'review', label: '6. Review & QC' },
  { key: 'export', label: '7. Export' },
  { key: 'publish', label: '8. Publish & Submit' },
  { key: 'performance', label: '9. Performance' },
] as const;

type StageKey = (typeof STAGES)[number]['key'];

const STATUS_OPTIONS = [
  'draft',
  'researching',
  'planning',
  'in_production',
  'editing',
  'in_review',
  'ready_to_export',
  'ready_to_publish',
  'scheduled',
  'published',
  'completed',
  'archived',
];

const QC_ITEMS = [
  'Video duration matches target spec',
  'Resolution & aspect ratio verified',
  'Audio levels & voiceover clarity checked',
  'Subtitle timing & spelling accurate',
  'Visual quality & pacing verified',
  'Branding / watermark compliance checked',
  'Campaign brief compliance verified',
  'Copyright & source usage permissions verified',
];

export default function ProjectDetailsPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const projectId = params?.id;

  const initialTab = (searchParams?.get('tab') as StageKey) || 'overview';

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [related, setRelated] = useState<RelatedData>({
    jobs: [],
    assets: [],
    channels: [],
    submissions: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState<StageKey>(
    STAGES.some((s) => s.key === initialTab) ? initialTab : 'overview'
  );

  // Editable project state
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [selectedOutputId, setSelectedOutputId] = useState<string | null>(null);
  const [selectedChannelId, setSelectedChannelId] = useState<string>('');
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [qcChecked, setQcChecked] = useState<Record<string, boolean>>({});

  const fetchProject = useCallback(async () => {
    if (!projectId) return { data: null, related: null, error: 'Missing project ID' };
    try {
      const res = await fetch(`/api/projects/${projectId}`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { data: null, related: null, error: json.error || 'Project not found' };
      }
      return {
        data: json.data as ProjectDetail,
        related: (json.related || {
          jobs: [],
          assets: [],
          channels: [],
          submissions: [],
        }) as RelatedData,
        error: null,
      };
    } catch {
      return { data: null, related: null, error: 'Unable to reach Projects API' };
    }
  }, [projectId]);

  useEffect(() => {
    let active = true;
    fetchProject().then((res) => {
      if (!active) return;
      setProject(res.data);
      if (res.related) setRelated(res.related);
      setError(res.error);
      if (res.data?.outputs?.length) {
        setSelectedOutputId(res.data.outputs[0].id);
      }
      if (res.related?.channels?.length) {
        setSelectedChannelId(res.related.channels[0]._id);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchProject]);

  const patchProject = async (patch: Record<string, unknown>, label = 'Saved') => {
    if (!project) return;
    setSaving(true);
    setSaveFeedback(null);
    try {
      const res = await fetch(`/api/projects/${project._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Save failed');
      setProject(json.data);
      setSaveFeedback(label);
    } catch (err: unknown) {
      setSaveFeedback(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const outputs = useMemo(() => project?.outputs || [], [project?.outputs]);
  const selectedOutput = useMemo(
    () => outputs.find((o) => o.id === selectedOutputId) || outputs[0] || null,
    [outputs, selectedOutputId]
  );

  const overallProgress = useMemo(() => {
    if (!project) return 0;
    if (outputs.length > 0) {
      const total = outputs.length * 3;
      const done = outputs.reduce((sum, o) => {
        let s = 0;
        if (o.editingStatus === 'ready') s += 1;
        if (o.reviewStatus === 'approved') s += 1;
        if (o.exportStatus === 'exported' || o.publishingStatus === 'published') s += 1;
        return sum + s;
      }, 0);
      return Math.round((done / total) * 100);
    }
    const tasks = project.tasks || [];
    if (tasks.length > 0) {
      return Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100);
    }
    return 10;
  }, [project, outputs]);

  const handleAddOutput = async () => {
    if (!project) return;
    const nextIdx = outputs.length + 1;
    const newOut: ProjectOutput = {
      id: `out_${Date.now()}_${nextIdx}`,
      title:
        project.projectType === 'clipping'
          ? `Clip ${String(nextIdx).padStart(2, '0')}`
          : `${project.title} — Part ${String(nextIdx).padStart(2, '0')}`,
      timestamps: '',
      duration: project.targetDuration || '30s',
      aspectRatio: project.aspectRatio || '9:16',
      hook: '',
      script: '',
      subtitles: '',
      thumbnailUrl: '',
      caption: '',
      hashtags: '',
      editingStatus: 'pending',
      reviewStatus: 'pending',
      exportStatus: 'not_exported',
      publishingStatus: 'unpublished',
      estEarnings: project.estPayout || '$0.00',
      createdAt: new Date().toISOString(),
    };
    const nextOutputs = [...outputs, newOut];
    setSelectedOutputId(newOut.id);
    await patchProject({ outputs: nextOutputs }, 'Output added');
  };

  const handleDuplicateOutput = async (out: ProjectOutput) => {
    const copy: ProjectOutput = {
      ...out,
      id: `out_${Date.now()}`,
      title: `${out.title} (Copy)`,
      createdAt: new Date().toISOString(),
    };
    setSelectedOutputId(copy.id);
    await patchProject({ outputs: [...outputs, copy] }, 'Output duplicated');
  };

  const handleDeleteOutput = async (outId: string) => {
    const next = outputs.filter((o) => o.id !== outId);
    if (selectedOutputId === outId) {
      setSelectedOutputId(next[0]?.id || null);
    }
    await patchProject({ outputs: next }, 'Output removed');
  };

  const updateSelectedOutput = (fields: Partial<ProjectOutput>) => {
    if (!project || !selectedOutput) return;
    const next = outputs.map((o) => (o.id === selectedOutput.id ? { ...o, ...fields } : o));
    setProject({ ...project, outputs: next });
  };

  const toggleLinkedAsset = async (assetId: string) => {
    if (!project) return;
    const current = project.linkedAssetIds || [];
    const next = current.includes(assetId)
      ? current.filter((id) => id !== assetId)
      : [...current, assetId];
    await patchProject({ linkedAssetIds: next }, 'Assets updated');
  };

  if (loading) {
    return (
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-4">
        <div className="h-24 rounded-xl bg-surface-container-low animate-pulse" />
        <div className="h-12 rounded-xl bg-surface-container-low animate-pulse" />
        <div className="h-72 rounded-xl bg-surface-container-low animate-pulse" />
      </main>
    );
  }

  if (error || !project) {
    return (
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-12">
        <div className="max-w-md mx-auto rounded-xl bg-error-container/25 border border-error/30 p-6 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-error mx-auto" />
          <div className="text-sm font-semibold text-on-surface">{error || 'Project not found'}</div>
          <div className="flex items-center justify-center gap-2">
            <Link
              href="/projects"
              className="h-9 px-4 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface border border-outline-variant/40 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Projects</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                fetchProject().then((res) => {
                  setProject(res.data);
                  setError(res.error);
                  setLoading(false);
                });
              }}
              className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  const wsQuery = project.workspaceId
    ? `workspaceId=${encodeURIComponent(project.workspaceId)}&projectId=${project._id}`
    : `projectId=${project._id}`;

  return (
    <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Project Header */}
      <section className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/projects"
              className="text-outline hover:text-on-surface flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Projects</span>
            </Link>
            <span className="text-outline">/</span>
            <span className="px-2 py-0.5 rounded bg-primary-container/20 text-primary text-[11px] font-semibold uppercase">
              {(project.projectType || 'manual').replace(/_/g, ' ')}
            </span>
            {project.campaignTitle && (
              <Link
                href={project.campaignId ? `/campaigns/${project.campaignId}` : '/campaigns'}
                className="px-2 py-0.5 rounded bg-secondary-container/40 text-secondary text-[11px] hover:underline"
              >
                {project.campaignTitle}
              </Link>
            )}
            <span className="text-[11px] text-outline code-timecode">
              {project.deadlineDate || `${project.deadlineDays ?? 7}d deadline`}
            </span>
          </div>

          <h1 className="text-xl font-semibold text-on-surface font-headline truncate">
            {project.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-outline">
            <span>{project.targetPlatform}</span>
            <span className="code-timecode">{project.aspectRatio}</span>
            <span className="code-timecode">{outputs.length} outputs</span>
            {saveFeedback && <span className="text-tertiary font-medium">{saveFeedback}</span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Progress */}
          <div className="w-36 space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-outline">Progress</span>
              <span className="code-timecode font-semibold text-on-surface">{overallProgress}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
              <div
                className="h-full bg-tertiary rounded-full transition-all"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
          </div>

          {/* Status Selector */}
          <select
            aria-label="Project status"
            value={project.status}
            onChange={(e) => patchProject({ status: e.target.value }, 'Status updated')}
            className="h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface font-medium capitalize"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              patchProject(
                {
                  description: project.description,
                  brief: project.brief,
                  researchNotes: project.researchNotes,
                  conceptHook: project.conceptHook,
                  scriptNotes: project.scriptNotes,
                  outputs: project.outputs,
                },
                'Project saved'
              )
            }
            className="h-9 px-4 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save'}</span>
          </button>
        </div>
      </section>

      {/* 9-Stage Project Navigation */}
      <nav
        aria-label="Project Workflow Stages"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-outline-variant/30"
      >
        {STAGES.map((st) => (
          <button
            key={st.key}
            type="button"
            onClick={() => setActiveStage(st.key)}
            className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              activeStage === st.key
                ? 'bg-primary-container text-on-primary-container font-semibold'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            {st.label}
          </button>
        ))}
      </nav>

      {/* STAGE 1: OVERVIEW & BRIEF */}
      {activeStage === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-on-surface font-headline">
              Project Objectives &amp; Brief
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-on-surface-variant mb-1">Description</label>
                <textarea
                  rows={2}
                  value={project.description || ''}
                  onChange={(e) => setProject({ ...project, description: e.target.value })}
                  className="w-full p-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                />
              </div>
              <div>
                <label className="block text-xs text-on-surface-variant mb-1">
                  Content &amp; Campaign Requirements
                </label>
                <textarea
                  rows={4}
                  value={project.brief || ''}
                  onChange={(e) => setProject({ ...project, brief: e.target.value })}
                  placeholder="Key talking points, brand rules, prohibited claims, deliverables..."
                  className="w-full p-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <Link
                href={`/projects/${project._id}/tasks`}
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Open Production Checklist ({project.tasks?.length || 0} tasks)</span>
              </Link>
              <button
                type="button"
                onClick={() =>
                  patchProject(
                    { description: project.description, brief: project.brief },
                    'Brief saved'
                  )
                }
                className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold"
              >
                Save Brief
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-on-surface font-headline">Specs &amp; Reward</h2>
            <div className="space-y-2 divide-y divide-outline-variant/30">
              <div className="flex justify-between pt-1">
                <span className="text-outline">Target Platform</span>
                <span className="text-on-surface font-medium">{project.targetPlatform}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span className="text-outline">Aspect Ratio</span>
                <span className="text-on-surface code-timecode">{project.aspectRatio}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span className="text-outline">Audience</span>
                <span className="text-on-surface">{project.targetAudience || 'General'}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span className="text-outline">Language</span>
                <span className="text-on-surface">{project.contentLanguage || 'English'}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span className="text-outline">Expected Reward</span>
                <span className="text-tertiary font-bold code-timecode">
                  {project.estPayout || '$0.00'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: RESEARCH & REFERENCES */}
      {activeStage === 'research' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-on-surface font-headline">
              Research Notes, Hooks &amp; Content Patterns
            </h2>
            <textarea
              rows={7}
              value={project.researchNotes || ''}
              onChange={(e) => setProject({ ...project, researchNotes: e.target.value })}
              placeholder="Document competitor hooks, retention spikes, visual pacing patterns, and trend angles..."
              className="w-full p-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  patchProject({ researchNotes: project.researchNotes }, 'Research notes saved')
                }
                className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold"
              >
                Save Research
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-on-surface font-headline">
              Connected Research Modules
            </h2>
            <div className="space-y-2">
              <Link
                href={`/trends?${wsQuery}`}
                className="p-3 rounded-lg bg-surface-container border border-outline-variant/30 hover:border-primary flex items-center justify-between text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-on-surface">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <span>Discover Trending Ideas</span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-outline" />
              </Link>
              <Link
                href={`/references?${wsQuery}`}
                className="p-3 rounded-lg bg-surface-container border border-outline-variant/30 hover:border-primary flex items-center justify-between text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-on-surface">
                  <Bookmark className="w-4 h-4 text-primary" />
                  <span>Open Reference Library</span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-outline" />
              </Link>
              <Link
                href={`/ai-assistant?${wsQuery}`}
                className="p-3 rounded-lg bg-surface-container border border-outline-variant/30 hover:border-primary flex items-center justify-between text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-on-surface">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span>Generate Ideas in AI Assistant</span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-outline" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 3: SCRIPT & PLANNING */}
      {activeStage === 'script' && (
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-on-surface font-headline">
              Hook, Script &amp; Shot Planning
            </h2>
            <div className="flex items-center gap-2">
              <Link
                href={`/ai-assistant?${wsQuery}`}
                className="h-9 px-3 rounded-lg bg-surface-container-high border border-outline-variant/40 text-xs font-medium text-primary flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Assistant</span>
              </Link>
              <Link
                href={`/projects/${project._id}/plan`}
                className="h-9 px-3 rounded-lg bg-surface-container-high border border-outline-variant/40 text-xs font-medium text-on-surface flex items-center gap-1.5"
              >
                <span>Full Script Editor</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-on-surface-variant mb-1">Primary Hook</label>
              <input
                type="text"
                value={project.conceptHook || ''}
                onChange={(e) => setProject({ ...project, conceptHook: e.target.value })}
                placeholder="0–3s visual & verbal hook..."
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              />
            </div>
            <div>
              <label className="block text-xs text-on-surface-variant mb-1">
                Script, Storyboard &amp; Voiceover Notes
              </label>
              <textarea
                rows={8}
                value={project.scriptNotes || ''}
                onChange={(e) => setProject({ ...project, scriptNotes: e.target.value })}
                placeholder="Scene-by-scene script, voiceover lines, captions, and CTA..."
                className="w-full p-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                patchProject(
                  { conceptHook: project.conceptHook, scriptNotes: project.scriptNotes },
                  'Script & plan saved'
                )
              }
              className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold"
            >
              Save Script &amp; Plan
            </button>
          </div>
        </div>
      )}

      {/* STAGE 4: ASSETS */}
      {activeStage === 'assets' && (
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-on-surface font-headline">
                Project Assets
              </h2>
              <p className="text-xs text-outline">
                Associate media from your Asset Library or upload new files.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/assets?${wsQuery}`}
                className="h-9 px-3 rounded-lg bg-surface-container-high border border-outline-variant/40 text-xs font-medium text-on-surface flex items-center gap-1.5"
              >
                <span>Asset Library</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href={`/assets/upload?${wsQuery}`}
                className="h-9 px-3 rounded-lg bg-primary text-on-primary text-xs font-semibold flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Asset</span>
              </Link>
            </div>
          </div>

          {related.assets.length === 0 ? (
            <div className="p-8 rounded-lg bg-surface-container/60 border border-outline-variant/30 text-center text-xs text-outline">
              No assets in Asset Library yet. Upload source videos, product photos, or audio files first.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {related.assets.map((asset) => {
                const linked = (project.linkedAssetIds || []).includes(asset._id);
                return (
                  <div
                    key={asset._id}
                    className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${
                      linked
                        ? 'bg-primary-container/15 border-primary/50'
                        : 'bg-surface-container border-outline-variant/30'
                    }`}
                  >
                    <Link
                      href={`/assets/${asset._id}`}
                      className="min-w-0 flex-1 hover:text-primary"
                    >
                      <div className="text-xs font-medium text-on-surface truncate">
                        {asset.name}
                      </div>
                      <div className="text-[11px] text-outline uppercase">
                        {asset.category} • {asset.kind}
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleLinkedAsset(asset._id)}
                      className={`h-7 px-2.5 rounded text-[11px] font-semibold ${
                        linked
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-high text-on-surface-variant'
                      }`}
                    >
                      {linked ? 'Linked' : 'Attach'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* STAGE 5: PRODUCTION & EDITING (WITH MULTI-OUTPUT MANAGER) */}
      {activeStage === 'production' && (
        <div className="space-y-4">
          {/* Studio Handoff Bar tailored by projectType */}
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <span className="font-semibold text-on-surface">Studio Workflow: </span>
              <span className="text-on-surface-variant">
                {project.projectType === 'clipping'
                  ? 'Import source video, detect moments, trim clips & generate captions.'
                  : project.projectType === 'ugc' || project.projectType === 'affiliate'
                  ? 'Build product scenes, scripts, voiceover & assemble promotional reel.'
                  : project.projectType === 'ai_video'
                  ? 'Generate AI storyboard scenes & assemble final cut.'
                  : 'Edit individual outputs or open dedicated studio tools.'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/clipping?${wsQuery}`}
                className="h-9 px-3 rounded-lg bg-surface-container-high border border-outline-variant/40 text-xs font-medium text-on-surface flex items-center gap-1.5"
              >
                <Scissors className="w-3.5 h-3.5 text-primary" />
                <span>Clipping Studio</span>
              </Link>
              <Link
                href={`/ugc?${wsQuery}`}
                className="h-9 px-3 rounded-lg bg-surface-container-high border border-outline-variant/40 text-xs font-medium text-on-surface flex items-center gap-1.5"
              >
                <Wand2 className="w-3.5 h-3.5 text-primary" />
                <span>UGC Studio</span>
              </Link>
              <Link
                href={`/storyboards?${wsQuery}`}
                className="h-9 px-3 rounded-lg bg-surface-container-high border border-outline-variant/40 text-xs font-medium text-on-surface flex items-center gap-1.5"
              >
                <Film className="w-3.5 h-3.5 text-primary" />
                <span>Storyboards</span>
              </Link>
              <Link
                href={`/toolkit?${wsQuery}`}
                className="h-9 px-3 rounded-lg bg-surface-container-high border border-outline-variant/40 text-xs font-medium text-on-surface flex items-center gap-1.5"
              >
                <Wrench className="w-3.5 h-3.5 text-primary" />
                <span>Toolkit</span>
              </Link>
            </div>
          </div>

          {/* Multi-Output Manager (Section 7) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Outputs List (4-col) */}
            <div className="lg:col-span-4 rounded-xl bg-surface-container-low border border-outline-variant/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-on-surface font-headline">
                  Project Outputs ({outputs.length})
                </h2>
                <button
                  type="button"
                  onClick={handleAddOutput}
                  className="h-8 px-2.5 rounded-lg bg-primary text-on-primary text-xs font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Output</span>
                </button>
              </div>

              {outputs.length === 0 ? (
                <div className="p-4 rounded-lg bg-surface-container text-xs text-outline text-center">
                  No outputs yet. Click Add Output to create Clip 01.
                </div>
              ) : (
                <div className="space-y-2">
                  {outputs.map((out) => (
                    <div
                      key={out.id}
                      onClick={() => setSelectedOutputId(out.id)}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedOutput?.id === out.id
                          ? 'bg-primary-container/20 border-primary'
                          : 'bg-surface-container border-outline-variant/30 hover:border-outline-variant'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-on-surface truncate">
                          {out.title}
                        </span>
                        <span className="text-[10px] uppercase text-primary font-medium">
                          {out.editingStatus}
                        </span>
                      </div>
                      <div className="text-[11px] text-outline mt-1 flex items-center justify-between">
                        <span className="code-timecode">
                          {out.aspectRatio} • {out.duration || '30s'}
                        </span>
                        <span>{out.reviewStatus.replace(/_/g, ' ')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Background Jobs for this project */}
              <div className="pt-3 border-t border-outline-variant/30 space-y-2">
                <div className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-primary" />
                  <span>Background Jobs ({related.jobs.length})</span>
                </div>
                {related.jobs.length === 0 ? (
                  <div className="text-[11px] text-outline">No jobs queued for this project.</div>
                ) : (
                  <div className="space-y-1.5">
                    {related.jobs.slice(0, 4).map((j) => (
                      <div
                        key={j._id}
                        className="p-2 rounded bg-surface-container text-[11px] flex items-center justify-between"
                      >
                        <span className="text-on-surface truncate">{j.type}</span>
                        <span
                          className={`uppercase font-semibold ${
                            j.status === 'failed'
                              ? 'text-error'
                              : j.status === 'completed'
                              ? 'text-tertiary'
                              : 'text-primary'
                          }`}
                        >
                          {j.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Selected Output Editor (8-col) */}
            <div className="lg:col-span-8 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
              {!selectedOutput ? (
                <div className="py-12 text-center text-xs text-outline">
                  Select or add an output to edit its timestamps, hook, script, captions, and status.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Edit3 className="w-4 h-4 text-primary" />
                      <h3 className="text-sm font-semibold text-on-surface font-headline">
                        Editing Output: {selectedOutput.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDuplicateOutput(selectedOutput)}
                        className="h-8 px-2.5 rounded-lg bg-surface-container-high border border-outline-variant/40 text-xs text-on-surface flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Duplicate</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOutput(selectedOutput.id)}
                        className="h-8 px-2.5 rounded-lg bg-error-container/30 border border-error/30 text-xs text-error flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-outline mb-1">Output Title</label>
                      <input
                        type="text"
                        value={selectedOutput.title}
                        onChange={(e) => updateSelectedOutput({ title: e.target.value })}
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-outline mb-1">
                        Source Timestamps (e.g. 02:14 - 02:58)
                      </label>
                      <input
                        type="text"
                        value={selectedOutput.timestamps || ''}
                        onChange={(e) => updateSelectedOutput({ timestamps: e.target.value })}
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface code-timecode"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-outline mb-1">Duration</label>
                      <input
                        type="text"
                        value={selectedOutput.duration || ''}
                        onChange={(e) => updateSelectedOutput({ duration: e.target.value })}
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface code-timecode"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-outline mb-1">Editing Status</label>
                      <select
                        value={selectedOutput.editingStatus}
                        onChange={(e) =>
                          updateSelectedOutput({
                            editingStatus: e.target.value as ProjectOutput['editingStatus'],
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                      >
                        <option value="pending">Pending</option>
                        <option value="editing">Editing</option>
                        <option value="ready">Ready</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-outline mb-1">Hook</label>
                      <input
                        type="text"
                        value={selectedOutput.hook || ''}
                        onChange={(e) => updateSelectedOutput({ hook: e.target.value })}
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-outline mb-1">Script / Subtitles</label>
                      <textarea
                        rows={3}
                        value={selectedOutput.script || ''}
                        onChange={(e) => updateSelectedOutput({ script: e.target.value })}
                        className="w-full p-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-outline mb-1">Caption</label>
                      <input
                        type="text"
                        value={selectedOutput.caption || ''}
                        onChange={(e) => updateSelectedOutput({ caption: e.target.value })}
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-outline mb-1">Hashtags</label>
                      <input
                        type="text"
                        value={selectedOutput.hashtags || ''}
                        onChange={(e) => updateSelectedOutput({ hashtags: e.target.value })}
                        className="w-full h-9 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => patchProject({ outputs }, 'Output saved')}
                      className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                    >
                      Save Output Changes
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STAGE 6: REVIEW & QUALITY CHECK */}
      {activeStage === 'review' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-on-surface font-headline">
              Quality Control Checklist
            </h2>
            <div className="space-y-2">
              {QC_ITEMS.map((item) => (
                <label
                  key={item}
                  className="flex items-center gap-2.5 p-2.5 rounded-lg bg-surface-container border border-outline-variant/30 text-xs text-on-surface cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(qcChecked[item])}
                    onChange={(e) => setQcChecked({ ...qcChecked, [item]: e.target.checked })}
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-on-surface font-headline">
              Per-Output Approval
            </h2>
            {outputs.length === 0 ? (
              <div className="text-xs text-outline">No outputs to review.</div>
            ) : (
              <div className="space-y-2">
                {outputs.map((out) => (
                  <div
                    key={out.id}
                    className="p-3 rounded-lg bg-surface-container border border-outline-variant/30 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-on-surface">{out.title}</div>
                      <div className="text-[11px] text-outline uppercase">
                        Review: {out.reviewStatus.replace(/_/g, ' ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const next = outputs.map((o) =>
                            o.id === out.id ? { ...o, reviewStatus: 'approved' as const } : o
                          );
                          patchProject({ outputs: next }, 'Output approved');
                        }}
                        className="h-8 px-2.5 rounded bg-tertiary-container/30 text-tertiary text-xs font-semibold"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = outputs.map((o) =>
                            o.id === out.id
                              ? { ...o, reviewStatus: 'changes_requested' as const }
                              : o
                          );
                          patchProject({ outputs: next }, 'Returned for editing');
                        }}
                        className="h-8 px-2.5 rounded bg-surface-container-high text-on-surface-variant text-xs"
                      >
                        Revise
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STAGE 7: EXPORT */}
      {activeStage === 'export' && (
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-on-surface font-headline">
                Exports &amp; Draft Versions
              </h2>
              <p className="text-xs text-outline">
                Only actual generated draft/export files are shown below.
              </p>
            </div>
            <Link
              href={`/projects/${project._id}/drafts`}
              className="h-9 px-3 rounded-lg bg-primary text-on-primary text-xs font-semibold flex items-center gap-1.5"
            >
              <span>Manage Drafts &amp; Exports</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {(project.drafts || []).length === 0 ? (
            <div className="p-8 rounded-lg bg-surface-container/60 border border-outline-variant/30 text-center text-xs text-outline">
              No exported files have been generated for this project yet.
            </div>
          ) : (
            <div className="divide-y divide-outline-variant/30">
              {(project.drafts || []).map((d) => (
                <div key={d.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-semibold text-on-surface">
                      {d.version} — {d.filename}
                    </div>
                    <div className="text-[11px] text-outline">{d.notes || d.status}</div>
                  </div>
                  {d.videoUrl ? (
                    <a
                      href={d.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="h-8 px-3 rounded-lg bg-surface-container-high text-primary font-semibold flex items-center gap-1"
                    >
                      <span>Open File</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-outline">No file URL</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STAGE 8: PUBLISH & SUBMIT */}
      {activeStage === 'publish' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-on-surface font-headline">
              Publishing &amp; Campaign Submission
            </h2>
            <div>
              <label className="block text-xs text-on-surface-variant mb-1">
                Connected Social Account
              </label>
              {related.channels.length === 0 ? (
                <div className="p-3 rounded-lg bg-surface-container text-xs text-outline flex items-center justify-between">
                  <span>No connected social accounts found.</span>
                  <Link href="/channels" className="text-primary hover:underline">
                    Connect Account
                  </Link>
                </div>
              ) : (
                <select
                  value={selectedChannelId}
                  onChange={(e) => setSelectedChannelId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                >
                  {related.channels.map((ch) => (
                    <option key={ch._id} value={ch._id}>
                      {ch.platform.toUpperCase()} — {ch.accountName} ({ch.status})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                disabled={related.channels.length === 0}
                onClick={() => setPublishConfirmOpen(true)}
                className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold disabled:opacity-50"
              >
                Mark Ready / Schedule
              </button>
              <Link
                href={`/calendar?${wsQuery}`}
                className="h-9 px-3 rounded-lg bg-surface-container-high border border-outline-variant/40 text-xs text-on-surface flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-primary" />
                <span>Calendar &amp; Schedule</span>
              </Link>
              <Link
                href={`/submissions?${wsQuery}`}
                className="h-9 px-3 rounded-lg bg-surface-container-high border border-outline-variant/40 text-xs text-on-surface flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5 text-primary" />
                <span>Submissions Tracker</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-on-surface font-headline">
              Submission History ({related.submissions.length})
            </h2>
            {related.submissions.length === 0 ? (
              <div className="text-xs text-outline">No campaign submissions yet.</div>
            ) : (
              <div className="divide-y divide-outline-variant/30 text-xs">
                {related.submissions.map((s) => (
                  <Link
                    key={s._id}
                    href={`/submissions/${s._id}`}
                    className="py-2.5 flex items-center justify-between hover:text-primary"
                  >
                    <span>
                      {s.cutVersion} • {s.status}
                    </span>
                    <span className="text-tertiary code-timecode font-semibold">
                      {s.payoutAmount}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STAGE 9: PERFORMANCE & EARNINGS */}
      {activeStage === 'performance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-on-surface font-headline">
              Earnings Breakdown
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-outline">Estimated Project Yield</span>
                <span className="code-timecode text-on-surface font-semibold">
                  {project.estPayout || '$0.00'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-outline">Pending Submissions</span>
                <span className="code-timecode text-amber-400">
                  {related.submissions.filter((s) => s.status === 'pending_review').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-outline">Approved Submissions</span>
                <span className="code-timecode text-tertiary">
                  {related.submissions.filter((s) => s.status === 'approved').length}
                </span>
              </div>
            </div>
            <Link
              href={`/earnings?${wsQuery}`}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline pt-2"
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Open Finance &amp; Earnings</span>
            </Link>
          </div>

          <div className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-2">
            <h2 className="text-sm font-semibold text-on-surface font-headline">
              Content Performance Telemetry
            </h2>
            <p className="text-xs text-outline">
              Per-video views, watch time, and engagement sync require the Analytics module (`/analytics`), which is not connected yet.
            </p>
            <Link
              href="/channels"
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline pt-1"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Manage Connected Channels</span>
            </Link>
          </div>
        </div>
      )}

      {/* Explicit Publish Confirmation Dialog */}
      {publishConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-lowest/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl bg-surface-container-low border border-outline-variant/40 p-6 space-y-4">
            <h3 className="text-sm font-semibold text-on-surface font-headline">
              Confirm Publishing Status Update
            </h3>
            <p className="text-xs text-on-surface-variant">
              Mark this project as <strong>Ready to Publish</strong>? External social posting requires connected OAuth credentials in Social Accounts.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPublishConfirmOpen(false)}
                className="h-9 px-4 rounded-lg bg-surface-container-high text-xs text-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setPublishConfirmOpen(false);
                  await patchProject({ status: 'ready_to_publish' }, 'Marked Ready to Publish');
                }}
                className="h-9 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Confirm</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
