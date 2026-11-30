'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Clapperboard,
  Plus,
  Sparkles,
  Loader2,
  Trash2,
  ArrowUpRight,
  AlertCircle,
  CheckCircle2,
  Clock,
  Layers,
} from 'lucide-react';

interface StoryboardSummary {
  _id: string;
  title: string;
  projectId: string;
  totalDuration: number;
  version: number;
  approvalStatus: 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'ARCHIVED';
  sourceMode: string;
  sceneCount?: number;
  approvedSceneCount?: number;
  updatedAt: string;
}

interface ProjectOption {
  _id: string;
  title: string;
}

const DURATION_PRESETS = [10, 15, 30, 60];

export default function StoryboardsHubPage() {
  const router = useRouter();
  const [storyboards, setStoryboards] = useState<StoryboardSummary[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [concept, setConcept] = useState('');
  const [projectId, setProjectId] = useState('');
  const [durationPreset, setDurationPreset] = useState<number>(30);
  const [customDuration, setCustomDuration] = useState<number>(45);
  const [useCustomDuration, setUseCustomDuration] = useState(false);
  const [characterName, setCharacterName] = useState('');
  const [productName, setProductName] = useState('');
  const [executionMode, setExecutionMode] = useState<'local_free' | 'manual_assisted'>('local_free');
  const [manualPromptPack, setManualPromptPack] = useState<string | null>(null);
  const [manualJsonText, setManualJsonText] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      const sp = new URLSearchParams(window.location.search);
      const pid = sp.get('projectId');
      if (pid) setProjectId(pid);

      async function load() {
        setLoading(true);
        try {
          const [sbRes, projRes] = await Promise.all([
            fetch('/api/storyboards', { cache: 'no-store' }),
            fetch('/api/projects', { cache: 'no-store' }),
          ]);
          if (sbRes.ok) {
            const sj = await sbRes.json();
            setStoryboards(sj.data || []);
          }
          if (projRes.ok) {
            const pj = await projRes.json();
            setProjects(pj.data || []);
          }
        } catch (err) {
          console.error('Failed to load storyboards:', err);
        } finally {
          setLoading(false);
        }
      }
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const totalDuration = useCustomDuration ? customDuration : durationPreset;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Please enter a storyboard title.');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/ai/storyboards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          projectId: projectId || undefined,
          concept: concept.trim(),
          totalDuration,
          executionMode,
          manualJsonText: manualJsonText.trim() || undefined,
          characterName: characterName.trim(),
          productName: productName.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create storyboard');

      if (json.data?.promptPack && !json.data?._id) {
        setManualPromptPack(json.data.promptPack);
        setCreating(false);
        return;
      }

      router.push(`/storyboards/${json.data._id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create storyboard');
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setDeletingId(id);
    try {
      const res = await fetch(`/api/storyboards/${id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to delete storyboard');
      setStoryboards((prev) => prev.filter((s) => s._id !== id));
    } catch (err: any) {
      setError(err.message || 'Failed to delete storyboard');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8 space-y-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#818cf8] uppercase tracking-wider mb-1">
            <Clapperboard className="w-3.5 h-3.5" />
            <span>Phase 08 • Scene-Based Production</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-headline">
            Storyboard Studio
          </h1>
          <p className="text-xs text-[#a1a1aa] mt-1">
            Plan scenes, timing, camera directions, character &amp; product profiles, and assemble rendered videos.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleCreate}
            className="lg:col-span-5 p-6 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-4 h-fit"
          >
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#6366f1]" />
              <span>New Storyboard</span>
            </h2>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#a1a1aa]">Storyboard Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Skincare Morning Routine UGC Ad"
                className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3.5 py-2 text-sm text-white placeholder-[#52525b] focus:outline-none focus:border-[#6366f1]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#a1a1aa]">Concept / Brief</label>
              <textarea
                rows={2}
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                placeholder="Describe the hook angle, demo beat, and target audience..."
                className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs text-white placeholder-[#52525b] focus:outline-none focus:border-[#6366f1]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[#a1a1aa] mb-1">Character (Optional)</label>
                <input
                  type="text"
                  value={characterName}
                  onChange={(e) => setCharacterName(e.target.value)}
                  placeholder="e.g. Maya"
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#a1a1aa] mb-1">Product (Optional)</label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. HydraGlow Serum"
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#a1a1aa]">Target Duration</label>
              <div className="flex flex-wrap gap-1.5">
                {DURATION_PRESETS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setUseCustomDuration(false);
                      setDurationPreset(d);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold ${
                      !useCustomDuration && durationPreset === d
                        ? 'bg-[#6366f1] text-white'
                        : 'bg-[#09090b] text-[#a1a1aa] border border-white/[0.08]'
                    }`}
                  >
                    {d}s
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setUseCustomDuration(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    useCustomDuration
                      ? 'bg-[#6366f1] text-white'
                      : 'bg-[#09090b] text-[#a1a1aa] border border-white/[0.08]'
                  }`}
                >
                  Custom
                </button>
              </div>
              {useCustomDuration && (
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={customDuration}
                  onChange={(e) => setCustomDuration(Number(e.target.value))}
                  className="w-full mt-2 bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs text-white font-mono"
                />
              )}
            </div>

            {projects.length > 0 && (
              <div className="space-y-1">
                <label className="block text-[11px] text-[#a1a1aa]">Link to Existing Project (Optional)</label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="">Create New Project Automatically</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-[11px] text-[#a1a1aa]">Generation Mode</label>
              <select
                value={executionMode}
                onChange={(e) => setExecutionMode(e.target.value as 'local_free' | 'manual_assisted')}
                className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="local_free">Local Rule-Based Plan ($0.00)</option>
                <option value="manual_assisted">Manual AI Prompt Pack ($0.00)</option>
              </select>
            </div>

            {manualPromptPack && (
              <div className="p-3 rounded-xl bg-[#09090b] border border-white/[0.1] space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#a5b4fc]">
                  <span>Copy prompt to ChatGPT/Gemini, paste JSON below:</span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(manualPromptPack)}
                    className="underline"
                  >
                    Copy
                  </button>
                </div>
                <pre className="text-[10px] text-[#a1a1aa] max-h-24 overflow-y-auto whitespace-pre-wrap font-mono">
                  {manualPromptPack}
                </pre>
                <textarea
                  rows={3}
                  value={manualJsonText}
                  onChange={(e) => setManualJsonText(e.target.value)}
                  placeholder='{"hook":"...","cta":"...","scenes":[{"purpose":"Hook","duration":5,"script":"...","visualDescription":"...","generationPrompt":"...","cameraMovement":"Slow zoom"}]}'
                  className="w-full bg-[#121215] border border-white/[0.08] rounded-lg p-2 text-xs text-white font-mono"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 px-4 rounded-xl bg-[#6366f1] hover:bg-[#4f46e5] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{creating ? 'Generating Storyboard...' : 'Generate & Open Storyboard'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-sm font-bold text-white">Your Storyboards ({storyboards.length})</h2>
            {loading ? (
              <div className="p-10 rounded-2xl bg-[#121215] border border-white/[0.08] flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-[#6366f1] animate-spin" />
              </div>
            ) : storyboards.length === 0 ? (
              <div className="p-10 rounded-2xl bg-[#121215] border border-white/[0.08] text-center space-y-2">
                <Clapperboard className="w-8 h-8 text-[#52525b] mx-auto" />
                <div className="text-sm font-semibold text-white">No Storyboards Yet</div>
                <p className="text-xs text-[#71717a]">
                  Create your first scene-based storyboard on the left to plan scripts, prompts, and assets.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {storyboards.map((s) => (
                  <div
                    key={s._id}
                    className="p-4 rounded-2xl bg-[#121215] border border-white/[0.08] hover:border-[#6366f1]/50 transition-colors flex items-center justify-between gap-4"
                  >
                    <Link href={`/storyboards/${s._id}`} className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white truncate">{s.title}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-[#a5b4fc]">
                          v{s.version}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                            s.approvalStatus === 'APPROVED'
                              ? 'bg-[#10b981]/15 text-[#10b981]'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {s.approvalStatus}
                        </span>
                      </div>
                      <div className="text-xs text-[#71717a] font-mono mt-1 flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {s.totalDuration}s
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Layers className="w-3 h-3" /> {s.sceneCount || 0} scenes
                        </span>
                        {(s.approvedSceneCount || 0) > 0 && (
                          <span className="text-[#10b981] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> {s.approvedSceneCount} approved
                          </span>
                        )}
                      </div>
                    </Link>
                    <div className="flex items-center gap-2 shrink-0">
                      {s.approvalStatus !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => handleDelete(s._id)}
                          disabled={deletingId === s._id}
                          aria-label={`Delete ${s.title}`}
                          className="p-2 rounded-lg text-[#71717a] hover:text-red-400 hover:bg-red-500/10"
                        >
                          {deletingId === s._id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      )}
                      <Link
                        href={`/storyboards/${s._id}`}
                        aria-label={`Open ${s.title}`}
                        className="p-2 rounded-lg text-[#818cf8] hover:bg-[#6366f1]/10"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
