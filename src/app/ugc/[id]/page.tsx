'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Sparkles,
  Loader2,
  AlertCircle,
  CheckCircle2,
  User,
  Package,
  Copy,
  RefreshCw,
  Film,
  Download,
  Shirt,
  Image as ImageIcon,
  Save,
  Volume2,
  Video,
} from 'lucide-react';

interface UgcProjectData {
  _id: string;
  title: string;
  category: string;
  storyboardId?: string | null;
  status: string;
  productInfo: {
    name: string;
    brand: string;
    description: string;
    price: string;
    keyBenefits: string[];
    productUrl: string;
    referenceImageIds: string[];
  };
  audience: {
    targetDemographic: string;
    painPoints: string[];
    tone: string;
    platform: string;
  };
  productAnalysis?: {
    summary: string;
    sellingPoints: string[];
    visualAngles: string[];
    hookIdeas: string[];
  } | null;
  concept?: {
    title: string;
    angle: string;
    hook: string;
    cta: string;
    adFormat: string;
    script: string;
    variations: Array<{ label: string; hook: string; angle: string; cta: string }>;
  } | null;
  characterProfile: {
    name: string;
    ageRange: string;
    appearance: string;
    wardrobe: string;
    voiceTone: string;
    referenceAssetIds: string[];
  };
  productProfile: {
    name: string;
    category: string;
    visualDetails: string;
    packagingNotes: string;
    referenceAssetIds: string[];
  };
  captionsConfig: {
    enabled: boolean;
    fontSize: number;
    primaryColor: string;
    position: 'bottom' | 'center' | 'top';
  };
}

interface SceneItem {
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
  voiceoverAssetId?: string | null;
  status: string;
  version: number;
}

interface VaultAsset {
  _id: string;
  name: string;
  category: string;
  objectKey?: string;
}

interface RenderJob {
  _id: string;
  status: string;
  progress: number;
  currentStage: string;
  output?: { outputAssetId?: string } | null;
  error?: { message?: string } | null;
}

