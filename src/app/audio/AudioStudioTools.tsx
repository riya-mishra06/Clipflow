'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Play,
  Square,
  Scissors,
  Sliders,
  Sparkles,
  FileAudio,
  Languages,
  Captions,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Plus,
  Copy,
  ShieldAlert,
} from 'lucide-react';
import {
  AUDIO_EXPORT_FORMATS,
  AUDIO_LANGUAGES,
  AUDIO_PURPOSE_OPTIONS,
  AudioAssetItem,
  AudioFormatOption,
  StudioProjectItem,
  StudioWorkspaceItem,
  formatDurationMs,
} from './audioConstants';
import VoiceRecorderPanel from './VoiceRecorderPanel';

export type ActiveToolTab =
  | 'voiceover'
  | 'record'
  | 'cloning'
  | 'music'
  | 'sfx'
  | 'editor'
  | 'extract'
  | 'transcribe'
  | 'dubbing'
  | 'enhance';

interface AudioStudioToolsProps {
  activeTab: ActiveToolTab;
  audioAssets: AudioAssetItem[];
  videoAssets: Array<{ _id: string; name: string; durationMs?: number }>;
  textAssets: Array<{ _id: string; name: string; textContent?: string }>;
  workspaces: StudioWorkspaceItem[];
  projects: StudioProjectItem[];
  activeWorkspaceId: string;
  providers: {
    geminiConfigured: boolean;
    openaiConfigured: boolean;
    elevenlabsConfigured: boolean;
    localWhisperAvailable: boolean;
    ffmpegAvailable: boolean;
  };
  onRefresh: () => void;
}

