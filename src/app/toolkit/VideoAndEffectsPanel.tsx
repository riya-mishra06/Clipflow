'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import {
  Scissors,
  Sparkles,
  ArrowRightLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import {
  MOTION_PURPOSE_OPTIONS,
  ToolkitMediaOption,
  ToolkitProjectOption,
  formatDurationMs,
} from './toolkitConstants';

interface VideoAndEffectsPanelProps {
  mode: 'video' | 'transitions' | 'effects';
  videoAssets: ToolkitMediaOption[];
  projects: ToolkitProjectOption[];
  activeWorkspaceId: string;
  initialWidth?: number;
  initialHeight?: number;
  onCreated: () => void;
}

export default function VideoAndEffectsPanel({
  mode,
  videoAssets,
  projects,
  activeWorkspaceId,
  initialWidth,
  initialHeight,
  onCreated,
}: VideoAndEffectsPanelProps) {
  const [sourceAssetId, setSourceAssetId] = useState('');
  const [secondAssetId, setSecondAssetId] = useState('');
  const [operation, setOperation] = useState<
    'transform' | 'gif' | 'reverse' | 'merge' | 'frame'
  >('transform');
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('Social Media Content');
  const [format, setFormat] = useState<'mp4' | 'webm' | 'mov'>('mp4');
  const [projectId, setProjectId] = useState('');
  const [outputId, setOutputId] = useState('');

  // Transform settings
  const [startSec, setStartSec] = useState(0);
  const [durationSec, setDurationSec] = useState('');
  const [enableResize, setEnableResize] = useState(Boolean(initialWidth && initialHeight));
  const [resizeW, setResizeW] = useState(initialWidth || 1080);
  const [resizeH, setResizeH] = useState(initialHeight || 1920);
  const [speed, setSpeed] = useState(1);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [removeAudio, setRemoveAudio] = useState(false);
  const [crf, setCrf] = useState(23);
  const [frameTimestampSec, setFrameTimestampSec] = useState(1);

  // Transition settings
  const [transitionType, setTransitionType] = useState('fade');
  const [transitionDur, setTransitionDur] = useState(0.8);

  // Effects settings
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(1);
  const [saturation, setSaturation] = useState(1);
  const [blur, setBlur] = useState(0);
  const [sharpen, setSharpen] = useState(false);
  const [vignette, setVignette] = useState(false);
  const [grayscale, setGrayscale] = useState(false);
  const [sepia, setSepia] = useState(false);
  const [filmGrain, setFilmGrain] = useState(false);
  const [pixelate, setPixelate] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdAsset, setCreatedAsset] = useState<{ _id: string; name: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const selectedSource = videoAssets.find((v) => v._id === sourceAssetId);
  const selectedProj = projects.find((p) => p._id === projectId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceAssetId || !name.trim()) return;
    setBusy(true);
    setError(null);
    setCreatedAsset(null);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const op = mode === 'effects' ? 'effects' : mode === 'transitions' ? 'transition' : operation;
      const body: Record<string, any> = {
        operation: op,
        sourceAssetId,
        secondAssetId: op === 'transition' || op === 'merge' ? secondAssetId : undefined,
        name: name.trim(),
        purpose,
        format,
        workspaceId: activeWorkspaceId !== 'all' ? activeWorkspaceId : undefined,
        projectId: projectId || undefined,
        outputId: outputId || undefined,
      };

      if (op === 'transform' || op === 'gif') {
        if (startSec > 0) body.startSec = startSec;
        if (durationSec) body.durationSec = Number(durationSec);
        if (op === 'transform') {
          if (enableResize) body.resize = { width: resizeW, height: resizeH };
          body.speed = speed;
          body.rotation = rotation;
          body.flipH = flipH;
          body.flipV = flipV;
          body.removeAudio = removeAudio;
          body.crf = crf;
        }
      } else if (op === 'frame') {
        body.frameTimestampSec = frameTimestampSec;
      } else if (op === 'transition') {
        body.transitionType = transitionType;
        body.transitionDurationSec = transitionDur;
      } else if (op === 'effects') {
        body.brightness = brightness;
        body.contrast = contrast;
        body.saturation = saturation;
        body.blur = blur;
        body.sharpen = sharpen;
        body.vignette = vignette;
        body.grayscale = grayscale;
        body.sepia = sepia;
        body.filmGrain = filmGrain;
        body.pixelate = pixelate;
      }

      const res = await fetch('/api/toolkit/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Processing failed');
      setCreatedAsset(json.data);
      onCreated();
    } catch (err: any) {
      setError(err?.name === 'AbortError' ? 'Processing cancelled.' : err?.message || 'Processing failed');
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl bg-[#121215] border border-white/[0.08] p-5 space-y-4 text-xs">
      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {createdAsset && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Rendered &ldquo;{createdAsset.name}&rdquo; to Asset Library (original preserved).
          </span>
          <Link href={`/assets/${createdAsset._id}`} className="text-white underline font-semibold">
            Open Asset →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[#a1a1aa] mb-1">Source Video Asset *</label>
          <select
            required
            value={sourceAssetId}
            onChange={(e) => {
              setSourceAssetId(e.target.value);
              const v = videoAssets.find((x) => x._id === e.target.value);
              if (v && !name) setName(`${v.name} (${mode})`);
            }}
            className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
          >
            <option value="">Select video from Asset Library...</option>
            {videoAssets.map((v) => (
              <option key={v._id} value={v._id}>
                {v.name} ({v.technicalMetadata?.resolution || 'Video'}, {formatDurationMs(v.durationMs)})
              </option>
            ))}
          </select>
        </div>

        {(mode === 'transitions' || (mode === 'video' && operation === 'merge')) && (
          <div>
            <label className="block text-[#a1a1aa] mb-1">Second Video Clip *</label>
            <select
              required
              value={secondAssetId}
              onChange={(e) => setSecondAssetId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            >
              <option value="">Select second clip...</option>
              {videoAssets.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.name} ({formatDurationMs(v.durationMs)})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-[#a1a1aa] mb-1">Output Asset Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Vertical Cut 9:16"
            className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
          />
        </div>
      </div>

      {selectedSource && (
        <div className="p-3 rounded-lg bg-[#0c0e13] border border-white/[0.08]">
          <video
            controls
            className="w-full max-h-56 bg-black rounded"
            src={`/api/assets/${selectedSource._id}/media`}
            style={
              mode === 'effects'
                ? {
                    filter: `brightness(${1 + brightness}) contrast(${contrast}) saturate(${saturation}) blur(${blur}px) ${grayscale ? 'grayscale(1)' : ''} ${sepia ? 'sepia(1)' : ''}`,
                  }
                : undefined
            }
          />
        </div>
      )}

      {mode === 'video' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'transform', label: 'Crop / Resize / Trim / Speed' },
              { id: 'gif', label: 'Video to GIF' },
              { id: 'frame', label: 'Extract Frame (JPG)' },
              { id: 'reverse', label: 'Reverse Video (≤30s)' },
              { id: 'merge', label: 'Merge 2 Clips' },
            ].map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => setOperation(op.id as any)}
                className={`px-3 py-1.5 rounded-lg border ${
                  operation === op.id
                    ? 'bg-[#8b5cf6]/20 border-[#8b5cf6] text-[#d0bcff]'
                    : 'bg-[#0c0e13] border-white/[0.08] text-zinc-300'
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>

          {operation === 'frame' ? (
            <div className="w-48">
              <label className="block text-[#a1a1aa] mb-1">Frame Timestamp (sec)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={frameTimestampSec}
                onChange={(e) => setFrameTimestampSec(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              />
            </div>
          ) : (operation === 'transform' || operation === 'gif') && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[#a1a1aa] mb-1">Start (sec)</label>
                <input type="number" min="0" step="0.1" value={startSec} onChange={(e) => setStartSec(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="block text-[#a1a1aa] mb-1">Duration (sec)</label>
                <input type="number" min="0.5" step="0.5" value={durationSec} onChange={(e) => setDurationSec(e.target.value)} placeholder="Full" className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white" />
              </div>
              {operation === 'transform' && (
                <>
                  <div>
                    <label className="block text-[#a1a1aa] mb-1">Speed ({speed}x)</label>
                    <input type="range" min="0.25" max="4" step="0.25" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-full" />
                  </div>
                  <div>
                    <label className="block text-[#a1a1aa] mb-1">Quality (CRF {crf})</label>
                    <input type="range" min="16" max="36" value={crf} onChange={(e) => setCrf(Number(e.target.value))} className="w-full" />
                  </div>
                </>
              )}
            </div>
          )}

          {operation === 'transform' && (
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-1.5 text-zinc-200">
                <input type="checkbox" checked={enableResize} onChange={(e) => setEnableResize(e.target.checked)} />
                Resize ({resizeW}×{resizeH})
              </label>
              {enableResize && (
                <div className="inline-flex items-center gap-1.5">
                  <input type="number" value={resizeW} onChange={(e) => setResizeW(Number(e.target.value))} className="w-20 px-2 py-1 rounded bg-[#0c0e13] border border-white/[0.1] text-white font-mono" />
                  <span>×</span>
                  <input type="number" value={resizeH} onChange={(e) => setResizeH(Number(e.target.value))} className="w-20 px-2 py-1 rounded bg-[#0c0e13] border border-white/[0.1] text-white font-mono" />
                </div>
              )}
              <select value={rotation} onChange={(e) => setRotation(Number(e.target.value) as any)} className="px-2 py-1 rounded bg-[#0c0e13] border border-white/[0.1] text-white">
                <option value={0}>Rotate 0°</option>
                <option value={90}>Rotate 90°</option>
                <option value={180}>Rotate 180°</option>
                <option value={270}>Rotate 270°</option>
              </select>
              <label className="inline-flex items-center gap-1"><input type="checkbox" checked={flipH} onChange={(e) => setFlipH(e.target.checked)} /> Flip H</label>
              <label className="inline-flex items-center gap-1"><input type="checkbox" checked={flipV} onChange={(e) => setFlipV(e.target.checked)} /> Flip V</label>
              <label className="inline-flex items-center gap-1"><input type="checkbox" checked={removeAudio} onChange={(e) => setRemoveAudio(e.target.checked)} /> Mute Audio</label>
            </div>
          )}
        </div>
      )}

      {mode === 'transitions' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[#a1a1aa] mb-1">Transition Effect</label>
            <select value={transitionType} onChange={(e) => setTransitionType(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white">
              <option value="fade">Fade</option>
              <option value="dissolve">Cross Dissolve</option>
              <option value="wipeleft">Wipe Left</option>
              <option value="wiperight">Wipe Right</option>
              <option value="slideleft">Slide Left</option>
              <option value="slideright">Slide Right</option>
              <option value="circleopen">Circle Open</option>
              <option value="radial">Radial</option>
            </select>
          </div>
          <div>
            <label className="block text-[#a1a1aa] mb-1">Duration ({transitionDur}s)</label>
            <input type="range" min="0.25" max="3" step="0.25" value={transitionDur} onChange={(e) => setTransitionDur(Number(e.target.value))} className="w-full" />
          </div>
        </div>
      )}

      {mode === 'effects' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[#a1a1aa] mb-1">Brightness ({brightness})</label>
              <input type="range" min="-0.4" max="0.4" step="0.05" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Contrast ({contrast})</label>
              <input type="range" min="0.5" max="2" step="0.1" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Saturation ({saturation})</label>
              <input type="range" min="0" max="2.5" step="0.1" value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Blur ({blur})</label>
              <input type="range" min="0" max="8" step="1" value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" />
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            {[
              { l: 'Sharpen', v: sharpen, s: setSharpen },
              { l: 'Vignette', v: vignette, s: setVignette },
              { l: 'Grayscale', v: grayscale, s: setGrayscale },
              { l: 'Sepia', v: sepia, s: setSepia },
              { l: 'Film Grain', v: filmGrain, s: setFilmGrain },
              { l: 'Pixelate', v: pixelate, s: setPixelate },
            ].map((fx) => (
              <label key={fx.l} className="inline-flex items-center gap-1.5 text-zinc-200">
                <input type="checkbox" checked={fx.v} onChange={(e) => fx.s(e.target.checked)} />
                {fx.l}
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Format, Purpose & Project Association */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-white/[0.06]">
        <div>
          <label className="block text-[#a1a1aa] mb-1">Format</label>
          <select value={format} onChange={(e) => setFormat(e.target.value as any)} className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white uppercase">
            <option value="mp4">MP4</option>
            <option value="webm">WebM</option>
            <option value="mov">MOV</option>
          </select>
        </div>
        <div>
          <label className="block text-[#a1a1aa] mb-1">Purpose</label>
          <select value={purpose} onChange={(e) => setPurpose(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white">
            {MOTION_PURPOSE_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[#a1a1aa] mb-1">Attach to Project</label>
          <select value={projectId} onChange={(e) => { setProjectId(e.target.value); setOutputId(''); }} className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white">
            <option value="">None (Reusable)</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
          </select>
        </div>
        {selectedProj?.outputs && selectedProj.outputs.length > 0 && (
          <div>
            <label className="block text-[#a1a1aa] mb-1">Target Output</label>
            <select value={outputId} onChange={(e) => setOutputId(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white">
              <option value="">Project-level only</option>
              {selectedProj.outputs.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={busy || !sourceAssetId}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold disabled:opacity-50"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : mode === 'transitions' ? <ArrowRightLeft className="w-3.5 h-3.5" /> : mode === 'effects' ? <Sparkles className="w-3.5 h-3.5" /> : <Scissors className="w-3.5 h-3.5" />}
          <span>{busy ? 'Rendering with FFmpeg...' : 'Render & Save to Asset Library'}</span>
        </button>
        {busy && (
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-red-500/15 text-red-300"
          >
            <Ban className="w-3.5 h-3.5" /> Cancel
          </button>
        )}
      </div>
    </form>
  );
}
