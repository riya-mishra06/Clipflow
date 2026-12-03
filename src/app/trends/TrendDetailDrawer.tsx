'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  X,
  ExternalLink,
  Sparkles,
  Bookmark,
  FolderPlus,
  Scissors,
  Film,
  Video,
  Calendar,
  BookMarked,
  Music,
  Wand2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  type TrendResearchItem,
  VERIFIED_ROUTES,
  buildContextHref,
  formatCompactNumber,
  formatDuration,
} from './trendConstants';
import { HistoricalTrendChart } from './TrendPerformanceCharts';

interface TrendDetailDrawerProps {
  item: TrendResearchItem | null;
  workspaceId: string;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (item: TrendResearchItem) => void;
  onSaveToReferenceLibrary: (item: TrendResearchItem) => Promise<void>;
  onAddToCompare: (item: TrendResearchItem) => void;
}

export default function TrendDetailDrawer({
  item,
  workspaceId,
  isSaved,
  onClose,
  onToggleSave,
  onSaveToReferenceLibrary,
  onAddToCompare,
}: TrendDetailDrawerProps) {
  const [savingRef, setSavingRef] = useState(false);
  const [refNotice, setRefNotice] = useState<string | null>(null);
  const [refError, setRefError] = useState<string | null>(null);

  if (!item) return null;

  const effectiveWs = item.workspaceId || workspaceId;

  const handleSaveRef = async () => {
    setSavingRef(true);
    setRefNotice(null);
    setRefError(null);
    try {
      await onSaveToReferenceLibrary(item);
      setRefNotice('Saved to Reference Library.');
    } catch (err) {
      setRefError(err instanceof Error ? err.message : 'Failed to save to Reference Library.');
    } finally {
      setSavingRef(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-[#121215] border-l border-white/10 h-full overflow-y-auto p-5 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/30">
                {item.verificationStatus}
              </span>
              <span className="text-[11px] text-zinc-400">
                {item.platform} · {item.niche}
              </span>
              {item.metricsAreUserProvided && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  User-Provided Metrics (Unverified)
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-white">{item.title}</h2>
            {item.creatorName && (
              <p className="text-xs text-zinc-400">
                Creator: <span className="text-zinc-200">{item.creatorName}</span>
                {item.creatorHandle ? ` (${item.creatorHandle})` : ''}
              </p>
            )}
          </div>

          <button
            type="button"
            aria-label="Close trend detail drawer"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview & Source Metadata */}
        <div className="space-y-3">
          {item.thumbnailUrl && (
            <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0c0e13]">
              <img
                src={item.thumbnailUrl}
                alt={item.title}
                className="w-full max-h-60 object-cover"
              />
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5">
              <div className="text-[10px] uppercase text-zinc-500">Views</div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {formatCompactNumber(item.views)}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5">
              <div className="text-[10px] uppercase text-zinc-500">Likes</div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {formatCompactNumber(item.likes)}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5">
              <div className="text-[10px] uppercase text-zinc-500">Comments</div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {formatCompactNumber(item.comments)}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5">
              <div className="text-[10px] uppercase text-zinc-500">Duration</div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {formatDuration(item.durationSec)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
            <span>
              Published:{' '}
              <strong className="text-zinc-200">
                {item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : 'N/A'}
              </strong>
            </span>
            <span>
              Last updated:{' '}
              <strong className="text-zinc-200">
                {item.lastUpdatedAt ? new Date(item.lastUpdatedAt).toLocaleDateString() : 'N/A'}
              </strong>
            </span>
            {item.sourceUrl && (
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200"
              >
                Open Original Source
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {item.description && (
            <p className="text-xs text-zinc-300 leading-relaxed bg-[#0c0e13] border border-white/10 rounded-lg p-3">
              {item.description}
            </p>
          )}
        </div>

        {/* Performance Chart */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Performance History
          </h3>
          <HistoricalTrendChart snapshots={item.historicalSnapshots} />
        </section>

        {/* Content Breakdown */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Content Breakdown & Research Notes
          </h3>
          <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-zinc-500">Format:</span>
              <span className="text-zinc-200">{item.format || 'Not specified'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-500">Hook Pattern:</span>
              <span className="text-zinc-200">{item.hookText || item.hookCategory || 'Not recorded'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-500">Editing Style:</span>
              <span className="text-zinc-200">{item.editingStyle || 'Not recorded'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-500">Audio:</span>
              <span className="text-zinc-200">{item.audioName || 'Not recorded'}</span>
            </div>
            {item.observations && (
              <div className="pt-2 border-t border-white/10">
                <div className="text-[10px] uppercase text-zinc-500 mb-1">
                  User Observations (Manual)
                </div>
                <p className="text-zinc-300 whitespace-pre-wrap">{item.observations}</p>
              </div>
            )}
          </div>
        </section>

        {/* Reference Save Feedback */}
        {refNotice && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{refNotice}</span>
          </div>
        )}
        {refError && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{refError}</span>
          </div>
        )}

        {/* Action Panel & Verified Cross-Module Redirections */}
        <section className="space-y-3 border-t border-white/10 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Turn Insight Into Content
          </h3>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(item)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                isSaved
                  ? 'border-violet-500 bg-violet-500/20 text-violet-200'
                  : 'border-white/15 bg-[#1a1b21] text-zinc-200 hover:bg-white/10'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              {isSaved ? 'Saved in Session' : 'Save Trend (Session)'}
            </button>

            {!item.referenceId ? (
              <button
                type="button"
                disabled={savingRef}
                onClick={handleSaveRef}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-50 px-3 py-2 text-xs font-medium text-emerald-200 transition"
              >
                <BookMarked className="w-3.5 h-3.5" />
                {savingRef ? 'Saving...' : 'Save to Reference Library'}
              </button>
            ) : (
              <Link
                href={`${VERIFIED_ROUTES.references}/${item.referenceId}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200"
              >
                <BookMarked className="w-3.5 h-3.5" />
                Open Saved Reference
              </Link>
            )}

            <button
              type="button"
              onClick={() => onAddToCompare(item)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] hover:bg-white/10 px-3 py-2 text-xs font-medium text-zinc-200 transition"
            >
              Add to Comparison
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
            <Link
              href={buildContextHref(VERIFIED_ROUTES.aiAssistant, {
                workspaceId: effectiveWs,
                sourceUrl: item.sourceUrl,
                trendTitle: item.title,
                task: 'multimodal_analysis',
              })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-medium text-white transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Analyze with AI
            </Link>

            <Link
              href={buildContextHref(VERIFIED_ROUTES.newProject, {
                workspaceId: effectiveWs,
                title: item.title,
                sourceUrl: item.sourceUrl,
                referenceId: item.referenceId,
              })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200 transition"
            >
              <FolderPlus className="w-3.5 h-3.5 text-violet-400" />
              Create Project
            </Link>

            <Link
              href={buildContextHref(VERIFIED_ROUTES.clipping, {
                workspaceId: effectiveWs,
                sourceUrl: item.sourceUrl,
              })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200 transition"
            >
              <Scissors className="w-3.5 h-3.5 text-violet-400" />
              Clipping Studio
            </Link>

            <Link
              href={buildContextHref(VERIFIED_ROUTES.storyboards, {
                workspaceId: effectiveWs,
                trendTitle: item.title,
              })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200 transition"
            >
              <Film className="w-3.5 h-3.5 text-violet-400" />
              Storyboard
            </Link>

            <Link
              href={buildContextHref(VERIFIED_ROUTES.ugc, {
                workspaceId: effectiveWs,
                trendTitle: item.title,
              })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200 transition"
            >
              <Video className="w-3.5 h-3.5 text-violet-400" />
              UGC Project
            </Link>

            <Link
              href={buildContextHref(VERIFIED_ROUTES.toolkit, {
                workspaceId: effectiveWs,
                style: item.editingStyle,
              })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200 transition"
            >
              <Wand2 className="w-3.5 h-3.5 text-violet-400" />
              Motion & Toolkit
            </Link>

            <Link
              href={buildContextHref(VERIFIED_ROUTES.audio, {
                workspaceId: effectiveWs,
                audio: item.audioName,
              })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200 transition"
            >
              <Music className="w-3.5 h-3.5 text-violet-400" />
              Audio Studio
            </Link>

            <Link
              href={buildContextHref(VERIFIED_ROUTES.calendar, {
                workspaceId: effectiveWs,
                title: item.title,
              })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200 transition"
            >
              <Calendar className="w-3.5 h-3.5 text-violet-400" />
              Schedule Content
            </Link>
          </div>

          {/* Explicit Unavailable Destinations Notice */}
          <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 text-[11px] text-zinc-500">
            <span className="text-zinc-400 font-medium">Unavailable destinations:</span>{' '}
            Affiliates (<code className="text-zinc-400">/affiliates</code>) and Performance Analytics (
            <code className="text-zinc-400">/analytics</code>) are not yet available in this studio.
          </div>
        </section>
      </div>
    </div>
  );
}
