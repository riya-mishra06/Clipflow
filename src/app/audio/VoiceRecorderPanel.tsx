'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Mic, Square, Pause, Play, RotateCcw, Download, Save, AlertCircle, Loader2 } from 'lucide-react';
import { AUDIO_PURPOSE_OPTIONS, StudioProjectItem, StudioWorkspaceItem } from './audioConstants';

interface VoiceRecorderPanelProps {
  workspaces: StudioWorkspaceItem[];
  projects: StudioProjectItem[];
  activeWorkspaceId: string;
  onSaved: (assetId: string) => void;
}

export default function VoiceRecorderPanel({
  workspaces,
  projects,
  activeWorkspaceId,
  onSaved,
}: VoiceRecorderPanelProps) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused' | 'recorded'>('idle');
  const [durationSec, setDurationSec] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unsupported] = useState(() =>
    typeof window !== 'undefined' ? !navigator.mediaDevices || typeof MediaRecorder === 'undefined' : false
  );

  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('Main Narration');
  const [workspaceId, setWorkspaceId] = useState(activeWorkspaceId === 'all' ? '' : activeWorkspaceId);
  const [projectId, setProjectId] = useState('');
  const [saving, setSaving] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (unsupported || typeof window === 'undefined' || !navigator.mediaDevices) {
      return;
    }
    navigator.mediaDevices
      .enumerateDevices()
      .then((list) => setDevices(list.filter((d) => d.kind === 'audioinput')))
      .catch(() => {});

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const updateMeter = () => {
    if (!analyserRef.current) return;
    const data = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteTimeDomainData(data);
    let maxDev = 0;
    for (let i = 0; i < data.length; i++) {
      const dev = Math.abs(data[i] - 128) / 128;
      if (dev > maxDev) maxDev = dev;
    }
    setAudioLevel(Math.min(100, Math.round(maxDev * 160)));
    rafRef.current = requestAnimationFrame(updateMeter);
  };

  const startRecording = async () => {
    setError(null);
    try {
      const constraints: MediaStreamConstraints = {
        audio: selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : true,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;
      updateMeter();

      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg';
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setRecordedBlob(blob);
        setRecordedUrl(url);
        setRecordingState('recorded');
        if (!name.trim()) setName(`Voice Recording ${new Date().toLocaleTimeString()}`);
        stream.getTracks().forEach((t) => t.stop());
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        setAudioLevel(0);
      };

      recorder.start(250);
      setDurationSec(0);
      setRecordingState('recording');
      timerRef.current = setInterval(() => setDurationSec((s) => s + 1), 1000);

      navigator.mediaDevices
        .enumerateDevices()
        .then((list) => setDevices(list.filter((d) => d.kind === 'audioinput')))
        .catch(() => {});
    } catch (err: any) {
      setError(
        err?.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow microphone access in browser settings to record.'
          : err?.message || 'Unable to access microphone.'
      );
    }
  };

  const togglePause = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingState('paused');
    } else if (rec.state === 'paused') {
      rec.resume();
      timerRef.current = setInterval(() => setDurationSec((s) => s + 1), 1000);
      setRecordingState('recording');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    mediaRecorderRef.current?.stop();
  };

  const resetRecording = () => {
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedBlob(null);
    setRecordedUrl(null);
    setDurationSec(0);
    setRecordingState('idle');
    setError(null);
  };

  const handleSaveRecording = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordedBlob || !name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const ext = recordedBlob.type.includes('ogg') ? 'ogg' : 'webm';
      const file = new File([recordedBlob], `${name.trim().replace(/\s+/g, '_')}.${ext}`, {
        type: recordedBlob.type,
      });
      const fd = new FormData();
      fd.append('file', file);
      fd.append('name', name.trim());
      fd.append('assetType', 'audio');
      fd.append('purpose', purpose);
      fd.append('folder', 'Voice Recordings');
      fd.append('durationMs', String(durationSec * 1000));
      fd.append('usageRightsStatus', 'self_owned');
      if (workspaceId) fd.append('workspaceId', workspaceId);
      if (projectId) fd.append('projectId', projectId);

      const res = await fetch('/api/assets/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save recording');
      onSaved(json.data._id);
    } catch (err: any) {
      setError(err?.message || 'Failed to save recording');
    } finally {
      setSaving(false);
    }
  };

  if (unsupported) {
    return (
      <div className="p-5 rounded-xl bg-[#0c0e13] border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>Browser MediaRecorder API is not supported in this browser environment.</span>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-xs">
      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
        <div>
          <label className="block text-[#a1a1aa] mb-1">Microphone Input</label>
          <select
            value={selectedDeviceId}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            disabled={recordingState === 'recording' || recordingState === 'paused'}
            className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
          >
            <option value="">Default System Microphone</option>
            {devices.map((d, i) => (
              <option key={d.deviceId || i} value={d.deviceId}>
                {d.label || `Microphone ${i + 1}`}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#0c0e13] border border-white/[0.08]">
          <span className="text-[#71717a]">Duration</span>
          <span className="font-mono text-base font-bold text-white">
            {Math.floor(durationSec / 60)}:{String(durationSec % 60).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Live Input Level Bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-[11px] text-[#71717a]">
          <span>Live Input Level</span>
          <span className="font-mono">{audioLevel}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-[#0c0e13] border border-white/[0.08] overflow-hidden">
          <div
            className="h-full bg-[#8b5cf6] transition-all duration-75"
            style={{ width: `${audioLevel}%` }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        {recordingState === 'idle' && (
          <button
            type="button"
            onClick={startRecording}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold"
          >
            <Mic className="w-4 h-4" /> Start Recording
          </button>
        )}
        {(recordingState === 'recording' || recordingState === 'paused') && (
          <>
            <button
              type="button"
              onClick={togglePause}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.12] text-white font-semibold"
            >
              {recordingState === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              {recordingState === 'paused' ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold"
            >
              <Square className="w-4 h-4" /> Stop Recording
            </button>
          </>
        )}
        {recordingState === 'recorded' && (
          <>
            <button
              type="button"
              onClick={resetRecording}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Re-record
            </button>
            {recordedUrl && (
              <a
                href={recordedUrl}
                download={`${(name || 'voice-recording').replace(/\s+/g, '_')}.webm`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-white"
              >
                <Download className="w-3.5 h-3.5" /> Download
              </a>
            )}
          </>
        )}
      </div>

      {recordedUrl && (
        <form onSubmit={handleSaveRecording} className="p-4 rounded-xl bg-[#0c0e13] border border-white/[0.08] space-y-3">
          <audio controls src={recordedUrl} className="w-full" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#a1a1aa] mb-1">Recording Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#121215] border border-white/[0.1] text-white"
              />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Audio Purpose *</label>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#121215] border border-white/[0.1] text-white"
              >
                {AUDIO_PURPOSE_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Workspace</label>
              <select
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#121215] border border-white/[0.1] text-white"
              >
                <option value="">Personal / Global</option>
                {workspaces.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Attach to Project (Optional)</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#121215] border border-white/[0.1] text-white"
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
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Saving to Asset Library...' : 'Save Recording to Asset Library'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
