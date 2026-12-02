'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Mic,
  Volume2,
  Music,
  Sparkles,
  Scissors,
  Sliders,
  FileAudio,
  Captions,
  Languages,
  Wand2,
  Plus,
  Upload,
  Play,
  Pause,
  ExternalLink,
  Loader2,
  AlertCircle,
  Download,
} from 'lucide-react';
import {
  AudioAssetItem,
  StudioProjectItem,
  StudioWorkspaceItem,
  formatDurationMs,
} from './audioConstants';
import AudioStudioTools, { ActiveToolTab } from './AudioStudioTools';

interface AudioStats {
  totalAudioAssets: number;
  generatedVoiceovers: number;
  activeAudioProjects: number;
  processingJobs: number;
  audioExpensesUsd: number;
}

export default function AudioStudioPage() {
  const [audioAssets, setAudioAssets] = useState<AudioAssetItem[]>([]);
  const [videoAssets, setVideoAssets] = useState<Array<{ _id: string; name: string; durationMs?: number }>>([]);
  const [textAssets, setTextAssets] = useState<Array<{ _id: string; name: string; textContent?: string }>>([]);
  const [workspaces, setWorkspaces] = useState<StudioWorkspaceItem[]>([]);
  const [projects, setProjects] = useState<StudioProjectItem[]>([]);
  const [stats, setStats] = useState<AudioStats>({
    totalAudioAssets: 0,
    generatedVoiceovers: 0,
    activeAudioProjects: 0,
    processingJobs: 0,
    audioExpensesUsd: 0,
  });
  const [providers, setProviders] = useState({
    geminiConfigured: false,
    openaiConfigured: false,
    elevenlabsConfigured: false,
    localWhisperAvailable: true,
    ffmpegAvailable: true,
  });

  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('clipflow_active_workspace_id') || 'all';
    }
    return 'all';
  });
  const [activeTool, setActiveTool] = useState<ActiveToolTab>('record');
  const [purposeFilter, setPurposeFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const loadAudioStudio = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = activeWorkspaceId && activeWorkspaceId !== 'all' ? `?workspaceId=${encodeURIComponent(activeWorkspaceId)}` : '';
      const res = await fetch(`/api/audio${q}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load Audio Studio');
      setAudioAssets(json.data?.audioAssets || []);
      setVideoAssets(json.data?.videoAssets || []);
      setTextAssets(json.data?.textAssets || []);
      setWorkspaces(json.data?.workspaces || []);
      setProjects(json.data?.projects || []);
      if (json.stats) setStats(json.stats);
      if (json.providers) setProviders(json.providers);
    } catch (err: any) {
      setError(err?.message || 'Unable to load Audio Studio');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadAudioStudio();
    });
    return () => {
      cancelled = true;
    };
  }, [loadAudioStudio]);

  const workspaceMap = useMemo(() => {
    const m = new Map<string, StudioWorkspaceItem>();
    for (const w of workspaces) m.set(w._id, w);
    return m;
  }, [workspaces]);

  const projectMap = useMemo(() => {
    const m = new Map<string, StudioProjectItem>();
    for (const p of projects) m.set(p._id, p);
    return m;
  }, [projects]);

  const togglePlay = (asset: AudioAssetItem) => {
    if (!asset.objectKey) return;
    if (playingId === asset._id) {
      audioElRef.current?.pause();
      setPlayingId(null);
      return;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    const el = new Audio(`/api/assets/${asset._id}/media`);
    el.onended = () => setPlayingId(null);
    el.play().catch(() => setPlayingId(null));
    audioElRef.current = el;
    setPlayingId(asset._id);
  };

  const filteredRecentAudio = useMemo(() => {
    if (purposeFilter === 'all') return audioAssets;
    if (purposeFilter === 'voiceovers') {
      return audioAssets.filter(
        (a) => a.purpose === 'Main Narration' || a.purpose === 'Opening Hook' || a.sourceType === 'ai_generation'
      );
    }
    if (purposeFilter === 'linked') {
      return audioAssets.filter((a) => (a.attachedProjectIds?.length || 0) > 0);
    }
    return audioAssets;
  }, [audioAssets, purposeFilter]);

  const toolCards: Array<{ id: ActiveToolTab; label: string; desc: string; icon: React.ReactNode }> = [
    { id: 'voiceover', label: 'AI Voiceover', desc: 'Script & speech preview', icon: <Sparkles className="w-4 h-4 text-[#d0bcff]" /> },
    { id: 'record', label: 'Voice Recording', desc: 'Browser mic capture', icon: <Mic className="w-4 h-4 text-red-400" /> },
    { id: 'cloning', label: 'Voice Cloning', desc: 'Provider & consent status', icon: <Volume2 className="w-4 h-4 text-amber-400" /> },
    { id: 'music', label: 'Background Music', desc: 'Workspace music library', icon: <Music className="w-4 h-4 text-emerald-400" /> },
    { id: 'sfx', label: 'Sound Effects', desc: 'Transitions & UI SFX', icon: <Wand2 className="w-4 h-4 text-sky-400" /> },
    { id: 'editor', label: 'Audio Editor & Mixer', desc: 'Trim, mix, fade & export', icon: <Sliders className="w-4 h-4 text-[#8b5cf6]" /> },
    { id: 'extract', label: 'Audio Extraction', desc: 'FFmpeg video to audio', icon: <FileAudio className="w-4 h-4 text-indigo-400" /> },
    { id: 'transcribe', label: 'Transcription', desc: 'Local Whisper + SRT/VTT', icon: <Captions className="w-4 h-4 text-cyan-400" /> },
    { id: 'dubbing', label: 'Dubbing & Translation', desc: 'Gemini script translation', icon: <Languages className="w-4 h-4 text-pink-400" /> },
    { id: 'enhance', label: 'Audio Enhancement', desc: 'Denoise, EQ & normalize', icon: <Scissors className="w-4 h-4 text-teal-400" /> },
  ];

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-headline">
              Audio & Voiceover
            </h1>
            <p className="text-xs text-[#a1a1aa] mt-1">
              Create, record, extract, enhance, mix, transcribe, and manage production audio.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              value={activeWorkspaceId}
              onChange={(e) => {
                const next = e.target.value;
                setActiveWorkspaceId(next);
                if (typeof window !== 'undefined' && next !== 'all') {
                  localStorage.setItem('clipflow_active_workspace_id', next);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-[#121215] border border-white/[0.08] text-xs text-white"
            >
              <option value="all">All Workspaces</option>
              {workspaces.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.name}
                </option>
              ))}
            </select>

            <Link
              href="/assets/upload"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#121215] border border-white/[0.08] hover:border-white/[0.2] text-xs font-semibold text-white"
            >
              <Upload className="w-3.5 h-3.5" /> Import Audio
            </Link>

            <button
              type="button"
              onClick={() => setActiveTool('record')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Create Audio
            </button>
          </div>
        </div>

        {/* 5 Overview KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => setPurposeFilter('all')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Total Audio</div>
            <div className="text-xl font-bold text-white font-mono mt-1">{stats.totalAudioAssets}</div>
          </button>

          <button
            type="button"
            onClick={() => setPurposeFilter('voiceovers')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Voiceovers</div>
            <div className="text-xl font-bold text-[#d0bcff] font-mono mt-1">{stats.generatedVoiceovers}</div>
          </button>

          <button
            type="button"
            onClick={() => setPurposeFilter('linked')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Audio Projects</div>
            <div className="text-xl font-bold text-white font-mono mt-1">{stats.activeAudioProjects}</div>
          </button>

          <div className="p-3.5 rounded-xl bg-[#121215] border border-white/[0.08]">
            <div className="text-[11px] text-[#71717a] uppercase">Processing Jobs</div>
            <div className="text-xl font-bold text-amber-300 font-mono mt-1">{stats.processingJobs}</div>
          </div>

          <Link
            href="/earnings"
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">AI Expenses</div>
            <div className="text-xl font-bold text-emerald-400 font-mono mt-1">
              ${stats.audioExpensesUsd.toFixed(4)}
            </div>
          </Link>
        </div>

        {/* 10 Audio Production Tool Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {toolCards.map((tc) => (
            <button
              key={tc.id}
              type="button"
              onClick={() => setActiveTool(tc.id)}
              className={`p-3 rounded-xl border text-left transition-colors ${
                activeTool === tc.id
                  ? 'bg-[#8b5cf6]/15 border-[#8b5cf6] text-white'
                  : 'bg-[#121215] border-white/[0.08] text-[#a1a1aa] hover:text-white hover:border-white/[0.2]'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-xs text-white">
                {tc.icon}
                <span className="truncate">{tc.label}</span>
              </div>
              <div className="text-[11px] text-[#71717a] mt-1 truncate">{tc.desc}</div>
            </button>
          ))}
        </div>

        {/* Active Production Workbench */}
        <AudioStudioTools
          activeTab={activeTool}
          audioAssets={audioAssets}
          videoAssets={videoAssets}
          textAssets={textAssets}
          workspaces={workspaces}
          projects={projects}
          activeWorkspaceId={activeWorkspaceId}
          providers={providers}
          onRefresh={loadAudioStudio}
        />

        {/* Recent Audio Table */}
        <div className="rounded-xl bg-[#121215] border border-white/[0.08] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Recent Production Audio</h2>
            <Link href="/assets" className="text-xs text-[#d0bcff] hover:underline flex items-center gap-1">
              Open Asset Library <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          {loading ? (
            <div className="p-8 flex items-center justify-center gap-2 text-xs text-[#71717a]">
              <Loader2 className="w-4 h-4 animate-spin text-[#8b5cf6]" /> Loading audio assets...
            </div>
          ) : error ? (
            <div className="p-6 text-center space-y-2 text-xs">
              <AlertCircle className="w-6 h-6 text-red-400 mx-auto" />
              <div className="text-white">{error}</div>
              <button
                type="button"
                onClick={loadAudioStudio}
                className="px-3 py-1.5 rounded bg-white/[0.08] text-white"
              >
                Retry
              </button>
            </div>
          ) : filteredRecentAudio.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#71717a]">
              No audio assets in this view yet. Record audio above, extract from a video, or import an audio file.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.06] text-[10px] uppercase text-[#71717a]">
                  <tr>
                    <th className="p-3">Audio</th>
                    <th className="p-3">Purpose</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Workspace</th>
                    <th className="p-3">Linked Project</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredRecentAudio.map((a) => {
                    const ws = a.workspaceId ? workspaceMap.get(a.workspaceId) : null;
                    const firstProjId = a.attachedProjectIds?.[0];
                    const proj = firstProjId ? projectMap.get(String(firstProjId)) : null;
                    return (
                      <tr key={a._id} className="hover:bg-white/[0.02]">
                        <td className="p-3">
                          <div className="flex items-center gap-2.5">
                            {a.objectKey ? (
                              <button
                                type="button"
                                onClick={() => togglePlay(a)}
                                className="p-1.5 rounded-full bg-[#8b5cf6]/20 text-[#d0bcff] hover:bg-[#8b5cf6]/30"
                              >
                                {playingId === a._id ? (
                                  <Pause className="w-3.5 h-3.5" />
                                ) : (
                                  <Play className="w-3.5 h-3.5" />
                                )}
                              </button>
                            ) : (
                              <Volume2 className="w-4 h-4 text-[#71717a]" />
                            )}
                            <Link href={`/assets/${a._id}`} className="font-semibold text-white hover:text-[#d0bcff]">
                              {a.name}
                            </Link>
                          </div>
                        </td>
                        <td className="p-3 text-[#d0bcff]">{a.purpose || 'Reusable Resource'}</td>
                        <td className="p-3 font-mono text-zinc-300">{formatDurationMs(a.durationMs)}</td>
                        <td className="p-3">
                          {ws ? (
                            <Link href={`/workspaces/${ws._id}`} className="text-zinc-300 hover:underline">
                              {ws.name}
                            </Link>
                          ) : (
                            <span className="text-[#71717a]">Global</span>
                          )}
                        </td>
                        <td className="p-3">
                          {proj ? (
                            <Link href={`/projects/${proj._id}`} className="text-[#d0bcff] hover:underline">
                              {proj.title}
                            </Link>
                          ) : (
                            <span className="text-[#71717a]">Unlinked</span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-2.5">
                            <Link href={`/assets/${a._id}`} className="text-[#d0bcff] hover:underline">
                              Detail
                            </Link>
                            {a.objectKey && (
                              <a
                                href={`/api/assets/${a._id}/media?download=1`}
                                className="text-zinc-300 hover:text-white"
                                title="Download Audio"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
