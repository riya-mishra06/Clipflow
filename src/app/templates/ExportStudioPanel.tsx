'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Download,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Trash2,
  Archive,
  Play,
  Calendar,
} from 'lucide-react';
import {
  ExportRecordItem,
  PLATFORM_PROFILES,
  StudioAssetItem,
  StudioProjectItem,
  formatBytes,
} from './templateConstants';

interface ExportStudioPanelProps {
  mode: 'queue' | 'history' | 'create';
  exportsList: ExportRecordItem[];
  assets: StudioAssetItem[];
  projects: StudioProjectItem[];
  activeWorkspaceId: string;
  onRefresh: () => void;
}

export default function ExportStudioPanel({
  mode,
  exportsList,
  assets,
  projects,
  activeWorkspaceId,
  onRefresh,
}: ExportStudioPanelProps) {
  const [sourceAssetId, setSourceAssetId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [selectedOutputIds, setSelectedOutputIds] = useState<string[]>([]);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['Instagram Reels']);
  const [exportName, setExportName] = useState('');
  const [format, setFormat] = useState('mp4');
  const [resolution, setResolution] = useState('1080x1920');
  const [fps, setFps] = useState(30);
  const [crf, setCrf] = useState(23);
  const [removeAudio, setRemoveAudio] = useState(false);

  const [selectedZipAssets, setSelectedZipAssets] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const selectedProject = projects.find((p) => p._id === projectId);

  const handleStartExport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceAssetId) {
      setError('Select a source asset to render/export.');
      return;
    }
    setBusy(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const outputsToExport =
        selectedProject?.outputs && selectedOutputIds.length > 0
          ? selectedProject.outputs.filter((o) => selectedOutputIds.includes(o.id))
          : [{ id: '', title: '' }];

      const platformsToUse = selectedPlatforms.length > 0 ? selectedPlatforms : ['Instagram Reels'];
      const items = [];

      for (const out of outputsToExport) {
        for (const plat of platformsToUse) {
          const prof = PLATFORM_PROFILES.find((p) => p.platform === plat);
          const baseName = exportName.trim() || selectedProject?.title || 'Clipflow Export';
          const suffix = [out.title, platformsToUse.length > 1 ? plat : ''].filter(Boolean).join(' - ');
          items.push({
            name: suffix ? `${baseName} (${suffix})` : baseName,
            sourceAssetId,
            projectId: projectId || undefined,
            outputId: out.id || undefined,
            outputTitle: out.title || undefined,
            targetPlatform: plat,
            format,
            exportConfig: {
              resolution: prof?.resolution || resolution,
              aspectRatio: prof?.aspectRatio || '9:16',
              fps,
              crf,
              removeAudio,
            },
          });
        }
      }

      const res = await fetch('/api/templates/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspaceId !== 'all' ? activeWorkspaceId : undefined,
          items: items.slice(0, 10),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Export failed');
      const completedCount = (json.data || []).filter((r: any) => r.status === 'completed').length;
      setSuccessMsg(`Processed ${json.data?.length || 0} export(s); ${completedCount} verified completed.`);
      onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Export failed');
    } finally {
      setBusy(false);
    }
  };

  const handleExportAction = async (exportId: string, action: 'retry' | 'cancel' | 'delete_record') => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/templates/export', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exportId, action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Action failed');
      onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadZip = async () => {
    if (selectedZipAssets.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/templates/export-zip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetIds: selectedZipAssets }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || 'ZIP export failed');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'clipflow-exports.zip';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err?.message || 'ZIP download failed');
    } finally {
      setBusy(false);
    }
  };

  const queueItems = exportsList.filter((e) =>
    ['queued', 'preparing', 'processing', 'validating', 'failed'].includes(e.status)
  );
  const displayList = mode === 'queue' ? queueItems : exportsList;

  return (
    <div className="space-y-4 text-xs">
      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Export Builder Form */}
      <form onSubmit={handleStartExport} className="rounded-xl bg-[#121215] border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Export Studio &amp; Batch Multi-Platform Renderer</h3>
          <span className="text-[11px] text-[#71717a]">FFprobe verified · Saved to Asset Library</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[#a1a1aa] mb-1">Source Asset *</label>
            <select
              required
              value={sourceAssetId}
              onChange={(e) => {
                setSourceAssetId(e.target.value);
                const a = assets.find((x) => x._id === e.target.value);
                if (a && !exportName) setExportName(`${a.name} Export`);
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            >
              <option value="">Select source media or subtitle...</option>
              {assets.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name} ({(a.assetType || a.category).toUpperCase()})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[#a1a1aa] mb-1">Export Name *</label>
            <input
              type="text"
              required
              value={exportName}
              onChange={(e) => setExportName(e.target.value)}
              placeholder="e.g. GTA_Clip_01_Reels"
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            />
          </div>
          <div>
            <label className="block text-[#a1a1aa] mb-1">Link Project (Optional)</label>
            <select
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setSelectedOutputIds([]);
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            >
              <option value="">Standalone Export</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedProject?.outputs && selectedProject.outputs.length > 0 && (
          <div className="p-3 rounded-lg bg-[#0c0e13] border border-white/[0.08] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">Batch Select Project Outputs</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOutputIds(selectedProject.outputs!.map((o) => o.id))}
                  className="text-[#d0bcff] hover:underline"
                >
                  Select All
                </button>
                <button type="button" onClick={() => setSelectedOutputIds([])} className="text-[#71717a] hover:text-white">
                  Clear
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              {selectedProject.outputs.map((o) => (
                <label key={o.id} className="inline-flex items-center gap-1.5 text-zinc-200">
                  <input
                    type="checkbox"
                    checked={selectedOutputIds.includes(o.id)}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedOutputIds((p) => [...p, o.id]);
                      else setSelectedOutputIds((p) => p.filter((x) => x !== o.id));
                    }}
                  />
                  <span>{o.title}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[#a1a1aa] mb-1">Format</label>
            <select value={format} onChange={(e) => setFormat(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white uppercase">
              <optgroup label="Video">
                <option value="mp4">MP4</option>
                <option value="webm">WebM</option>
                <option value="mov">MOV</option>
              </optgroup>
              <optgroup label="Audio">
                <option value="mp3">MP3</option>
                <option value="wav">WAV</option>
                <option value="aac">AAC</option>
                <option value="m4a">M4A</option>
                <option value="ogg">OGG</option>
              </optgroup>
              <optgroup label="Subtitles & Config">
                <option value="srt">SRT</option>
                <option value="vtt">VTT</option>
                <option value="txt">TXT</option>
                <option value="json">JSON</option>
              </optgroup>
            </select>
          </div>
          <div>
            <label className="block text-[#a1a1aa] mb-1">Resolution</label>
            <select value={resolution} onChange={(e) => setResolution(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white">
              <option value="1080x1920">1080×1920 (9:16)</option>
              <option value="1920x1080">1920×1080 (16:9)</option>
              <option value="1080x1080">1080×1080 (1:1)</option>
              <option value="1080x1350">1080×1350 (4:5)</option>
              <option value="720x1280">720×1280 (720p)</option>
              <option value="2160x3840">2160×3840 (4K)</option>
            </select>
          </div>
          <div>
            <label className="block text-[#a1a1aa] mb-1">FPS</label>
            <select value={fps} onChange={(e) => setFps(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white">
              {[24, 25, 30, 50, 60].map((f) => <option key={f} value={f}>{f} FPS</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[#a1a1aa] mb-1">Quality (CRF {crf})</label>
            <input type="range" min="16" max="34" value={crf} onChange={(e) => setCrf(Number(e.target.value))} className="w-full mt-2" />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[#a1a1aa]">Multi-Platform Profiles (Configurable)</div>
          <div className="flex flex-wrap gap-3">
            {PLATFORM_PROFILES.map((prof) => (
              <label key={prof.platform} className="inline-flex items-center gap-1.5 text-zinc-200">
                <input
                  type="checkbox"
                  checked={selectedPlatforms.includes(prof.platform)}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedPlatforms((p) => [...p, prof.platform]);
                    else setSelectedPlatforms((p) => p.filter((x) => x !== prof.platform));
                  }}
                />
                <span>{prof.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <label className="inline-flex items-center gap-1.5 text-zinc-300">
            <input type="checkbox" checked={removeAudio} onChange={(e) => setRemoveAudio(e.target.checked)} />
            <span>Strip Audio Track</span>
          </label>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>{busy ? 'Exporting & Validating...' : 'Start Export'}</span>
          </button>
        </div>
      </form>

      {/* Queue / History Table */}
      <div className="rounded-xl bg-[#121215] border border-white/[0.08] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">
            {mode === 'queue' ? 'Active & Failed Export Queue' : 'Export History'} ({displayList.length})
          </h3>
          {selectedZipAssets.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDownloadZip}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#8b5cf6] text-white font-semibold"
            >
              <Archive className="w-3.5 h-3.5" /> Download ZIP ({selectedZipAssets.length})
            </button>
          )}
        </div>

        {displayList.length === 0 ? (
          <div className="p-8 text-center text-[#71717a]">
            {mode === 'queue' ? 'No active or failed exports in queue.' : 'No exports recorded yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-white/[0.06] text-[10px] uppercase text-[#71717a]">
                <tr>
                  <th className="p-3 w-8" />
                  <th className="p-3">Export</th>
                  <th className="p-3">Platform &amp; Format</th>
                  <th className="p-3">Specs</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {displayList.map((ex) => (
                  <tr key={ex._id} className="hover:bg-white/[0.02]">
                    <td className="p-3">
                      {ex.generatedAssetId && (
                        <input
                          type="checkbox"
                          checked={selectedZipAssets.includes(ex.generatedAssetId)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedZipAssets((p) => [...p, ex.generatedAssetId!]);
                            else setSelectedZipAssets((p) => p.filter((x) => x !== ex.generatedAssetId));
                          }}
                        />
                      )}
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-white">{ex.name}</div>
                      {ex.error && <div className="text-[11px] text-red-400 mt-0.5">{ex.error}</div>}
                    </td>
                    <td className="p-3 text-zinc-300">
                      {ex.targetPlatform} · <span className="uppercase font-mono">{ex.format}</span>
                    </td>
                    <td className="p-3 font-mono text-zinc-400">
                      {ex.technicalMetadata?.resolution || ex.exportConfig?.resolution || '—'}{' '}
                      {ex.technicalMetadata?.sizeBytes ? `· ${formatBytes(ex.technicalMetadata.sizeBytes)}` : ''}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          ex.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : ex.status === 'failed'
                            ? 'bg-red-500/15 text-red-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {ex.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-2.5">
                        {ex.generatedAssetId && (
                          <>
                            <Link href={`/assets/${ex.generatedAssetId}`} className="text-[#d0bcff] hover:underline">
                              Asset
                            </Link>
                            <a
                              href={`/api/assets/${ex.generatedAssetId}/media?download=1`}
                              className="text-zinc-200 hover:text-white"
                              title="Download"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                            <Link href="/calendar" className="text-zinc-300 hover:text-white" title="Calendar & Publish">
                              <Calendar className="w-3.5 h-3.5" />
                            </Link>
                          </>
                        )}
                        {ex.projectId && (
                          <Link href={`/projects/${ex.projectId}`} className="text-zinc-300 hover:underline">
                            Project
                          </Link>
                        )}
                        {ex.status === 'failed' && (
                          <button
                            type="button"
                            onClick={() => handleExportAction(ex._id, 'retry')}
                            className="text-amber-300 hover:underline inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" /> Retry
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleExportAction(ex._id, 'delete_record')}
                          className="text-red-400 hover:text-red-300"
                          title="Delete export history record (preserves Asset)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
