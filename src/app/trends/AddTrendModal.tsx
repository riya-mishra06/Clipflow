'use client';

import React, { useState } from 'react';
import { X, Link2, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  type TrendResearchItem,
  PLATFORM_OPTIONS,
  NICHE_OPTIONS,
  CONTENT_FORMATS,
  EDITING_STYLES,
} from './trendConstants';

interface AddTrendModalProps {
  open: boolean;
  workspaceId: string;
  onClose: () => void;
  onAddSessionTrend: (item: TrendResearchItem) => void;
  onSaveToReferenceLibrary: (item: TrendResearchItem) => Promise<void>;
}

export default function AddTrendModal({
  open,
  workspaceId,
  onClose,
  onAddSessionTrend,
  onSaveToReferenceLibrary,
}: AddTrendModalProps) {
  const [itemType, setItemType] = useState<TrendResearchItem['itemType']>('video');
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState('YouTube Shorts');
  const [sourceUrl, setSourceUrl] = useState('');
  const [niche, setNiche] = useState('Technology & AI');
  const [format, setFormat] = useState('Tutorials');
  const [creatorName, setCreatorName] = useState('');
  const [hookText, setHookText] = useState('');
  const [editingStyle, setEditingStyle] = useState('Fast-paced cuts');
  const [audioName, setAudioName] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [observations, setObservations] = useState('');
  const [viewsInput, setViewsInput] = useState('');
  const [likesInput, setLikesInput] = useState('');
  const [alsoSaveRef, setAlsoSaveRef] = useState(false);

  const [inspecting, setInspecting] = useState(false);
  const [inspectMessage, setInspectMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verifiedThumb, setVerifiedThumb] = useState<string | undefined>(undefined);
  const [verifiedSource, setVerifiedSource] = useState(false);

  if (!open) return null;

  const handleInspectUrl = async () => {
    if (!sourceUrl.trim()) {
      setError('Enter a URL to inspect first.');
      return;
    }
    setError(null);
    setInspectMessage(null);
    setInspecting(true);
    try {
      const res = await fetch('/api/references/inspect-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: sourceUrl.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || `URL inspection returned ${res.status}. You can still enter fields manually.`);
      } else if (json?.data) {
        const meta = json.data;
        if (meta.title && !title) setTitle(meta.title);
        if (meta.creatorName && !creatorName) setCreatorName(meta.creatorName);
        if (meta.thumbnailUrl) setVerifiedThumb(meta.thumbnailUrl);
        if (meta.sourcePlatform) {
          if (meta.sourcePlatform === 'youtube') setPlatform('YouTube Long-form');
          else if (meta.sourcePlatform === 'instagram') setPlatform('Instagram Reels');
          else if (meta.sourcePlatform === 'tiktok') setPlatform('TikTok');
        }
        if (meta.verifiedMetrics?.views != null) setViewsInput(String(meta.verifiedMetrics.views));
        if (meta.verifiedMetrics?.likes != null) setLikesInput(String(meta.verifiedMetrics.likes));
        setVerifiedSource(meta.verifiedMetrics?.dataSource === 'youtube_api');
        setInspectMessage(
          meta.verifiedMetrics?.dataSource === 'youtube_api'
            ? 'Verified YouTube metadata loaded.'
            : 'URL validated and metadata extracted where available.',
        );
      }
    } catch {
      setError('Network error inspecting URL. You can still save manually.');
    } finally {
      setInspecting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    setError(null);
    setSubmitting(true);

    const parsedViews = viewsInput.trim() ? Number(viewsInput) : null;
    const parsedLikes = likesInput.trim() ? Number(likesInput) : null;
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const newItem: TrendResearchItem = {
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      itemType,
      originClass: 'user_provided',
      verificationStatus: verifiedSource ? 'Verified API Data' : 'User-Provided Data',
      platform,
      niche,
      format,
      sourceUrl: sourceUrl.trim() || undefined,
      thumbnailUrl: verifiedThumb,
      creatorName: creatorName.trim() || undefined,
      hookText: hookText.trim() || undefined,
      editingStyle,
      audioName: audioName.trim() || undefined,
      tags,
      hashtags: tags.filter((t) => t.startsWith('#')),
      observations: observations.trim() || undefined,
      workspaceId: workspaceId || undefined,
      views: Number.isFinite(parsedViews) ? parsedViews : null,
      likes: Number.isFinite(parsedLikes) ? parsedLikes : null,
      metricsAreUserProvided: !verifiedSource && (parsedViews !== null || parsedLikes !== null),
      lastUpdatedAt: new Date().toISOString(),
    };

    try {
      if (alsoSaveRef) {
        await onSaveToReferenceLibrary(newItem);
      }
      onAddSessionTrend(newItem);
      setTitle('');
      setSourceUrl('');
      setCreatorName('');
      setHookText('');
      setAudioName('');
      setTagsInput('');
      setObservations('');
      setViewsInput('');
      setLikesInput('');
      setInspectMessage(null);
      setVerifiedThumb(undefined);
      setVerifiedSource(false);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to save to Reference Library. Uncheck Reference Library to add to session only.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">Add Trend Manually</h2>
            <p className="text-xs text-zinc-400">
              Log a video, topic, audio, hashtag, creator, or product for research.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Type Pills */}
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1.5">Trend Type</label>
            <div className="flex flex-wrap gap-1.5">
              {(['video', 'topic', 'audio', 'hashtag', 'creator', 'product'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setItemType(t)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                    itemType === t
                      ? 'bg-violet-600 text-white'
                      : 'bg-[#1a1b21] text-zinc-300 border border-white/10 hover:bg-white/10'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* URL + Inspect */}
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Source URL (Optional)</label>
            <div className="flex gap-2">
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://youtube.com/shorts/... or product/post URL"
                className="flex-1 rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
              />
              <button
                type="button"
                disabled={inspecting}
                onClick={handleInspectUrl}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 hover:bg-violet-500/25 disabled:opacity-50 px-3 py-2 text-xs font-medium text-violet-200 transition shrink-0"
              >
                <Link2 className="w-3.5 h-3.5" />
                {inspecting ? 'Inspecting...' : 'Inspect URL'}
              </button>
            </div>
          </div>

          {inspectMessage && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{inspectMessage}</span>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-zinc-400 mb-1">Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 3-Second Split-Screen Hook Pattern"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
              >
                {PLATFORM_OPTIONS.filter((p) => p.id !== 'All Platforms').map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Niche</label>
              <select
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
              >
                {NICHE_OPTIONS.filter((n) => n !== 'All Niches').map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Content Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
              >
                {CONTENT_FORMATS.filter((f) => f !== 'All Formats').map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Editing Style</label>
              <select
                value={editingStyle}
                onChange={(e) => setEditingStyle(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
              >
                {EDITING_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Creator Name</label>
              <input
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                placeholder="@creator or channel name"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Audio / Track Name</label>
              <input
                type="text"
                value={audioName}
                onChange={(e) => setAudioName(e.target.value)}
                placeholder="Original sound or track title"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Observed Views (User-Provided, Unverified)
              </label>
              <input
                type="number"
                value={viewsInput}
                onChange={(e) => setViewsInput(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Observed Likes (User-Provided, Unverified)
              </label>
              <input
                type="number"
                value={likesInput}
                onChange={(e) => setLikesInput(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Tags / Hashtags (comma-separated)</label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="#hooks, #editing, #ugc"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Hook Pattern</label>
            <input
              type="text"
              value={hookText}
              onChange={(e) => setHookText(e.target.value)}
              placeholder="First 3-second hook or visual interrupt"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Personal Observations</label>
            <textarea
              rows={3}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Why is this relevant to your workspace? What should be adapted?"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
          </div>

          <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] p-3 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={alsoSaveRef}
              onChange={(e) => setAlsoSaveRef(e.target.checked)}
              className="rounded border-zinc-500 text-violet-600"
            />
            <span>Also persist permanently to Reference Library (requires authenticated session)</span>
          </label>

          <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/10 bg-[#1a1b21] px-4 py-2 text-xs text-zinc-300 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {submitting ? 'Saving...' : 'Add Trend'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