export default function UgcWorkspacePage() {
  const params = useParams();
  const ugcId = params?.id as string;

  const [ugc, setUgc] = useState<UgcProjectData | null>(null);
  const [scenes, setScenes] = useState<SceneItem[]>([]);
  const [vaultAssets, setVaultAssets] = useState<VaultAsset[]>([]);
  const [renderJob, setRenderJob] = useState<RenderJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tryOnPack, setTryOnPack] = useState<{ prompt: string; instructions: string } | null>(null);
  const [imagePrompts, setImagePrompts] = useState<Array<{ label: string; prompt: string }>>([]);

  const loadData = useCallback(
    async (quiet = false) => {
      if (!ugcId) return;
      if (!quiet) setLoading(true);
      try {
        const [ugcRes, assetsRes] = await Promise.all([
          fetch(`/api/ugc/${ugcId}`, { cache: 'no-store' }),
          quiet ? Promise.resolve(null) : fetch('/api/assets', { cache: 'no-store' }),
        ]);

        if (ugcRes.ok) {
          const uj = await ugcRes.json();
          setUgc(uj.data);
          setScenes(uj.scenes || []);
          setRenderJob(uj.renderJob || null);
        } else if (!quiet) {
          const ej = await ugcRes.json().catch(() => ({}));
          setError(ej.error || 'UGC project not found');
        }

        if (assetsRes && assetsRes.ok) {
          const aj = await assetsRes.json();
          setVaultAssets((aj.data || []).filter((a: VaultAsset) => Boolean(a.objectKey)));
        }
      } catch (err: any) {
        if (!quiet) setError(err.message || 'Failed to load UGC project');
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [ugcId]
  );

  useEffect(() => {
    const t = setTimeout(() => void loadData(false), 0);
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

  const saveProfiles = async () => {
    if (!ugc) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/ugc/${ugcId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productInfo: ugc.productInfo,
          audience: ugc.audience,
          characterProfile: ugc.characterProfile,
          productProfile: ugc.productProfile,
          captionsConfig: ugc.captionsConfig,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save UGC settings');
      setUgc(json.data);
      setMessage('Saved product, character, and caption settings.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const runAnalyzeProduct = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/ugc/analyze-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ugcProjectId: ugcId, executionMode: 'local_free' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Product analysis failed');
      setUgc(json.data);
      setMessage('Product analysis completed.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const runGenerateConceptAndStoryboard = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/ugc/generate-concept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ugcProjectId: ugcId, totalDuration: 30, syncStoryboard: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Concept generation failed');
      setUgc(json.data);
      setScenes(json.scenes || []);
      setMessage('Generated UGC concept, 30s script, and 5 storyboard scenes with Google Flow & Firefly prompts.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const runGenerateVariations = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/ugc/generate-variations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ugcProjectId: ugcId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to generate variations');
      setUgc(json.data);
      setMessage('Generated 3 ad hook/CTA variations.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const runTryOnPack = async () => {
    setError(null);
    try {
      const res = await fetch('/api/ugc/try-on', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ugcProjectId: ugcId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Try-on not supported');
      setTryOnPack({ prompt: json.prompt, instructions: json.instructions });
    } catch (err: any) {
      setError(err.message);
    }
  };

  const runImagePrompts = async () => {
    setError(null);
    try {
      const res = await fetch('/api/ugc/generate-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ugcProjectId: ugcId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to build image prompts');
      setImagePrompts(json.manualWorkflow?.prompts || []);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const regenerateUgcScene = async (sceneId: string) => {
    setError(null);
    try {
      const res = await fetch('/api/ugc/generate-scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ugcProjectId: ugcId, sceneId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to regenerate scene');
      setScenes((prev) => prev.map((s) => (s._id === sceneId ? json.data : s)));
      setMessage(`Regenerated Google Flow & Adobe Firefly prompts for Scene ${json.data.sceneNumber}.`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const assignSceneAsset = async (
    sceneId: string,
    field: 'generatedAssetId' | 'voiceoverAssetId',
    assetId: string
  ) => {
    setError(null);
    try {
      const res = await fetch(`/api/scenes/${sceneId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: assetId || null }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to assign asset');
      setScenes(json.scenes || []);
      setMessage('Scene media updated.');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const assembleFinalVideo = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/ugc/${ugcId}/assemble`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to assemble UGC video');
      setRenderJob(json.data);
      setMessage('Final UGC video assembly queued (VIDEO_CONCAT).');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-7 h-7 text-[#6366f1] animate-spin" />
      </div>
    );
  }

  if (!ugc) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <AlertCircle className="w-8 h-8 text-red-400" />
        <div className="text-sm text-white font-semibold">{error || 'UGC project not found'}</div>
        <Link href="/ugc" className="text-xs text-[#818cf8] underline">
          Back to UGC Studio
        </Link>
      </div>
    );
  }

  const videoAssets = vaultAssets.filter((a) => a.category === 'video');
  const audioAssets = vaultAssets.filter((a) => a.category === 'audio');

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <header className="sticky top-0 z-40 bg-[#09090b]/90 backdrop-blur-md border-b border-white/[0.08] px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/ugc"
            className="p-1.5 rounded-lg bg-[#121215] hover:bg-white/[0.04] border border-white/[0.08] text-[#71717a] hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white truncate">{ugc.title}</h1>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#6366f1]/15 text-[#a5b4fc]">
                {ugc.category}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.08] text-[#10b981]">
                {ugc.status}
              </span>
            </div>
            <div className="text-[11px] text-[#71717a] font-mono">
              {ugc.productInfo.name} · {ugc.audience.platform}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={saveProfiles}
            disabled={busy}
            className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white text-xs font-semibold border border-white/[0.08] flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
          {ugc.storyboardId && (
            <Link
              href={`/storyboards/${ugc.storyboardId}`}
              className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-[#818cf8] text-xs font-semibold border border-white/[0.08]"
            >
              Open in Storyboard Editor
            </Link>
          )}
          <button
            type="button"
            onClick={assembleFinalVideo}
            disabled={busy}
            className="px-3.5 py-1.5 rounded-xl bg-[#6366f1] hover:bg-[#4f46e5] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Film className="w-3.5 h-3.5" />
            <span>Assemble &amp; Export UGC MP4</span>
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

        {/* Final Render Status */}
        {renderJob && (
          <div className="p-4 rounded-2xl bg-[#121215] border border-[#6366f1]/30 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 text-xs">
              <div className="font-bold text-white font-mono">
                UGC Assembly: <span className="text-[#818cf8]">{renderJob.status}</span> ({renderJob.progress}%)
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
                  <span>Download Final UGC MP4</span>
                </a>
              </div>
            )}
          </div>
        )}

        {/* Action Pipeline Bar */}
        <div className="p-4 rounded-2xl bg-[#121215] border border-white/[0.08] flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={runAnalyzeProduct}
            className="px-3 py-1.5 rounded-xl bg-[#10b981]/15 hover:bg-[#10b981]/25 text-[#10b981] text-xs font-semibold flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>1. Analyze Product</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={runGenerateConceptAndStoryboard}
            className="px-3 py-1.5 rounded-xl bg-[#6366f1] hover:bg-[#4f46e5] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>2. Generate Concept &amp; 30s Storyboard</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={runGenerateVariations}
            className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white text-xs font-semibold"
          >
            3. Generate Ad Variations
          </button>
          <button
            type="button"
            onClick={runImagePrompts}
            className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-[#e4e4e7] text-xs font-semibold flex items-center gap-1.5"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Firefly / Flow Image Prompts</span>
          </button>
          <button
            type="button"
            onClick={runTryOnPack}
            className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-[#e4e4e7] text-xs font-semibold flex items-center gap-1.5"
          >
            <Shirt className="w-3.5 h-3.5" />
            <span>Virtual Try-On Workflow</span>
          </button>
        </div>

        {/* Try-On & Image Prompt Packs */}
        {tryOnPack && (
          <div className="p-4 rounded-2xl bg-[#121215] border border-[#6366f1]/30 space-y-2 text-xs">
            <div className="font-bold text-[#a5b4fc]">Virtual Try-On Manual Workflow</div>
            <p className="text-[#a1a1aa]">{tryOnPack.instructions}</p>
            <pre className="p-2.5 rounded-lg bg-[#09090b] text-[#e4e4e7] whitespace-pre-wrap font-mono text-[11px]">
              {tryOnPack.prompt}
            </pre>
          </div>
        )}

        {imagePrompts.length > 0 && (
          <div className="p-4 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-2 text-xs">
            <div className="font-bold text-white">Adobe Firefly / Google Flow Image Prompts</div>
            {imagePrompts.map((p, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-[#09090b] space-y-1">
                <div className="flex items-center justify-between text-[#818cf8] font-semibold">
                  <span>{p.label}</span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(p.prompt)}
                    className="inline-flex items-center gap-1 text-[11px] underline"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
                <div className="text-[#d4d4d8] font-mono text-[11px]">{p.prompt}</div>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Character, Product, Captions, Analysis */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-5 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-3 text-xs">
              <h2 className="font-bold text-white flex items-center gap-1.5">
                <User className="w-4 h-4 text-[#818cf8]" />
                <span>Character Consistency Profile</span>
              </h2>
              <input
                type="text"
                placeholder="Creator name"
                value={ugc.characterProfile.name}
                onChange={(e) =>
                  setUgc({ ...ugc, characterProfile: { ...ugc.characterProfile, name: e.target.value } })
                }
                className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
              />
              <input
                type="text"
                placeholder="Appearance"
                value={ugc.characterProfile.appearance}
                onChange={(e) =>
                  setUgc({ ...ugc, characterProfile: { ...ugc.characterProfile, appearance: e.target.value } })
                }
                className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
              />
              <input
                type="text"
                placeholder="Wardrobe"
                value={ugc.characterProfile.wardrobe}
                onChange={(e) =>
                  setUgc({ ...ugc, characterProfile: { ...ugc.characterProfile, wardrobe: e.target.value } })
                }
                className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
              />
            </div>

            <div className="p-5 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-3 text-xs">
              <h2 className="font-bold text-white flex items-center gap-1.5">
                <Package className="w-4 h-4 text-[#10b981]" />
                <span>Product Consistency &amp; Captions</span>
              </h2>
              <input
                type="text"
                placeholder="Visual details / packaging"
                value={ugc.productProfile.visualDetails}
                onChange={(e) =>
                  setUgc({ ...ugc, productProfile: { ...ugc.productProfile, visualDetails: e.target.value } })
                }
                className="w-full bg-[#09090b] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white"
              />
              <div className="flex items-center justify-between pt-1">
                <label className="text-[#a1a1aa]">Burned Captions</label>
                <input
                  type="checkbox"
                  checked={ugc.captionsConfig.enabled}
                  onChange={(e) =>
                    setUgc({ ...ugc, captionsConfig: { ...ugc.captionsConfig, enabled: e.target.checked } })
                  }
                  className="accent-[#6366f1]"
                />
              </div>
            </div>

            {ugc.productAnalysis && (
              <div className="p-5 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-2 text-xs">
                <div className="font-bold text-[#10b981] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Product Analysis</span>
                </div>
                <p className="text-[#d4d4d8]">{ugc.productAnalysis.summary}</p>
                <div className="text-[11px] text-[#a1a1aa]">
                  {ugc.productAnalysis.sellingPoints.map((pt, i) => (
                    <div key={i}>• {pt}</div>
                  ))}
                </div>
              </div>
            )}

            {ugc.concept && (
              <div className="p-5 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-2 text-xs">
                <div className="font-bold text-white">{ugc.concept.title}</div>
                <div className="text-[#818cf8]">Hook: {ugc.concept.hook}</div>
                <pre className="p-2.5 rounded-lg bg-[#09090b] text-[#d4d4d8] whitespace-pre-wrap font-mono text-[10px]">
                  {ugc.concept.script}
                </pre>
                {ugc.concept.variations?.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    <div className="font-semibold text-[#a5b4fc]">Ad Variations</div>
                    {ugc.concept.variations.map((v, idx) => (
                      <div key={idx} className="p-2 rounded-lg bg-[#09090b] text-[11px]">
                        <div className="font-semibold text-white">{v.label}</div>
                        <div className="text-[#a1a1aa]">{v.hook}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Scenes + Google Flow / Firefly + Media Import */}
          <div className="lg:col-span-8 space-y-4">
            <h2 className="text-sm font-bold text-white">
              UGC Scenes &amp; External Generation Workflow ({scenes.length})
            </h2>

            {scenes.length === 0 ? (
              <div className="p-10 rounded-2xl bg-[#121215] border border-dashed border-white/[0.08] text-center text-xs text-[#71717a]">
                Click <strong className="text-white">2. Generate Concept &amp; 30s Storyboard</strong> above to create your 5-scene UGC plan with Google Flow and Adobe Firefly prompts.
              </div>
            ) : (
              <div className="space-y-4">
                {scenes.map((scene) => (
                  <div
                    key={scene._id}
                    className="p-4 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#6366f1]/15 text-[#818cf8] font-mono font-bold">
                          Scene {scene.sceneNumber} · {scene.purpose}
                        </span>
                        <span className="text-[11px] font-mono text-[#71717a]">
                          [{scene.startTime}s–{scene.endTime}s · {scene.duration}s]
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigator.clipboard.writeText(scene.generationPrompt)}
                          className="px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-[#a5b4fc] text-[11px] flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" /> Copy Flow/Firefly Prompt
                        </button>
                        <button
                          type="button"
                          onClick={() => regenerateUgcScene(scene._id)}
                          className="px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white text-[11px] flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" /> Regen v{scene.version + 1}
                        </button>
                      </div>
                    </div>

                    <div className="text-[#e4e4e7]">
                      <span className="text-[#71717a]">Script:</span> {scene.script}
                    </div>

                    <pre className="p-2.5 rounded-lg bg-[#09090b] text-[#a1a1aa] whitespace-pre-wrap font-mono text-[11px]">
                      {scene.generationPrompt}
                    </pre>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <Video className="w-3.5 h-3.5 text-[#818cf8] shrink-0" />
                        <select
                          aria-label={`Scene ${scene.sceneNumber} video`}
                          value={scene.generatedAssetId ? String(scene.generatedAssetId) : ''}
                          onChange={(e) =>
                            void assignSceneAsset(scene._id, 'generatedAssetId', e.target.value)
                          }
                          className="flex-1 bg-[#09090b] border border-white/[0.08] rounded-lg px-2 py-1.5 text-white"
                        >
                          <option value="">Import / Assign Video Clip...</option>
                          {videoAssets.map((a) => (
                            <option key={a._id} value={a._id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <Volume2 className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
                        <select
                          aria-label={`Scene ${scene.sceneNumber} voiceover`}
                          value={scene.voiceoverAssetId ? String(scene.voiceoverAssetId) : ''}
                          onChange={(e) =>
                            void assignSceneAsset(scene._id, 'voiceoverAssetId', e.target.value)
                          }
                          className="flex-1 bg-[#09090b] border border-white/[0.08] rounded-lg px-2 py-1.5 text-white"
                        >
                          <option value="">Assign Voiceover Audio (Optional)...</option>
                          {audioAssets.map((a) => (
                            <option key={a._id} value={a._id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {scene.generatedAssetId && (
                      <video
                        src={`/api/assets/${scene.generatedAssetId}/media`}
                        controls
                        className="w-36 h-56 rounded-lg bg-black border border-white/[0.12]"
                      />
                    )}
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
