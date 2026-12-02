'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Play,
  Save,
  Sparkles,
  Undo2,
  Redo2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Film,
  Image as ImageIcon,
  ShieldAlert,
} from 'lucide-react';
import {
  MOTION_PURPOSE_OPTIONS,
  ToolkitCreation,
  ToolkitMediaOption,
  ToolkitProjectOption,
} from './toolkitConstants';

interface MotionConfig {
  text: string;
  width: number;
  height: number;
  durationSec: number;
  bgColor: string;
  textColor: string;
  fontSize: number;
  animation: 'none' | 'fade' | 'slide_up' | 'pop';
  transparent: boolean;
}

interface MotionAndImagePanelProps {
  mode: 'motion' | 'text' | 'overlays' | 'image';
  imageAssets: ToolkitMediaOption[];
  videoAssets: ToolkitMediaOption[];
  projects: ToolkitProjectOption[];
  activeWorkspaceId: string;
  geminiConfigured: boolean;
  loadedDraft?: ToolkitCreation | null;
  onSaved: () => void;
}

export default function MotionAndImagePanel({
  mode,
  imageAssets,
  videoAssets,
  projects,
  activeWorkspaceId,
  geminiConfigured,
  loadedDraft,
  onSaved,
}: MotionAndImagePanelProps) {
  const [name, setName] = useState('Hook Animation 01');
  const [purpose, setPurpose] = useState('Opening Hook');
  const [format, setFormat] = useState<'mp4' | 'webm' | 'gif'>('mp4');
  const [projectId, setProjectId] = useState('');
  const [sourceVideoId, setSourceVideoId] = useState('');

  const [config, setConfig] = useState<MotionConfig>({
    text: 'WAIT FOR THE ENDING',
    width: 1080,
    height: 1920,
    durationSec: 3,
    bgColor: '#0c0e13',
    textColor: '#ffffff',
    fontSize: 64,
    animation: 'fade',
    transparent: false,
  });
  const [history, setHistory] = useState<MotionConfig[]>([]);
  const [redoStack, setRedoStack] = useState<MotionConfig[]>([]);
  const [previewKey, setPreviewKey] = useState(0);

  // Gemini suggestions
  const [aiTopic, setAiTopic] = useState('');
  const [aiNote, setAiNote] = useState('');

  // Image canvas state
  const [selectedImageId, setSelectedImageId] = useState('');
  const [imgOverlayText, setImgOverlayText] = useState('');
  const [imgFilter, setImgFilter] = useState<'none' | 'grayscale' | 'bright'>('none');
  const [imgExportFormat, setImgExportFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdAsset, setCreatedAsset] = useState<{ _id: string; name: string } | null>(null);

  useEffect(() => {
    if (!loadedDraft?.configJson) return;
    const c = loadedDraft.configJson;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      setName(loadedDraft.name);
      setPurpose(loadedDraft.purpose || 'Opening Hook');
      setConfig({
        text: String(c.text || 'Clipflow Motion'),
        width: Number(c.width || 1080),
        height: Number(c.height || 1920),
        durationSec: Number(c.durationSec || 3),
        bgColor: String(c.bgColor || '#0c0e13'),
        textColor: String(c.textColor || '#ffffff'),
        fontSize: Number(c.fontSize || 64),
        animation: (['none', 'fade', 'slide_up', 'pop'].includes(c.animation) ? c.animation : 'fade') as any,
        transparent: Boolean(c.transparent),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [loadedDraft]);

  const updateConfig = (patch: Partial<MotionConfig>) => {
    setHistory((h) => [...h.slice(-15), config]);
    setRedoStack([]);
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setRedoStack((r) => [...r, config]);
    setHistory((h) => h.slice(0, -1));
    setConfig(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory((h) => [...h, config]);
    setRedoStack((r) => r.slice(0, -1));
    setConfig(next);
  };

  const handleGeminiSuggest = async () => {
    if (!aiTopic.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/toolkit/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: aiTopic.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Suggestion failed');
      updateConfig({
        text: json.data.hookText || config.text,
        bgColor: json.data.bgColor || config.bgColor,
        textColor: json.data.textColor || config.textColor,
        animation: json.data.animation || config.animation,
      });
      setAiNote(json.data.conceptNote || '');
    } catch (err: any) {
      setError(err?.message || 'Could not generate suggestion');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveConfig = async (saveMode: 'draft' | 'preset') => {
    setBusy(true);
    setError(null);
    setCreatedAsset(null);
    try {
      const res = await fetch('/api/toolkit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          mode: saveMode,
          assetType: saveMode === 'preset' ? 'template' : 'motion',
          purpose,
          workspaceId: activeWorkspaceId !== 'all' ? activeWorkspaceId : undefined,
          projectId: projectId || undefined,
          configJson: config,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save');
      setCreatedAsset(json.data);
      onSaved();
    } catch (err: any) {
      setError(err?.message || 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const handleRenderMotion = async () => {
    setBusy(true);
    setError(null);
    setCreatedAsset(null);
    try {
      const res = await fetch('/api/toolkit/render-motion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          purpose,
          text: config.text,
          width: config.width,
          height: config.height,
          durationSec: config.durationSec,
          bgColor: config.bgColor,
          textColor: config.textColor,
          fontSize: config.fontSize,
          animation: config.animation,
          format,
          transparent: config.transparent && format === 'webm',
          sourceVideoId: sourceVideoId || undefined,
          workspaceId: activeWorkspaceId !== 'all' ? activeWorkspaceId : undefined,
          projectId: projectId || undefined,
          configJson: config,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Render failed');
      setCreatedAsset(json.data);
      onSaved();
    } catch (err: any) {
      setError(err?.message || 'Render failed');
    } finally {
      setBusy(false);
    }
  };

  // Image Canvas Renderer
  useEffect(() => {
    if (mode !== 'image' || !selectedImageId || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      canvas.width = Math.min(1280, img.naturalWidth || 800);
      canvas.height = Math.round((canvas.width / Math.max(1, img.naturalWidth)) * (img.naturalHeight || 800));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.filter =
        imgFilter === 'grayscale'
          ? 'grayscale(100%)'
          : imgFilter === 'bright'
          ? 'brightness(118%) contrast(108%)'
          : 'none';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.filter = 'none';
      if (imgOverlayText.trim()) {
        ctx.font = 'bold 42px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.textAlign = 'center';
        ctx.strokeText(imgOverlayText.trim(), canvas.width / 2, canvas.height - 48);
        ctx.fillText(imgOverlayText.trim(), canvas.width / 2, canvas.height - 48);
      }
    };
    img.src = `/api/assets/${selectedImageId}/media`;
  }, [mode, selectedImageId, imgOverlayText, imgFilter]);

  const handleSaveCanvasImage = async () => {
    if (!canvasRef.current || !name.trim()) return;
    setBusy(true);
    setError(null);
    setCreatedAsset(null);
    try {
      const mime = `image/${imgExportFormat}`;
      const blob: Blob | null = await new Promise((resolve) =>
        canvasRef.current?.toBlob((b) => resolve(b), mime, 0.92)
      );
      if (!blob) throw new Error('Failed to export canvas image');
      const file = new File([blob], `${name.trim().replace(/\s+/g, '_')}.${imgExportFormat}`, { type: mime });
      const fd = new FormData();
      fd.append('file', file);
      fd.append('name', name.trim());
      fd.append('assetType', 'image');
      fd.append('purpose', purpose);
      fd.append('folder', 'Motion Studio');
      if (activeWorkspaceId !== 'all') fd.append('workspaceId', activeWorkspaceId);
      if (projectId) fd.append('projectId', projectId);

      const res = await fetch('/api/assets/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save image');
      setCreatedAsset(json.data);
      onSaved();
    } catch (err: any) {
      setError(err?.message || 'Image save failed');
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'image') {
    return (
      <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-5 space-y-4 text-xs">
        <div className="p-3 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-[#a1a1aa] flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Browser Canvas editor supports crop/resize/filter/text-overlay export (PNG, JPG, WebP). AI background
            removal & upscaling require an external vision model and are not enabled.
          </span>
        </div>

        {error && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300">{error}</div>}
        {createdAsset && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center justify-between">
            <span>Saved image &ldquo;{createdAsset.name}&rdquo; to Asset Library.</span>
            <Link href={`/assets/${createdAsset._id}`} className="text-white underline font-semibold">Open Asset →</Link>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select value={selectedImageId} onChange={(e) => { setSelectedImageId(e.target.value); if (!name) setName('Edited Thumbnail'); }} className="px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white">
            <option value="">Select image from Asset Library...</option>
            {imageAssets.map((img) => <option key={img._id} value={img._id}>{img.name}</option>)}
          </select>
          <input type="text" value={imgOverlayText} onChange={(e) => setImgOverlayText(e.target.value)} placeholder="Optional overlay caption" className="px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white" />
          <select value={imgFilter} onChange={(e) => setImgFilter(e.target.value as any)} className="px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white">
            <option value="none">No Filter</option>
            <option value="bright">Vivid Boost</option>
            <option value="grayscale">Grayscale</option>
          </select>
          <select value={imgExportFormat} onChange={(e) => setImgExportFormat(e.target.value as any)} className="px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white uppercase">
            <option value="png">PNG</option>
            <option value="jpeg">JPG</option>
            <option value="webp">WebP</option>
          </select>
        </div>

        {selectedImageId && (
          <div className="p-4 rounded-xl bg-[#0c0e13] border border-white/[0.08] flex flex-col items-center gap-3">
            <canvas ref={canvasRef} className="max-h-72 max-w-full rounded border border-white/[0.1]" />
            <div className="flex items-center gap-2">
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-1.5 rounded-lg bg-[#121215] border border-white/[0.1] text-white" />
              <button type="button" disabled={busy} onClick={handleSaveCanvasImage} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#6366f1] text-white font-semibold">
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
                Export & Save to Asset Library
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-5 space-y-4 text-xs">
      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {createdAsset && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Saved &ldquo;{createdAsset.name}&rdquo; to Asset Library.
          </span>
          <Link href={`/assets/${createdAsset._id}`} className="text-white underline font-semibold">
            Open Asset →
          </Link>
        </div>
      )}

      {/* 3-Panel Motion Creator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Panel: Presets & Gemini Ideas */}
        <div className="lg:col-span-3 p-3.5 rounded-xl bg-[#0c0e13] border border-white/[0.08] space-y-3">
          <div className="font-bold text-white">Presets & AI Ideas</div>
          <div className="space-y-1.5">
            {[
              { label: 'Gaming Hook (9:16)', text: 'WAIT FOR THE CLUTCH', bg: '#0c0e13', fg: '#d0bcff', anim: 'slide_up' },
              { label: 'UGC Promo Banner', text: '50% OFF TODAY ONLY', bg: '#1e1b4b', fg: '#ffffff', anim: 'fade' },
              { label: 'Subscribe CTA', text: 'FOLLOW FOR PART 2', bg: '#09090b', fg: '#34d399', anim: 'pop' },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() =>
                  updateConfig({
                    text: p.text,
                    bgColor: p.bg,
                    textColor: p.fg,
                    animation: p.anim as any,
                  })
                }
                className="w-full text-left px-2.5 py-1.5 rounded bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6] text-zinc-200"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-white/[0.06] space-y-2">
            <div className="text-[11px] text-[#a1a1aa] flex items-center justify-between">
              <span>Gemini Concept</span>
              <Link href="/references" className="text-[#d0bcff] hover:underline">References</Link>
            </div>
            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="e.g. Gaming clip hook"
              className="w-full px-2.5 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white"
            />
            <button
              type="button"
              disabled={busy || !geminiConfigured || !aiTopic.trim()}
              onClick={handleGeminiSuggest}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-white/[0.08] hover:bg-white/[0.12] text-white disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#d0bcff]" /> Suggest Concept
            </button>
            {aiNote && <div className="text-[11px] text-[#71717a]">{aiNote}</div>}
          </div>
        </div>

        {/* Center Panel: Live Animation Canvas Preview */}
        <div className="lg:col-span-5 p-3.5 rounded-xl bg-[#0c0e13] border border-white/[0.08] flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between">
            <span className="text-[11px] text-[#71717a] font-mono">
              Live CSS Preview ({config.width}×{config.height}) — not rendered video
            </span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={handleUndo} disabled={history.length === 0} className="p-1 rounded bg-white/[0.06] text-white disabled:opacity-30" title="Undo">
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={handleRedo} disabled={redoStack.length === 0} className="p-1 rounded bg-white/[0.06] text-white disabled:opacity-30" title="Redo">
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => setPreviewKey((k) => k + 1)} className="px-2 py-1 rounded bg-[#8b5cf6]/20 text-[#d0bcff] inline-flex items-center gap-1">
                <Play className="w-3 h-3" /> Replay
              </button>
            </div>
          </div>

          <div
            key={previewKey}
            className="w-48 h-72 rounded-lg border border-white/[0.12] flex items-center justify-center p-4 text-center overflow-hidden"
            style={{
              backgroundColor: config.transparent ? 'transparent' : config.bgColor,
              backgroundImage: config.transparent
                ? 'linear-gradient(45deg, #1a1b21 25%, transparent 25%), linear-gradient(-45deg, #1a1b21 25%, transparent 25%)'
                : undefined,
              backgroundSize: config.transparent ? '16px 16px' : undefined,
            }}
          >
            <span
              className={`font-extrabold leading-tight break-words ${
                config.animation === 'fade'
                  ? 'animate-pulse'
                  : config.animation === 'slide_up'
                  ? 'translate-y-0 transition-transform duration-500'
                  : ''
              }`}
              style={{
                color: config.textColor,
                fontSize: `${Math.max(14, Math.round(config.fontSize / 3))}px`,
              }}
            >
              {config.text}
            </span>
          </div>

          <div className="w-full text-[11px] text-[#71717a] flex justify-between font-mono">
            <span>Duration: {config.durationSec}s</span>
            <span>Anim: {config.animation}</span>
          </div>
        </div>

        {/* Right Panel: Properties & Render Export */}
        <div className="lg:col-span-4 p-3.5 rounded-xl bg-[#0c0e13] border border-white/[0.08] space-y-2.5">
          <div className="font-bold text-white">Properties & Export</div>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Creation name" className="w-full px-2.5 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white" />
          <input type="text" value={config.text} onChange={(e) => updateConfig({ text: e.target.value })} placeholder="Animated text" className="w-full px-2.5 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white" />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-[#71717a] block">Animation</label>
              <select value={config.animation} onChange={(e) => updateConfig({ animation: e.target.value as any })} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white">
                <option value="fade">Fade</option>
                <option value="slide_up">Slide Up</option>
                <option value="pop">Pop</option>
                <option value="none">None</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-[#71717a] block">Duration (s)</label>
              <input type="number" min="1" max="30" value={config.durationSec} onChange={(e) => updateConfig({ durationSec: Number(e.target.value) })} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" />
            </div>
            <div>
              <label className="text-[11px] text-[#71717a] block">BG Color</label>
              <input type="color" value={config.bgColor} onChange={(e) => updateConfig({ bgColor: e.target.value })} className="w-full h-8 rounded bg-[#121215]" />
            </div>
            <div>
              <label className="text-[11px] text-[#71717a] block">Text Color</label>
              <input type="color" value={config.textColor} onChange={(e) => updateConfig({ textColor: e.target.value })} className="w-full h-8 rounded bg-[#121215]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select value={format} onChange={(e) => setFormat(e.target.value as any)} className="px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white uppercase">
              <option value="mp4">MP4 (Opaque)</option>
              <option value="webm">WebM (Alpha OK)</option>
              <option value="gif">GIF</option>
            </select>
            <select value={purpose} onChange={(e) => setPurpose(e.target.value)} className="px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white">
              {MOTION_PURPOSE_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {format === 'webm' && (
            <label className="flex items-center gap-1.5 text-zinc-200">
              <input type="checkbox" checked={config.transparent} onChange={(e) => updateConfig({ transparent: e.target.checked })} />
              <span>Transparent Background (WebM yuva420p)</span>
            </label>
          )}

          <select value={sourceVideoId} onChange={(e) => setSourceVideoId(e.target.value)} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white">
            <option value="">Solid/Transparent Canvas (No BG Video)</option>
            {videoAssets.map((v) => <option key={v._id} value={v._id}>Overlay on: {v.name}</option>)}
          </select>

          <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white">
            <option value="">Attach to Project (Optional)</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
          </select>

          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" disabled={busy} onClick={() => handleSaveConfig('draft')} className="px-2.5 py-1.5 rounded bg-white/[0.08] text-white inline-flex items-center gap-1">
              <Save className="w-3 h-3" /> Save Draft
            </button>
            <button type="button" disabled={busy} onClick={() => handleSaveConfig('preset')} className="px-2.5 py-1.5 rounded bg-white/[0.08] text-white inline-flex items-center gap-1">
              <Save className="w-3 h-3" /> Save Preset
            </button>
            <button type="button" disabled={busy} onClick={handleRenderMotion} className="flex-1 px-3 py-1.5 rounded bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold inline-flex items-center justify-center gap-1">
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />}
              <span>{busy ? 'Rendering...' : 'Render Output'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
