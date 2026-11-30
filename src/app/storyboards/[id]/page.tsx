'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Save,
  CheckCircle2,
  Copy,
  Film,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Loader2,
  AlertCircle,
  User,
  Package,
  Video,
  Download,
} from 'lucide-react';

interface SceneRecord {
  _id: string;
  sceneNumber: number;
  startTime: number;
  endTime: number;
  duration: number;
  purpose: string;
  script: string;
  visualDescription: string;
  generationPrompt: string;
  cameraMovement: string;
  generatedAssetId?: string | null;
  motionGraphics?: { overlayText?: string; style?: string };
  transition?: { type?: string; durationSec?: number };
  status: 'PENDING' | 'GENERATING' | 'READY' | 'APPROVED' | 'FAILED';
  version: number;
}

interface StoryboardRecord {
  _id: string;
  title: string;
  projectId: string;
  concept: string;
  script: string;
  hook: string;
  cta: string;
  totalDuration: number;
  version: number;
  approvalStatus: 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'ARCHIVED';
  sourceMode: string;
  visualStyle: {
    aspectRatio: string;
    tone: string;
    palette: string;
    pacing: string;
  };
  characterProfile: {
    name: string;
    appearance: string;
    wardrobe: string;
    voiceTone: string;
    referenceAssetIds: string[];
  };
  productProfile: {
    name: string;
    category: string;
    keyBenefits: string[];
    ctaText: string;
    referenceAssetIds: string[];
  };
}

interface VersionSummary {
  _id: string;
  version: number;
  approvalStatus: string;
}

interface AssetOption {
  _id: string;
  name: string;
  category: string;
  objectKey?: string;
}

interface RenderJobInfo {
  _id: string;
  status: string;
  progress: number;
  currentStage: string;
  output?: { outputAssetId?: string } | null;
  error?: { message?: string } | null;
}

