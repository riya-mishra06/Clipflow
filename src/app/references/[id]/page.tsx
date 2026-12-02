'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Sparkles,
  ExternalLink,
  Loader2,
  AlertCircle,
  Star,
  Copy,
  Save,
  Wand2,
  FolderKanban,
  LayoutTemplate,
  Film,
  CheckCircle2,
} from 'lucide-react';
import {
  ANALYSIS_MODES,
  GENERATION_KINDS,
  ReferenceItem,
} from '../referenceConstants';

export default function ReferenceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const refId = params?.id as string;

  const [refData, setRefData] = useState<ReferenceItem | null>(null);
  const [associations, setAssociations] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [notes, setNotes] = useState('');
  const [transcript, setTranscript] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [analysisMode, setAnalysisMode] = useState('detailed');
  const [analyzing, setAnalyzing] = useState(false);

  const [genKind, setGenKind] = useState('script');
  const [genDirection, setGenDirection] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genMsg, setGenMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  const loadDetail = useCallback(async () => {
    if (!refId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/references/${refId}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Reference not found');
      setRefData(json.data);
      setAssociations(json.associations || null);
      setNotes(json.data.personalNotes || '');
      setTranscript(json.data.transcript || '');
    } catch (err: any) {
      setError(err?.message || 'Failed to load reference');
    } finally {
      setLoading(false);
    }
  }, [refId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadDetail();
    });
    return () => {
      cancelled = true;
    };
  }, [loadDetail]);

  const handleSaveNotes = async () => {
    if (!refData) return;
    setSavingNotes(true);
    try {
      await fetch(`/api/references/${refData._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personalNotes: notes, transcript }),
      });
      loadDetail();
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAnalyze = async () => {
    if (!refData) return;
    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch(`/api/references/${refData._id}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: analysisMode }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Analysis failed');
      loadDetail();
    } catch (err: any) {
      setError(err?.message || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerate = async (opts: { saveAsAsset?: boolean; saveAsTemplate?: boolean; createProject?: boolean }) => {
    if (!refData) return;
    setGenerating(true);
    setError(null);
    setGenMsg(null);
    try {
      const res = await fetch(`/api/references/${refData._id}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: genKind,
          direction: genDirection,
          ...opts,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Generation failed');
      if (json.data?.createdProjectId) {
        router.push(`/projects/${json.data.createdProjectId}`);
        return;
      }
      setGenMsg(
        `Generated "${json.data.concept.title}"${json.data.createdTemplateId ? ' & saved as Template' : ''}${json.data.createdAssetId ? ' & saved to Asset Library' : ''}.`
      );
      loadDetail();
    } catch (err: any) {
      setError(err?.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 text-[#8b5cf6] animate-spin" />
      </div>
    );
  }

  if (!refData) {
    return (
      <div className="flex-1 max-w-3xl mx-auto px-6 py-12 text-center space-y-3 text-xs">
        <AlertCircle className="w-8 h-8 text-red-400 mx-auto" />
        <div className="text-white font-semibold">{error || 'Reference not found'}</div>
        <Link href="/references" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-white/[0.08] text-white">
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Reference Library
        </Link>
      </div>
    );
  }

  const latestAnalysis = refData.analysisHistory?.[0];
  const srcAsset = associations?.sourceAsset;

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 space-y-6 text-xs">
        {/* Top Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/references" className="p-2 rounded-lg bg-[#121215] border border-white/[0.08] text-[#a1a1aa] hover:text-white">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold text-white truncate">{refData.title}</h1>
                <span className="px-2 py-0.5 rounded bg-white/[0.08] text-zinc-200">{refData.category}</span>
                {refData.purposes?.map((p) => (
                  <span key={p} className="px-2 py-0.5 rounded bg-[#8b5cf6]/20 text-[#d0bcff]">
                    {p}
                  </span>
                ))}
              </div>
              <div className="text-[#71717a] mt-0.5">
                Platform: {refData.sourcePlatform} {refData.creatorName ? `· Creator: ${refData.creatorName}` : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={async () => {
                await fetch(`/api/references/${refData._id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action: 'toggle_favorite' }),
                });
                loadDetail();
              }}
              className="p-2 rounded-lg bg-[#121215] border border-white/[0.08]"
            >
              <Star className={`w-4 h-4 ${refData.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'}`} />
            </button>
            {refData.sourceUrl && (
              <a
                href={refData.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121215] border border-white/[0.08] text-white"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Original Source
              </a>
            )}
            <Link href="/toolkit" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121215] border border-white/[0.08] text-white">
              Motion &amp; Toolkit
            </Link>
            <Link href="/audio" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121215] border border-white/[0.08] text-white">
              Audio Studio
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {genMsg && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{genMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns: Preview + AI Analysis + Timeline + Concept Generator */}
          <div className="lg:col-span-2 space-y-5">
            {/* Media Preview */}
            <div className="rounded-xl bg-[#121215] border border-white/[0.08] overflow-hidden">
              {srcAsset?.objectKey && (srcAsset.assetType === 'video' || srcAsset.category === 'video') ? (
                <video ref={videoRef} controls className="w-full max-h-[380px] bg-black" src={`/api/assets/${srcAsset._id}/media`} />
              ) : srcAsset?.objectKey && (srcAsset.assetType === 'image' || srcAsset.category === 'image') ? (
                <img src={`/api/assets/${srcAsset._id}/media`} alt={refData.title} className="max-h-[380px] mx-auto object-contain" />
              ) : srcAsset?.objectKey && (srcAsset.assetType === 'audio' || srcAsset.category === 'audio') ? (
                <div className="p-6"><audio controls className="w-full" src={`/api/assets/${srcAsset._id}/media`} /></div>
              ) : refData.referenceType === 'text' ? (
                <pre className="p-5 bg-[#0c0e13] text-zinc-200 font-mono whitespace-pre-wrap max-h-72 overflow-auto">
                  {refData.textContent || refData.description || 'No text content'}
                </pre>
              ) : refData.thumbnailUrl ? (
                <div className="p-4 flex flex-col items-center gap-2 bg-[#0c0e13]">
                  <img src={refData.thumbnailUrl} alt={refData.title} className="max-h-60 rounded-lg object-cover" />
                  <span className="text-[11px] text-[#71717a]">External URL thumbnail preview (no local video stream)</span>
                </div>
              ) : (
                <div className="p-8 text-center text-[#71717a]">
                  <Film className="w-8 h-8 mx-auto mb-2 text-zinc-500" />
                  External link saved without local media playback. Upload authorized media to enable video/frame preview.
                </div>
              )}
            </div>

            {/* AI Analysis Runner & Results */}
            <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#8b5cf6]" /> AI Reference Analysis (Gemini)
                </h2>
                <div className="flex items-center gap-2">
                  <select value={analysisMode} onChange={(e) => setAnalysisMode(e.target.value)} className="px-2.5 py-1.5 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white">
                    {ANALYSIS_MODES.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={handleAnalyze}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold disabled:opacity-50"
                  >
                    {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{analyzing ? 'Analyzing...' : latestAnalysis ? 'Reanalyze' : 'Analyze Reference'}</span>
                  </button>
                </div>
              </div>

              {latestAnalysis ? (
                <div className="space-y-3">
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px]">
                    <strong>Input Modality:</strong> {latestAnalysis.inputModality.replace('_', ' ')} — {latestAnalysis.limitations}
                  </div>
                  <p className="text-zinc-200 leading-relaxed">{latestAnalysis.executiveSummary}</p>

                  {latestAnalysis.sceneTimeline && latestAnalysis.sceneTimeline.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                      <div className="font-semibold text-white">Timeline Breakdown</div>
                      {latestAnalysis.sceneTimeline.map((sc: any, i: number) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            if (videoRef.current) {
                              videoRef.current.currentTime = sc.startSec || 0;
                              videoRef.current.play().catch(() => {});
                            }
                          }}
                          className="w-full text-left p-2 rounded-lg bg-[#0c0e13] hover:bg-white/[0.04] border border-white/[0.06] flex items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-mono text-[#d0bcff] mr-2">
                              {sc.startSec}s–{sc.endSec}s
                            </span>
                            <span className="font-semibold text-white">{sc.label}:</span>{' '}
                            <span className="text-zinc-400">{sc.description}</span>
                          </div>
                          {sc.isEstimate && <span className="text-[10px] text-[#71717a] shrink-0">AI est.</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-[#71717a]">Click &ldquo;Analyze Reference&rdquo; to generate a structured breakdown.</div>
              )}
            </div>

            {/* Generate Original Content & Prompts */}
            <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-5 space-y-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Wand2 className="w-4 h-4 text-[#d0bcff]" /> Generate Original Content &amp; Structured Prompts
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={genKind} onChange={(e) => setGenKind(e.target.value)} className="px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white">
                  {GENERATION_KINDS.map((k) => (
                    <option key={k.id} value={k.id}>{k.label}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={genDirection}
                  onChange={(e) => setGenDirection(e.target.value)}
                  placeholder="Optional creative direction or niche..."
                  className="px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={generating} onClick={() => handleGenerate({ saveAsAsset: true })} className="px-3 py-1.5 rounded-lg bg-white/[0.08] text-white font-semibold">
                  {generating ? 'Generating...' : 'Generate & Save Prompt Asset'}
                </button>
                <button type="button" disabled={generating} onClick={() => handleGenerate({ saveAsTemplate: true })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.08] text-white font-semibold">
                  <LayoutTemplate className="w-3.5 h-3.5" /> Save as Template
                </button>
                <button type="button" disabled={generating} onClick={() => handleGenerate({ saveAsAsset: true, createProject: true })} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#6366f1] text-white font-semibold">
                  <FolderKanban className="w-3.5 h-3.5" /> Generate &amp; Create Project
                </button>
              </div>

              {refData.generatedConcepts && refData.generatedConcepts.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-white/[0.06]">
                  {refData.generatedConcepts.slice(0, 3).map((con: any) => (
                    <div key={con.conceptId} className="p-3 rounded-lg bg-[#0c0e13] border border-white/[0.08] space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">{con.title}</span>
                        <button type="button" onClick={() => navigator.clipboard.writeText(con.content)} className="text-[#d0bcff] inline-flex items-center gap-1">
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                      </div>
                      <p className="text-zinc-300 whitespace-pre-wrap">{con.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Verified Metrics + Notes/Transcript + Associations */}
          <div className="space-y-4">
            <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-4 space-y-2">
              <div className="font-bold text-white">Performance Metrics</div>
              {refData.verifiedMetrics?.verificationStatus === 'verified_api' ? (
                <div className="space-y-1 font-mono">
                  <div className="text-emerald-400">Source: YouTube Data API (Verified)</div>
                  <div className="text-white">Views: {refData.verifiedMetrics.views?.toLocaleString() ?? 'Unavailable'}</div>
                  <div className="text-white">Likes: {refData.verifiedMetrics.likes?.toLocaleString() ?? 'Unavailable'}</div>
                  <div className="text-white">Comments: {refData.verifiedMetrics.comments?.toLocaleString() ?? 'Unavailable'}</div>
                  <div className="text-[#71717a] font-sans text-[11px]">Audience retention &amp; watch time: Unavailable via public API.</div>
                </div>
              ) : (
                <div className="text-[#71717a]">
                  Verified metrics unavailable for this source. (Missing metrics are never fabricated.)
                </div>
              )}
            </div>

            <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-4 space-y-2.5">
              <div className="font-bold text-white">Observations &amp; Transcript</div>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Personal observations..."
                className="w-full px-2.5 py-1.5 rounded bg-[#0c0e13] border border-white/[0.1] text-white"
              />
              <textarea
                rows={4}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Manual or Whisper transcript..."
                className="w-full px-2.5 py-1.5 rounded bg-[#0c0e13] border border-white/[0.1] text-white font-mono"
              />
              <button
                type="button"
                disabled={savingNotes}
                onClick={handleSaveNotes}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/[0.08] text-white font-semibold"
              >
                <Save className="w-3.5 h-3.5" /> {savingNotes ? 'Saving...' : 'Save Notes & Transcript'}
              </button>
            </div>

            <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-4 space-y-2">
              <div className="font-bold text-white">Linked Resources</div>
              {srcAsset && (
                <Link href={`/assets/${srcAsset._id}`} className="block p-2 rounded bg-[#0c0e13] text-[#d0bcff] hover:underline">
                  Source Asset: {srcAsset.name}
                </Link>
              )}
              {associations?.workspace && (
                <Link href={`/workspaces/${associations.workspace._id}`} className="block p-2 rounded bg-[#0c0e13] text-zinc-200 hover:underline">
                  Workspace: {associations.workspace.name}
                </Link>
              )}
              {associations?.projects?.map((p: any) => (
                <Link key={p._id} href={`/projects/${p._id}`} className="block p-2 rounded bg-[#0c0e13] text-[#d0bcff] hover:underline">
                  Project: {p.title}
                </Link>
              ))}
              <Link href="/ai-assistant" className="block text-[#d0bcff] hover:underline pt-1">
                Open AI Assistant →
              </Link>
              <Link href="/templates" className="block text-zinc-300 hover:underline">
                Open Templates &amp; Exports →
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