export default function AudioStudioTools({
  activeTab,
  audioAssets,
  videoAssets,
  textAssets,
  workspaces,
  projects,
  activeWorkspaceId,
  providers,
  onRefresh,
}: AudioStudioToolsProps) {
  const localAudioAssets = audioAssets.filter((a) => Boolean(a.objectKey));

  // Shared status
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [createdAssetId, setCreatedAssetId] = useState<string | null>(null);

  // Voiceover Preview (Web Speech API)
  const [scriptText, setScriptText] = useState('');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState('');
  const [speechRate, setSpeechRate] = useState(1);
  const [speechPitch, setSpeechPitch] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Editor / Enhance / Export state
  const [selectedAudioId, setSelectedAudioId] = useState('');
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);
  const [loadingWave, setLoadingWave] = useState(false);
  const [outName, setOutName] = useState('');
  const [outFormat, setOutFormat] = useState<AudioFormatOption>('mp3');
  const [outPurpose, setOutPurpose] = useState('Main Narration');
  const [outProjectId, setOutProjectId] = useState('');
  const [trimStartSec, setTrimStartSec] = useState(0);
  const [trimDurationSec, setTrimDurationSec] = useState<string>('');
  const [volume, setVolume] = useState(1);
  const [fadeInSec, setFadeInSec] = useState(0);
  const [fadeOutSec, setFadeOutSec] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [bitrateKbps, setBitrateKbps] = useState(192);
  const sampleRate = 44100;
  const [noiseReduction, setNoiseReduction] = useState(false);
  const [normalize, setNormalize] = useState(false);
  const [silenceRemoval, setSilenceRemoval] = useState(false);
  const [compression, setCompression] = useState(false);
  const [echoReduction, setEchoReduction] = useState(false);
  const [eqPreset, setEqPreset] = useState<'none' | 'voice_clarity' | 'warm' | 'bright'>('none');

  // Extraction state
  const [extractVideoId, setExtractVideoId] = useState('');
  const [extractName, setExtractName] = useState('');
  const [extractFormat, setExtractFormat] = useState<AudioFormatOption>('mp3');
  const [extractStartSec, setExtractStartSec] = useState(0);
  const [extractDurationSec, setExtractDurationSec] = useState('');

  // Mixer state
  const [mixTracks, setMixTracks] = useState<
    Array<{ assetId: string; volume: number; delayMs: number; isVoiceover: boolean }>
  >([]);
  const [mixName, setMixName] = useState('Final Audio Mix');
  const [mixDucking, setMixDucking] = useState(true);
  const [mixNormalize, setMixNormalize] = useState(true);

  // Transcription & Translation state
  const [transcribeAssetId, setTranscribeAssetId] = useState('');
  const [transcriptResult, setTranscriptResult] = useState<{
    language: string;
    text: string;
    srt: string;
    vtt: string;
    segments: Array<{ id: number; start: number; end: number; text: string }>;
  } | null>(null);
  const [targetLang, setTargetLang] = useState('Hindi');
  const [translatedText, setTranslatedText] = useState('');
  const [translationNotes, setTranslationNotes] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      if (!selectedAudioId) {
        setWaveformPeaks([]);
        return;
      }
      setLoadingWave(true);
      try {
        const res = await fetch(`/api/audio/waveform?assetId=${encodeURIComponent(selectedAudioId)}`);
        const json = await res.json();
        if (!cancelled && res.ok && json.data?.peaks) {
          setWaveformPeaks(json.data.peaks);
        }
      } catch {
        if (!cancelled) setWaveformPeaks([]);
      } finally {
        if (!cancelled) setLoadingWave(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedAudioId]);

  const handleSpeechPreview = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !scriptText.trim()) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(scriptText);
    const chosen = voices.find((v) => v.voiceURI === selectedVoiceUri);
    if (chosen) utter.voice = chosen;
    utter.rate = speechRate;
    utter.pitch = speechPitch;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const stopSpeechPreview = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const handleExtractAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extractVideoId || !extractName.trim()) return;
    setBusy(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/audio/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceAssetId: extractVideoId,
          name: extractName.trim(),
          format: extractFormat,
          startSec: extractStartSec > 0 ? extractStartSec : undefined,
          durationSec: extractDurationSec ? Number(extractDurationSec) : undefined,
          workspaceId: activeWorkspaceId !== 'all' ? activeWorkspaceId : undefined,
          projectId: outProjectId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Extraction failed');
      setCreatedAssetId(json.data._id);
      setSuccessMsg(`Extracted "${json.data.name}" and saved to Asset Library.`);
      onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Failed to extract audio');
    } finally {
      setBusy(false);
    }
  };

  const handleTransformAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAudioId || !outName.trim()) return;
    setBusy(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/audio/transform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceAssetId: selectedAudioId,
          name: outName.trim(),
          format: outFormat,
          purpose: outPurpose,
          startSec: trimStartSec > 0 ? trimStartSec : undefined,
          durationSec: trimDurationSec ? Number(trimDurationSec) : undefined,
          volume,
          fadeInSec,
          fadeOutSec,
          speed,
          noiseReduction,
          normalize,
          silenceRemoval,
          compression,
          echoReduction,
          eqPreset,
          bitrateKbps,
          sampleRate,
          workspaceId: activeWorkspaceId !== 'all' ? activeWorkspaceId : undefined,
          projectId: outProjectId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Processing failed');
      setCreatedAssetId(json.data._id);
      setSuccessMsg(`Saved processed audio "${json.data.name}" (original file preserved).`);
      onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Failed to process audio');
    } finally {
      setBusy(false);
    }
  };

  const handleRenderMix = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mixTracks.length === 0 || !mixName.trim()) return;
    setBusy(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/audio/mix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: mixName.trim(),
          format: outFormat,
          duckBackground: mixDucking,
          normalize: mixNormalize,
          tracks: mixTracks,
          workspaceId: activeWorkspaceId !== 'all' ? activeWorkspaceId : undefined,
          projectId: outProjectId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Mix render failed');
      setCreatedAssetId(json.data._id);
      setSuccessMsg(`Rendered multitrack mix "${json.data.name}" to Asset Library.`);
      onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Failed to render mix');
    } finally {
      setBusy(false);
    }
  };

  const handleTranscribe = async (saveToLibrary = false, saveFormat: 'srt' | 'vtt' | 'txt' = 'srt') => {
    if (!transcribeAssetId) return;
    setBusy(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/audio/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assetId: transcribeAssetId,
          model: 'base',
          saveToLibrary,
          saveFormat,
          projectId: outProjectId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Transcription failed');
      setTranscriptResult(json.data);
      if (json.data.text && !scriptText) setScriptText(json.data.text);
      if (json.data.savedAsset) {
        setCreatedAssetId(json.data.savedAsset._id);
        setSuccessMsg(`Saved ${saveFormat.toUpperCase()} transcript to Asset Library.`);
        onRefresh();
      }
    } catch (err: any) {
      setError(err?.message || 'Transcription failed');
    } finally {
      setBusy(false);
    }
  };

  const handleTranslate = async () => {
    if (!scriptText.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/audio/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: scriptText, targetLanguage: targetLang }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Translation failed');
      setTranslatedText(json.data.translatedText || '');
      setTranslationNotes(json.data.notes || '');
    } catch (err: any) {
      setError(err?.message || 'Translation failed');
    } finally {
      setBusy(false);
    }
  };

  const selectedAudio = localAudioAssets.find((a) => a._id === selectedAudioId);

  return (
    <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-5 space-y-4">
      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMsg}
          </span>
          {createdAssetId && (
            <Link href={`/assets/${createdAssetId}`} className="text-white underline font-semibold shrink-0">
              Open in Asset Library
            </Link>
          )}
        </div>
      )}

      {/* 1. AI VOICEOVER */}
      {activeTab === 'voiceover' && (
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" />
              Neural TTS Provider Not Configured — Live Browser Preview Only
            </div>
            <p className="text-[11px] text-amber-100/80">
              Server-side downloadable AI voice generation requires `ELEVENLABS_API_KEY` or `OPENAI_API_KEY` (or an
              approved local TTS engine such as Piper / Kokoro / Edge TTS). Browser `SpeechSynthesis` below provides
              live script preview only and does not generate a downloadable audio file.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#a1a1aa] mb-1">Import Script from Project</label>
              <select
                onChange={(e) => {
                  const p = projects.find((x) => x._id === e.target.value);
                  if (p?.script || p?.notes) setScriptText(p.script || p.notes || '');
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                <option value="">Choose a project script...</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Import Saved Text Asset</label>
              <select
                onChange={(e) => {
                  const t = textAssets.find((x) => x._id === e.target.value);
                  if (t?.textContent) setScriptText(t.textContent);
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                <option value="">Choose a text asset...</option>
                {textAssets.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[#a1a1aa]">Voiceover Script</label>
              <Link href="/ai-assistant" className="text-[#d0bcff] hover:underline flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Generate with AI Assistant
              </Link>
            </div>
            <textarea
              rows={5}
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
              placeholder="Enter or import your script for voiceover preview..."
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[#a1a1aa] mb-1">Browser Voice</label>
              <select
                value={selectedVoiceUri}
                onChange={(e) => setSelectedVoiceUri(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                <option value="">System Default Voice</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Speed ({speechRate}x)</label>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Pitch ({speechPitch})</label>
              <input
                type="range"
                min="0.5"
                max="1.5"
                step="0.1"
                value={speechPitch}
                onChange={(e) => setSpeechPitch(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSpeechPreview}
              disabled={!scriptText.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" /> Preview Script (Browser Speech)
            </button>
            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeechPreview}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.08] text-white"
              >
                <Square className="w-3.5 h-3.5" /> Stop
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. VOICE RECORDING */}
      {activeTab === 'record' && (
        <VoiceRecorderPanel
          workspaces={workspaces}
          projects={projects}
          activeWorkspaceId={activeWorkspaceId}
          onSaved={(id) => {
            setCreatedAssetId(id);
            setSuccessMsg('Voice recording saved to Asset Library.');
            onRefresh();
          }}
        />
      )}

      {/* 3. VOICE CLONING */}
      {activeTab === 'cloning' && (
        <div className="p-5 rounded-xl bg-[#0c0e13] border border-amber-500/30 space-y-2 text-xs">
          <div className="font-bold text-amber-300 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" />
            Authorized Voice Cloning Requires Provider Configuration
          </div>
          <p className="text-[#a1a1aa]">
            Voice cloning requires an authorized provider such as ElevenLabs (`ELEVENLABS_API_KEY`) or a locally hosted
            voice cloning model (e.g., Coqui XTTS-v2) along with explicit voice-owner consent verification. No cloning
            provider is configured in this environment.
          </p>
        </div>
      )}

      {/* 4. BACKGROUND MUSIC & 5. SOUND EFFECTS */}
      {(activeTab === 'music' || activeTab === 'sfx') && (
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <p className="text-[#a1a1aa]">
              Showing {activeTab === 'music' ? 'Background Music' : 'Sound Effects / Transitions'} from your Asset
              Library (no duplicate storage).
            </p>
            <Link
              href="/assets/upload"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#6366f1] text-white font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Upload Track
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {audioAssets
              .filter((a) =>
                activeTab === 'music'
                  ? a.purpose === 'Background Music' || a.tags?.includes('music')
                  : a.purpose === 'Transition Effect' || a.tags?.includes('sfx')
              )
              .map((item) => (
                <div
                  key={item._id}
                  className="p-3 rounded-lg bg-[#0c0e13] border border-white/[0.08] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <Link href={`/assets/${item._id}`} className="font-semibold text-white hover:text-[#d0bcff]">
                      {item.name}
                    </Link>
                    <span className="font-mono text-[#71717a]">{formatDurationMs(item.durationMs)}</span>
                  </div>
                  {item.objectKey && (
                    <audio controls className="w-full h-8" src={`/api/assets/${item._id}/media`} />
                  )}
                  <div className="flex items-center justify-between text-[11px] text-[#71717a]">
                    <span>Rights: {(item.usageRights?.status || 'unknown').replace('_', ' ')}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setMixTracks((p) => [
                          ...p,
                          { assetId: item._id, volume: 0.5, delayMs: 0, isVoiceover: false },
                        ]);
                        setSuccessMsg(`Added "${item.name}" to Multitrack Mixer.`);
                      }}
                      className="text-[#d0bcff] hover:underline"
                    >
                      + Add to Mixer
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* 6. AUDIO EDITOR & ENHANCEMENT & EXPORT */}
      {(activeTab === 'editor' || activeTab === 'enhance') && (
        <form onSubmit={handleTransformAudio} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#a1a1aa] mb-1">Source Audio Asset *</label>
              <select
                required
                value={selectedAudioId}
                onChange={(e) => {
                  setSelectedAudioId(e.target.value);
                  const found = localAudioAssets.find((a) => a._id === e.target.value);
                  if (found && !outName) setOutName(`${found.name} (Edited)`);
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                <option value="">Select stored audio...</option>
                {localAudioAssets.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name} ({formatDurationMs(a.durationMs)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Output Asset Name *</label>
              <input
                type="text"
                required
                value={outName}
                onChange={(e) => setOutName(e.target.value)}
                placeholder="e.g. Narration Mastered"
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              />
            </div>
          </div>

          {selectedAudio && (
            <div className="p-3 rounded-lg bg-[#0c0e13] border border-white/[0.08] space-y-2">
              <audio controls className="w-full" src={`/api/assets/${selectedAudio._id}/media`} />
              {loadingWave ? (
                <div className="text-[11px] text-[#71717a] flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin" /> Computing real FFmpeg waveform peaks...
                </div>
              ) : waveformPeaks.length > 0 ? (
                <div className="h-14 flex items-end gap-0.5 pt-2" title="Real FFmpeg PCM waveform peaks">
                  {waveformPeaks.map((pk, idx) => (
                    <div
                      key={idx}
                      className="flex-1 bg-[#8b5cf6]/80 rounded-t"
                      style={{ height: `${Math.max(6, Math.round(pk * 100))}%` }}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          )}

          {/* Trim, Fade, Speed & Export Controls */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[#a1a1aa] mb-1">Trim Start (sec)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={trimStartSec}
                onChange={(e) => setTrimStartSec(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Duration (sec, opt)</label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={trimDurationSec}
                onChange={(e) => setTrimDurationSec(e.target.value)}
                placeholder="Full length"
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Volume ({Math.round(volume * 100)}%)</label>
              <input
                type="range"
                min="0.1"
                max="2.5"
                step="0.1"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Speed ({speed}x)</label>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[#a1a1aa] mb-1">Fade In (sec)</label>
              <input
                type="number"
                min="0"
                max="15"
                step="0.5"
                value={fadeInSec}
                onChange={(e) => setFadeInSec(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Fade Out (sec)</label>
              <input
                type="number"
                min="0"
                max="15"
                step="0.5"
                value={fadeOutSec}
                onChange={(e) => setFadeOutSec(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Export Format</label>
              <select
                value={outFormat}
                onChange={(e) => setOutFormat(e.target.value as AudioFormatOption)}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white uppercase"
              >
                {AUDIO_EXPORT_FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">EQ Preset</label>
              <select
                value={eqPreset}
                onChange={(e) => setEqPreset(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                <option value="none">None</option>
                <option value="voice_clarity">Voice Clarity</option>
                <option value="warm">Warm</option>
                <option value="bright">Bright</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            {[
              { label: 'Noise Reduction', val: noiseReduction, set: setNoiseReduction },
              { label: 'Loudness Normalize', val: normalize, set: setNormalize },
              { label: 'Silence Removal', val: silenceRemoval, set: setSilenceRemoval },
              { label: 'Compression', val: compression, set: setCompression },
              { label: 'Echo Reduction', val: echoReduction, set: setEchoReduction },
            ].map((opt) => (
              <label key={opt.label} className="inline-flex items-center gap-1.5 text-zinc-200">
                <input
                  type="checkbox"
                  checked={opt.val}
                  onChange={(e) => opt.set(e.target.checked)}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[#a1a1aa] mb-1">Purpose</label>
              <select
                value={outPurpose}
                onChange={(e) => setOutPurpose(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                {AUDIO_PURPOSE_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Bitrate (kbps)</label>
              <select
                value={bitrateKbps}
                onChange={(e) => setBitrateKbps(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                {[96, 128, 192, 256, 320].map((b) => (
                  <option key={b} value={b}>
                    {b} kbps
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Attach to Project (Optional)</label>
              <select
                value={outProjectId}
                onChange={(e) => setOutProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                <option value="">None (Reusable)</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || !selectedAudioId}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Scissors className="w-3.5 h-3.5" />}
            <span>{busy ? 'Processing with FFmpeg...' : 'Render & Save to Asset Library'}</span>
          </button>

          {/* Multitrack Mixer Section */}
          <div className="pt-4 border-t border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[#8b5cf6]" /> Multitrack Audio Mixer
              </h3>
              <button
                type="button"
                onClick={() =>
                  localAudioAssets[0] &&
                  setMixTracks((p) => [
                    ...p,
                    { assetId: localAudioAssets[0]._id, volume: 1, delayMs: 0, isVoiceover: p.length === 0 },
                  ])
                }
                disabled={localAudioAssets.length === 0}
                className="px-2.5 py-1 rounded bg-white/[0.08] text-white"
              >
                + Add Track
              </button>
            </div>

            {mixTracks.map((tr, idx) => (
              <div key={idx} className="p-2.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                <select
                  value={tr.assetId}
                  onChange={(e) =>
                    setMixTracks((p) => p.map((x, i) => (i === idx ? { ...x, assetId: e.target.value } : x)))
                  }
                  className="px-2 py-1.5 rounded bg-[#121215] border border-white/[0.1] text-white"
                >
                  {localAudioAssets.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <span className="text-[#71717a]">Vol</span>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={tr.volume}
                    onChange={(e) =>
                      setMixTracks((p) =>
                        p.map((x, i) => (i === idx ? { ...x, volume: Number(e.target.value) } : x))
                      )
                    }
                  />
                </div>
                <label className="flex items-center gap-1.5 text-zinc-300">
                  <input
                    type="checkbox"
                    checked={tr.isVoiceover}
                    onChange={(e) =>
                      setMixTracks((p) =>
                        p.map((x, i) => (i === idx ? { ...x, isVoiceover: e.target.checked } : x))
                      )
                    }
                  />
                  Voiceover Track
                </label>
                <button
                  type="button"
                  onClick={() => setMixTracks((p) => p.filter((_, i) => i !== idx))}
                  className="text-red-400 hover:underline justify-self-end"
                >
                  Remove
                </button>
              </div>
            ))}

            {mixTracks.length > 0 && (
              <div className="flex items-center gap-3 flex-wrap">
                <input
                  type="text"
                  value={mixName}
                  onChange={(e) => setMixName(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                />
                <label className="inline-flex items-center gap-1.5 text-zinc-300">
                  <input
                    type="checkbox"
                    checked={mixDucking}
                    onChange={(e) => setMixDucking(e.target.checked)}
                  />
                  Auto-Duck Music
                </label>
                <label className="inline-flex items-center gap-1.5 text-zinc-300">
                  <input
                    type="checkbox"
                    checked={mixNormalize}
                    onChange={(e) => setMixNormalize(e.target.checked)}
                  />
                  Normalize Mix
                </label>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRenderMix}
                  className="px-4 py-1.5 rounded-lg bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-semibold"
                >
                  Render Mix
                </button>
              </div>
            )}
          </div>
        </form>
      )}

      {/* 7. AUDIO EXTRACTION */}
      {activeTab === 'extract' && (
        <form onSubmit={handleExtractAudio} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#a1a1aa] mb-1">Authorized Video Asset *</label>
              <select
                required
                value={extractVideoId}
                onChange={(e) => {
                  setExtractVideoId(e.target.value);
                  const v = videoAssets.find((x) => x._id === e.target.value);
                  if (v && !extractName) setExtractName(`${v.name} (Audio)`);
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                <option value="">Select video from Asset Library...</option>
                {videoAssets.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name} ({formatDurationMs(v.durationMs)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Output Audio Name *</label>
              <input
                type="text"
                required
                value={extractName}
                onChange={(e) => setExtractName(e.target.value)}
                placeholder="e.g. Extracted Gameplay Audio"
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Output Format</label>
              <select
                value={extractFormat}
                onChange={(e) => setExtractFormat(e.target.value as AudioFormatOption)}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white uppercase"
              >
                {AUDIO_EXPORT_FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[#a1a1aa] mb-1">Start (sec)</label>
                <input
                  type="number"
                  min="0"
                  value={extractStartSec}
                  onChange={(e) => setExtractStartSec(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                />
              </div>
              <div>
                <label className="block text-[#a1a1aa] mb-1">Duration (sec)</label>
                <input
                  type="number"
                  min="1"
                  value={extractDurationSec}
                  onChange={(e) => setExtractDurationSec(e.target.value)}
                  placeholder="Full"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || !extractVideoId}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileAudio className="w-3.5 h-3.5" />}
            <span>{busy ? 'Extracting with FFmpeg...' : 'Extract Audio to Asset Library'}</span>
          </button>
        </form>
      )}

      {/* 8. TRANSCRIPTION & 9. DUBBING / TRANSLATION */}
      {(activeTab === 'transcribe' || activeTab === 'dubbing') && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#a1a1aa] mb-1">Local Audio / Video Source</label>
              <select
                value={transcribeAssetId}
                onChange={(e) => setTranscribeAssetId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                <option value="">Select audio or video asset...</option>
                {[...localAudioAssets, ...videoAssets].map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button
                type="button"
                disabled={busy || !transcribeAssetId}
                onClick={() => handleTranscribe(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Captions className="w-3.5 h-3.5" />}
                <span>Run Local Whisper Transcription</span>
              </button>
            </div>
          </div>

          {transcriptResult && (
            <div className="p-4 rounded-xl bg-[#0c0e13] border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-semibold text-white">
                  Detected Language: <span className="text-[#d0bcff] uppercase">{transcriptResult.language}</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(transcriptResult.text)}
                    className="px-2.5 py-1 rounded bg-white/[0.08] text-white inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy Text
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTranscribe(true, 'srt')}
                    className="px-2.5 py-1 rounded bg-[#8b5cf6]/20 text-[#d0bcff]"
                  >
                    Save SRT to Assets
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTranscribe(true, 'vtt')}
                    className="px-2.5 py-1 rounded bg-[#8b5cf6]/20 text-[#d0bcff]"
                  >
                    Save VTT to Assets
                  </button>
                </div>
              </div>
              <textarea
                rows={4}
                value={scriptText || transcriptResult.text}
                onChange={(e) => setScriptText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#121215] border border-white/[0.1] text-white"
              />
            </div>
          )}

          {/* Dubbing / Gemini Translation */}
          <div className="pt-3 border-t border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Languages className="w-4 h-4 text-[#8b5cf6]" /> Script Translation (Gemini)
              </h3>
              <span className="text-[11px] text-[#71717a]">
                Automatic lip-sync is not implemented
              </span>
            </div>
            <textarea
              rows={3}
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
              placeholder="Paste or transcribe script text to translate..."
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            />
            <div className="flex items-center gap-2">
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                {AUDIO_LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy || !scriptText.trim() || !providers.geminiConfigured}
                onClick={handleTranslate}
                className="px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold disabled:opacity-50"
              >
                Translate Script ({targetLang})
              </button>
            </div>
            {translatedText && (
              <div className="p-3 rounded-lg bg-[#0c0e13] border border-white/[0.08] space-y-1">
                <div className="text-white whitespace-pre-wrap">{translatedText}</div>
                {translationNotes && <div className="text-[11px] text-[#71717a]">{translationNotes}</div>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
