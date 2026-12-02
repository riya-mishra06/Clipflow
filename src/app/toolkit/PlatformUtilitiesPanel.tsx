'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Calculator, Volume2, Shield, Gauge, HardDrive, Film, Palette, Clock, Maximize2, Copy, Check } from 'lucide-react';
import { RESOLUTION_PRESETS } from './toolkitConstants';

interface PlatformUtilitiesPanelProps {
  onApplyDimensions?: (w: number, h: number) => void;
}

export default function PlatformUtilitiesPanel({ onApplyDimensions }: PlatformUtilitiesPanelProps) {
  // 1. Aspect Ratio Calculator
  const [srcW, setSrcW] = useState(1920);
  const [srcH, setSrcH] = useState(1080);
  const [targetRatio, setTargetRatio] = useState<'9:16' | '16:9' | '1:1' | '4:5'>('9:16');

  const ratioMap = { '9:16': 9 / 16, '16:9': 16 / 9, '1:1': 1, '4:5': 4 / 5 };
  const tr = ratioMap[targetRatio];
  const srcRatio = srcW / Math.max(1, srcH);
  const cropW = (srcRatio > tr ? Math.round(srcH * tr) : srcW) & ~1;
  const cropH = (srcRatio > tr ? srcH : Math.round(srcW / tr)) & ~1;
  const offsetX = Math.max(0, Math.round((srcW - cropW) / 2));
  const offsetY = Math.max(0, Math.round((srcH - cropH) / 2));

  // 2. Safe Zones
  const [safePlatform, setSafePlatform] = useState<'reels' | 'shorts' | 'tiktok' | 'youtube'>('reels');
  const [customBottomPct, setCustomBottomPct] = useState(22);

  // 3. Loudness LUFS
  const [currentLufs, setCurrentLufs] = useState(-18.5);
  const [targetLufs, setTargetLufs] = useState(-14.0);
  const lufsGain = (targetLufs - currentLufs).toFixed(1);

  // 4 & 5. Bitrate & File Size
  const [durSec, setDurSec] = useState(60);
  const [vBitrateMbps, setVBitrateMbps] = useState(8);
  const [aBitrateKbps, setABitrateKbps] = useState(192);
  const estSizeMb = (((vBitrateMbps * 1000 + aBitrateKbps) * durSec) / 8 / 1024).toFixed(1);

  // 6. Frame Rate
  const [fps, setFps] = useState(30);
  const frameMs = (1000 / Math.max(1, fps)).toFixed(2);
  const totalFrames = Math.round(durSec * fps);

  // 7. Color Picker
  const [hexColor, setHexColor] = useState('#8b5cf6');
  const [opacityPct, setOpacityPct] = useState(100);
  const [copiedColor, setCopiedColor] = useState(false);

  const hexToRgb = (hex: string) => {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2) || '00', 16);
    const g = parseInt(clean.slice(2, 4) || '00', 16);
    const b = parseInt(clean.slice(4, 6) || '00', 16);
    return { r, g, b };
  };
  const rgb = hexToRgb(hexColor);

  // 8. Timing
  const [sceneCount, setSceneCount] = useState(4);
  const [sceneDur, setSceneDur] = useState(3.5);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
      {/* 1. Aspect Ratio Calculator */}
      <div className="p-4 rounded-xl bg-[#0c0e13] border border-white/[0.08] space-y-3">
        <div className="font-bold text-white flex items-center gap-2">
          <Calculator className="w-4 h-4 text-[#8b5cf6]" /> Aspect Ratio Crop Calculator
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[#71717a] block mb-1">Src W</label>
            <input type="number" min="64" value={srcW} onChange={(e) => setSrcW(Number(e.target.value))} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" />
          </div>
          <div>
            <label className="text-[#71717a] block mb-1">Src H</label>
            <input type="number" min="64" value={srcH} onChange={(e) => setSrcH(Number(e.target.value))} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" />
          </div>
          <div>
            <label className="text-[#71717a] block mb-1">Target</label>
            <select value={targetRatio} onChange={(e) => setTargetRatio(e.target.value as any)} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white">
              <option value="9:16">9:16</option>
              <option value="16:9">16:9</option>
              <option value="1:1">1:1</option>
              <option value="4:5">4:5</option>
            </select>
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#121215] border border-white/[0.06] font-mono">
          <div className="text-emerald-400 font-bold text-sm">{cropW} × {cropH} px</div>
          <div className="text-[11px] text-[#71717a]">Even-aligned crop offset: X {offsetX}px, Y {offsetY}px</div>
        </div>
        {onApplyDimensions && (
          <button type="button" onClick={() => onApplyDimensions(cropW, cropH)} className="text-[#d0bcff] hover:underline">
            Pass to Video Tools →
          </button>
        )}
      </div>

      {/* 2. Platform Safe Zones */}
      <div className="p-4 rounded-xl bg-[#0c0e13] border border-white/[0.08] space-y-3">
        <div className="font-bold text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-sky-400" /> Platform Safe Zones (Guidance)
        </div>
        <div className="flex gap-2">
          <select value={safePlatform} onChange={(e) => setSafePlatform(e.target.value as any)} className="flex-1 px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white">
            <option value="reels">Instagram Reels / Stories</option>
            <option value="shorts">YouTube Shorts</option>
            <option value="tiktok">TikTok</option>
            <option value="youtube">YouTube 16:9</option>
          </select>
          <input type="number" min="5" max="40" value={customBottomPct} onChange={(e) => setCustomBottomPct(Number(e.target.value))} className="w-16 px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" title="Bottom UI margin %" />
        </div>
        <div className="relative h-28 rounded-lg bg-[#121215] border border-white/[0.08] overflow-hidden flex items-center justify-center">
          <div className="text-[11px] text-emerald-300 font-semibold z-10">Safe Content Area</div>
          <div className="absolute inset-x-0 top-0 h-5 bg-amber-500/15 border-b border-amber-500/30 text-[9px] text-amber-300 text-center">Header / Status</div>
          <div className="absolute inset-x-0 bottom-0 bg-red-500/15 border-t border-red-500/30 text-[9px] text-red-300 text-center flex items-center justify-center" style={{ height: `${customBottomPct}%` }}>
            Captions & UI ({customBottomPct}%)
          </div>
        </div>
      </div>

      {/* 3. Audio Loudness (LUFS) */}
      <div className="p-4 rounded-xl bg-[#0c0e13] border border-white/[0.08] space-y-3">
        <div className="font-bold text-white flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-emerald-400" /> Audio Loudness Estimator
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[#71717a] block mb-1">Measured LUFS</label>
            <input type="number" step="0.5" value={currentLufs} onChange={(e) => setCurrentLufs(Number(e.target.value))} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" />
          </div>
          <div>
            <label className="text-[#71717a] block mb-1">Target Preset</label>
            <select value={targetLufs} onChange={(e) => setTargetLufs(Number(e.target.value))} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white">
              <option value={-14}>Social (-14 LUFS)</option>
              <option value={-16}>Podcast (-16 LUFS)</option>
              <option value={-23}>Broadcast (-23 LUFS)</option>
            </select>
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#121215] border border-white/[0.06]">
          <div className="text-sm font-mono font-bold text-[#d0bcff]">
            Est. Gain: {Number(lufsGain) > 0 ? `+${lufsGain}` : lufsGain} dB
          </div>
          <div className="text-[11px] text-[#71717a]">Estimate only — use Audio Studio for true FFmpeg loudnorm.</div>
        </div>
        <Link href="/audio" className="inline-block text-[#d0bcff] hover:underline">
          Open Audio & Voiceover →
        </Link>
      </div>

      {/* 4 & 5. Bitrate & File Size Estimator */}
      <div className="p-4 rounded-xl bg-[#0c0e13] border border-white/[0.08] space-y-3">
        <div className="font-bold text-white flex items-center gap-2">
          <Gauge className="w-4 h-4 text-amber-400" /> Bitrate & File Size Estimator
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[#71717a] block mb-1">Sec</label>
            <input type="number" min="1" value={durSec} onChange={(e) => setDurSec(Number(e.target.value))} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" />
          </div>
          <div>
            <label className="text-[#71717a] block mb-1">Video Mbps</label>
            <input type="number" min="1" value={vBitrateMbps} onChange={(e) => setVBitrateMbps(Number(e.target.value))} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" />
          </div>
          <div>
            <label className="text-[#71717a] block mb-1">Audio kbps</label>
            <input type="number" min="64" value={aBitrateKbps} onChange={(e) => setABitrateKbps(Number(e.target.value))} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" />
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#121215] border border-white/[0.06] flex items-center justify-between">
          <span className="text-[#71717a] flex items-center gap-1"><HardDrive className="w-3.5 h-3.5" /> Approx. Size</span>
          <span className="font-mono font-bold text-white text-sm">~{estSizeMb} MB</span>
        </div>
      </div>

      {/* 6. Frame Rate & 8. Duration Timing */}
      <div className="p-4 rounded-xl bg-[#0c0e13] border border-white/[0.08] space-y-3">
        <div className="font-bold text-white flex items-center gap-2">
          <Film className="w-4 h-4 text-pink-400" /> Frame Rate & Scene Timing
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[#71717a] block mb-1">FPS</label>
            <select value={fps} onChange={(e) => setFps(Number(e.target.value))} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white">
              {[24, 25, 30, 50, 60].map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[#71717a] block mb-1">Scenes</label>
            <input type="number" min="1" value={sceneCount} onChange={(e) => setSceneCount(Number(e.target.value))} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" />
          </div>
          <div>
            <label className="text-[#71717a] block mb-1">Sec/Scene</label>
            <input type="number" min="0.5" step="0.5" value={sceneDur} onChange={(e) => setSceneDur(Number(e.target.value))} className="w-full px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" />
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#121215] border border-white/[0.06] space-y-1 font-mono text-[11px]">
          <div className="text-white">Frame step: {frameMs} ms · {totalFrames} frames / {durSec}s</div>
          <div className="text-[#d0bcff] flex items-center gap-1"><Clock className="w-3 h-3" /> Total sequence: {(sceneCount * sceneDur).toFixed(1)}s</div>
        </div>
      </div>

      {/* 7. Color Picker & 9. Resolution Presets */}
      <div className="p-4 rounded-xl bg-[#0c0e13] border border-white/[0.08] space-y-3">
        <div className="font-bold text-white flex items-center gap-2">
          <Palette className="w-4 h-4 text-[#d0bcff]" /> Color & Resolution Presets
        </div>
        <div className="flex items-center gap-2">
          <input type="color" value={hexColor} onChange={(e) => setHexColor(e.target.value)} className="w-9 h-8 rounded bg-transparent cursor-pointer" />
          <input type="text" value={hexColor} onChange={(e) => setHexColor(e.target.value)} className="w-24 px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" />
          <input type="number" min="0" max="100" value={opacityPct} onChange={(e) => setOpacityPct(Number(e.target.value))} className="w-14 px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white font-mono" title="Opacity %" />
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(`rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${(opacityPct / 100).toFixed(2)})`);
              setCopiedColor(true);
              setTimeout(() => setCopiedColor(false), 1500);
            }}
            className="p-1.5 rounded bg-white/[0.08] text-white"
            title="Copy RGBA"
          >
            {copiedColor ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {RESOLUTION_PRESETS.slice(0, 4).map((rp) => (
            <button
              key={rp.label}
              type="button"
              onClick={() => onApplyDimensions?.(rp.width, rp.height)}
              className="px-2 py-1 rounded bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6] text-[10px] text-zinc-200 inline-flex items-center gap-1"
            >
              <Maximize2 className="w-2.5 h-2.5 text-[#8b5cf6]" /> {rp.width}×{rp.height}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