export default function StoryboardEditorPage() {
  const params = useParams();
  const router = useRouter();
  const storyboardId = params?.id as string;

  const [storyboard, setStoryboard] = useState<StoryboardRecord | null>(null);
  const [scenes, setScenes] = useState<SceneRecord[]>([]);
  const [versions, setVersions] = useState<VersionSummary[]>([]);
  const [vaultAssets, setVaultAssets] = useState<AssetOption[]>([]);
  const [renderJob, setRenderJob] = useState<RenderJobInfo | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (quiet = false) => {
      if (!storyboardId) return;
      if (!quiet) setLoading(true);
      try {
        const [sbRes, assetsRes] = await Promise.all([
          fetch(`/api/storyboards/${storyboardId}`, { cache: 'no-store' }),
          quiet ? Promise.resolve(null) : fetch('/api/assets', { cache: 'no-store' }),
        ]);

        if (sbRes.ok) {
          const sj = await sbRes.json();
          setStoryboard(sj.data);
          setScenes(sj.scenes || []);
          setVersions(sj.versions || []);
          setRenderJob(sj.renderJob || null);
        } else if (!quiet) {
          const ej = await sbRes.json().catch(() => ({}));
          setError(ej.error || 'Storyboard not found');
        }

        if (assetsRes && assetsRes.ok) {
          const aj = await assetsRes.json();
          setVaultAssets((aj.data || []).filter((a: AssetOption) => Boolean(a.objectKey)));
        }
      } catch (err: any) {
        if (!quiet) setError(err.message || 'Failed to load storyboard');
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [storyboardId]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData(false);
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const isRenderActive = Boolean(
    renderJob && ['QUEUED', 'PROCESSING', 'RETRY_SCHEDULED'].includes(renderJob.status)
  );
  useEffect(() => {
    if (!isRenderActive) return;
    const t = setInterval(() => void loadData(true), 2000);
    return () => clearInterval(t);
  }, [isRenderActive, loadData]);

  const saveStoryboard = async () => {
    if (!storyboard) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/storyboards/${storyboardId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: storyboard.title,
          concept: storyboard.concept,
          hook: storyboard.hook,
          cta: storyboard.cta,
          totalDuration: storyboard.totalDuration,
          visualStyle: storyboard.visualStyle,
          characterProfile: storyboard.characterProfile,
          productProfile: storyboard.productProfile,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save storyboard');
      setStoryboard(json.data);
      setMessage('Storyboard saved.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const approveStoryboard = async () => {
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/storyboards/${storyboardId}/approve`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to approve storyboard');
      setStoryboard(json.data);
      setMessage('Storyboard approved.');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const duplicateVersion = async () => {
    setError(null);
    try {
      const res = await fetch(`/api/storyboards/${storyboardId}/duplicate`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create new version');
      router.push(`/storyboards/${json.data._id}`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const addScene = async () => {
    setError(null);
    try {
      const res = await fetch(`/api/storyboards/${storyboardId}/scenes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          duration: 3,
          purpose: `Scene ${scenes.length + 1}`,
          cameraMovement: 'Slow zoom in',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to add scene');
      setScenes(json.data || []);
      setMessage('Scene added.');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const updateScene = async (sceneId: string, patch: Partial<SceneRecord>) => {
    setError(null);
    try {
      const res = await fetch(`/api/scenes/${sceneId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update scene');
      setScenes(json.scenes || []);
      setMessage('Scene updated.');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deleteScene = async (sceneId: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/scenes/${sceneId}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete scene');
      setScenes(json.scenes || []);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const duplicateScene = async (sceneId: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/scenes/${sceneId}/duplicate`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to duplicate scene');
      setScenes(json.data || []);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const approveScene = async (sceneId: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/scenes/${sceneId}/approve`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to approve scene');
      setScenes((prev) => prev.map((s) => (s._id === sceneId ? json.data : s)));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const regenerateScene = async (sceneId: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/scenes/${sceneId}/regenerate`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to regenerate scene');
      setScenes((prev) => prev.map((s) => (s._id === sceneId ? json.data : s)));
      setMessage(`Regenerated scene prompt (v${json.data.version}).`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const moveScene = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= scenes.length) return;
    const nextOrder = [...scenes];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(target, 0, moved);
    setScenes(nextOrder);
    try {
      const res = await fetch(`/api/storyboards/${storyboardId}/reorder`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sceneIds: nextOrder.map((s) => s._id) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to reorder scenes');
      setScenes(json.data || []);
    } catch (err: any) {
      setError(err.message);
      void loadData(true);
    }
  };

  const queueRender = async () => {
    setError(null);
    setMessage(null);
    setRendering(true);
    try {
      const res = await fetch(`/api/storyboards/${storyboardId}/render`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to queue render');
      setRenderJob(json.data);
      setMessage('Storyboard render job queued (VIDEO_CONCAT).');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setRendering(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-7 h-7 text-[#6366f1] animate-spin" />
      </div>
    );
  }

  if (!storyboard) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <AlertCircle className="w-8 h-8 text-red-400" />
        <div className="text-sm text-white font-semibold">{error || 'Storyboard not found'}</div>
        <Link href="/storyboards" className="text-xs text-[#818cf8] underline">
          Back to Storyboard Studio
        </Link>
      </div>
    );
  }

  const usedDuration = Number(scenes.reduce((acc, s) => acc + s.duration, 0).toFixed(1));
  const durationRatio = Math.min(100, Math.round((usedDuration / Math.max(1, storyboard.totalDuration)) * 100));
  const videoAssets = vaultAssets.filter((a) => a.category === 'video');

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <header className="sticky top-0 z-40 bg-[#09090b]/90 backdrop-blur-md border-b border-white/[0.08] px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/storyboards"
            className="p-1.5 rounded-lg bg-[#121215] hover:bg-white/[0.04] border border-white/[0.08] text-[#71717a] hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white truncate">{storyboard.title}</h1>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.08] text-[#a5b4fc]">
                v{storyboard.version}
              </span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  storyboard.approvalStatus === 'APPROVED'
                    ? 'bg-[#10b981]/15 text-[#10b981]'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {storyboard.approvalStatus}
              </span>
            </div>
            <div className="text-[11px] text-[#71717a] font-mono">
              {scenes.length} scenes · {usedDuration}s / {storyboard.totalDuration}s
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {versions.length > 1 && (
            <select
              value={storyboard._id}
              onChange={(e) => router.push(`/storyboards/${e.target.value}`)}
              className="bg-[#121215] border border-white/[0.08] rounded-xl px-2.5 py-1.5 text-xs text-white font-mono"
            >
              {versions.map((v) => (
                <option key={v._id} value={v._id}>
                  Version v{v.version} ({v.approvalStatus})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={saveStoryboard}
            disabled={saving}
            className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white text-xs font-semibold border border-white/[0.08] flex items-center gap-1.5"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={duplicateVersion}
            className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white text-xs font-semibold border border-white/[0.08] flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>New Version</span>
          </button>
          <button
            type="button"
            onClick={approveStoryboard}
            className="px-3 py-1.5 rounded-xl bg-[#10b981]/15 hover:bg-[#10b981]/25 text-[#10b981] text-xs font-bold flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Approve</span>
          </button>
          <button
            type="button"
            onClick={queueRender}
            disabled={rendering}
            className="px-3.5 py-1.5 rounded-xl bg-[#6366f1] hover:bg-[#4f46e5] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
          >
            {rendering ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />}
            <span>Render Video</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 space-y-6">
        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">{error}</div>
        )}
        {message && (
          <div className="p-3 rounded-xl bg-[#10b981]/10 border border-[#10b981]/20 text-xs text-[#10b981]">{message}</div>
        )}

        {/* Duration Bar */}
        <div className="p-4 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#a1a1aa]">Timeline Budget</span>
            <span className={usedDuration > storyboard.totalDuration ? 'text-red-400' : 'text-[#10b981]'}>
              {usedDuration}s / {storyboard.totalDuration}s ({durationRatio}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className={`h-full transition-all ${
                usedDuration > storyboard.totalDuration ? 'bg-red-500' : 'bg-[#6366f1]'
              }`}
              style={{ width: `${durationRatio}%` }}
            />
          </div>
        </div>

        {/* Render Job Status */}
        {renderJob && (
          <div className="p-4 rounded-2xl bg-[#121215] border border-[#6366f1]/30 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 text-xs">
              <div className="font-bold text-white font-mono">
                Render Pipeline: <span className="text-[#818cf8]">{renderJob.status}</span> ({renderJob.progress}%)
              </div>
              <div className="text-[#a1a1aa]">{renderJob.error?.message || renderJob.currentStage}</div>
            </div>
            {renderJob.output?.outputAssetId && (
              <div className="flex items-center gap-3">
                <video
                  src={`/api/assets/${renderJob.output.outputAssetId}/media`}
                  controls
                  className="w-28 h-48 rounded-lg bg-black border border-white/[0.12]"
                />
                <a
                  href={`/api/assets/${renderJob.output.outputAssetId}/media?download=1`}
                  className="px-3 py-2 rounded-xl bg-[#10b981] text-black text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Rendered MP4</span>
                </a>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Storyboard, Character & Product Profiles */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-5 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-3">
              <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Storyboard Plan
              </h2>
              <div className="space-y-2 text-xs">
                <div>
                  <label className="text-[11px] text-[#71717a] block mb-1">Total Duration (sec)</label>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={storyboard.totalDuration}
                    onChange={(e) =>
                      setStoryboard({ ...storyboard, totalDuration: Number(e.target.value) })
                    }
                    className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#71717a] block mb-1">Concept</label>
                  <textarea
                    rows={2}
                    value={storyboard.concept}
                    onChange={(e) => setStoryboard({ ...storyboard, concept: e.target.value })}
                    className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#71717a] block mb-1">Hook</label>
                  <input
                    type="text"
                    value={storyboard.hook}
                    onChange={(e) => setStoryboard({ ...storyboard, hook: e.target.value })}
                    className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#71717a] block mb-1">Call to Action (CTA)</label>
                  <input
                    type="text"
                    value={storyboard.cta}
                    onChange={(e) => setStoryboard({ ...storyboard, cta: e.target.value })}
                    className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                  />
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-3">
              <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#818cf8]" />
                <span>Character Profile</span>
              </h2>
              <div className="space-y-2 text-xs">
                <input
                  type="text"
                  placeholder="Character name (e.g. Maya)"
                  value={storyboard.characterProfile?.name || ''}
                  onChange={(e) =>
                    setStoryboard({
                      ...storyboard,
                      characterProfile: { ...storyboard.characterProfile, name: e.target.value },
                    })
                  }
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                />
                <input
                  type="text"
                  placeholder="Appearance / style notes"
                  value={storyboard.characterProfile?.appearance || ''}
                  onChange={(e) =>
                    setStoryboard({
                      ...storyboard,
                      characterProfile: { ...storyboard.characterProfile, appearance: e.target.value },
                    })
                  }
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                />
                <input
                  type="text"
                  placeholder="Wardrobe / voice tone"
                  value={storyboard.characterProfile?.wardrobe || ''}
                  onChange={(e) =>
                    setStoryboard({
                      ...storyboard,
                      characterProfile: { ...storyboard.characterProfile, wardrobe: e.target.value },
                    })
                  }
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-3">
              <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#10b981]" />
                <span>Product Profile</span>
              </h2>
              <div className="space-y-2 text-xs">
                <input
                  type="text"
                  placeholder="Product name"
                  value={storyboard.productProfile?.name || ''}
                  onChange={(e) =>
                    setStoryboard({
                      ...storyboard,
                      productProfile: { ...storyboard.productProfile, name: e.target.value },
                    })
                  }
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                />
                <input
                  type="text"
                  placeholder="Category"
                  value={storyboard.productProfile?.category || ''}
                  onChange={(e) =>
                    setStoryboard({
                      ...storyboard,
                      productProfile: { ...storyboard.productProfile, category: e.target.value },
                    })
                  }
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                />
              </div>
            </div>
          </div>

          {/* Right: Scene Cards */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Scenes ({scenes.length})</h2>
              <button
                type="button"
                onClick={addScene}
                className="px-3 py-1.5 rounded-xl bg-[#6366f1] hover:bg-[#4f46e5] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Scene</span>
              </button>
            </div>

            {scenes.length === 0 ? (
              <div className="p-10 rounded-2xl bg-[#121215] border border-dashed border-white/[0.08] text-center text-xs text-[#71717a]">
                No scenes yet. Click &ldquo;Add Scene&rdquo; above to begin building your storyboard.
              </div>
            ) : (
              <div className="space-y-4">
                {scenes.map((scene, idx) => (
                  <div
                    key={scene._id}
                    className="p-4 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#6366f1]/15 text-[#818cf8] text-xs font-mono font-bold">
                          Scene {scene.sceneNumber}
                        </span>
                        <span className="text-[11px] font-mono text-[#71717a]">
                          [{scene.startTime}s – {scene.endTime}s · {scene.duration}s]
                        </span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                            scene.status === 'APPROVED'
                              ? 'bg-[#10b981]/15 text-[#10b981]'
                              : scene.status === 'READY'
                              ? 'bg-[#38bdf8]/15 text-[#38bdf8]'
                              : 'bg-white/[0.06] text-[#a1a1aa]'
                          }`}
                        >
                          {scene.status} · v{scene.version}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveScene(idx, -1)}
                          disabled={idx === 0}
                          title="Move up"
                          className="p-1.5 rounded-lg text-[#a1a1aa] hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveScene(idx, 1)}
                          disabled={idx === scenes.length - 1}
                          title="Move down"
                          className="p-1.5 rounded-lg text-[#a1a1aa] hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => regenerateScene(scene._id)}
                          title="Regenerate scene prompt"
                          className="px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-[#e4e4e7] text-[11px] flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" /> Regen
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateScene(scene._id)}
                          title="Duplicate scene"
                          className="p-1.5 rounded-lg text-[#a1a1aa] hover:text-white"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => approveScene(scene._id)}
                          className="px-2 py-1 rounded-lg bg-[#10b981]/15 hover:bg-[#10b981]/25 text-[#10b981] text-[11px] font-semibold"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteScene(scene._id)}
                          title="Delete scene"
                          className="p-1.5 rounded-lg text-[#71717a] hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div>
                        <label className="text-[10px] text-[#71717a] block mb-1">Purpose</label>
                        <input
                          type="text"
                          defaultValue={scene.purpose}
                          onBlur={(e) => {
                            if (e.target.value !== scene.purpose) {
                              void updateScene(scene._id, { purpose: e.target.value });
                            }
                          }}
                          className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#71717a] block mb-1">Duration (sec)</label>
                        <input
                          type="number"
                          min={1}
                          max={120}
                          defaultValue={scene.duration}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== scene.duration && val >= 1) {
                              void updateScene(scene._id, { duration: val });
                            }
                          }}
                          className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#71717a] block mb-1">Camera Direction</label>
                        <input
                          type="text"
                          defaultValue={scene.cameraMovement}
                          onBlur={(e) => {
                            if (e.target.value !== scene.cameraMovement) {
                              void updateScene(scene._id, { cameraMovement: e.target.value });
                            }
                          }}
                          className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="text-[10px] text-[#71717a] block mb-1">Spoken Script</label>
                        <textarea
                          rows={2}
                          defaultValue={scene.script}
                          onBlur={(e) => {
                            if (e.target.value !== scene.script) {
                              void updateScene(scene._id, { script: e.target.value });
                            }
                          }}
                          className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#71717a] block mb-1">AI Generation Prompt</label>
                        <textarea
                          rows={2}
                          defaultValue={scene.generationPrompt}
                          onBlur={(e) => {
                            if (e.target.value !== scene.generationPrompt) {
                              void updateScene(scene._id, { generationPrompt: e.target.value });
                            }
                          }}
                          className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                      <div className="flex items-center gap-1.5 text-[#a1a1aa]">
                        <Video className="w-3.5 h-3.5 text-[#818cf8]" />
                        <span>Assigned Video Asset:</span>
                      </div>
                      <select
                        value={scene.generatedAssetId ? String(scene.generatedAssetId) : ''}
                        onChange={(e) =>
                          void updateScene(scene._id, {
                            generatedAssetId: e.target.value || null,
                          })
                        }
                        className="flex-1 min-w-[200px] bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
                      >
                        <option value="">No video asset assigned</option>
                        {videoAssets.map((a) => (
                          <option key={a._id} value={a._id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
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
