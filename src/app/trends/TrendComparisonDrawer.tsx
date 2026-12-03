'use client';

import React from 'react';
import Link from 'next/link';
import { X, AlertTriangle, Sparkles, FolderPlus, Trash2 } from 'lucide-react';
import {
  type TrendResearchItem,
  VERIFIED_ROUTES,
  buildContextHref,
  formatCompactNumber,
  formatDuration,
} from './trendConstants';

interface TrendComparisonDrawerProps {
  open: boolean;
  items: TrendResearchItem[];
  workspaceId: string;
  onClose: () => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
}

export default function TrendComparisonDrawer({
  open,
  items,
  workspaceId,
  onClose,
  onRemoveItem,
  onClearAll,
}: TrendComparisonDrawerProps) {
  if (!open) return null;

  const platforms = new Set(items.map((i) => i.platform));
  const mixedSources = new Set(items.map((i) => i.verificationStatus)).size > 1;
  const crossPlatform = platforms.size > 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Trend Comparison ({items.length}/4)
            </h2>
            <p className="text-xs text-zinc-400">
              Compare structure, format, hooks, and verified metrics side-by-side.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-zinc-300 hover:text-rose-300"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
              aria-label="Close comparison"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto p-4 sm:p-5 space-y-4">
          {items.length < 2 ? (
            <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-8 text-center space-y-2">
              <p className="text-sm font-medium text-zinc-200">
                Select 2 to 4 items to compare
              </p>
              <p className="text-xs text-zinc-500">
                Use &ldquo;Compare&rdquo; on any video, reference, or manually added trend card.
              </p>
            </div>
          ) : (
            <>
              {(crossPlatform || mixedSources) && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    {crossPlatform &&
                      'Cross-platform comparison: metrics from different platforms are not directly equivalent. '}
                    {mixedSources &&
                      'Mixed data sources: verified API metrics and user-provided estimates are labeled separately.'}
                  </span>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="py-2.5 pr-4 text-zinc-500 font-medium w-40">Attribute</th>
                      {items.map((item) => (
                        <th key={item.id} className="py-2.5 px-3 text-white font-semibold min-w-[200px]">
                          <div className="flex items-start justify-between gap-2">
                            <span className="line-clamp-2">{item.title}</span>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              className="text-zinc-500 hover:text-rose-400 shrink-0"
                              aria-label={`Remove ${item.title}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Data Source</td>
                      {items.map((item) => (
                        <td key={item.id} className="py-2.5 px-3 text-violet-300">
                          {item.verificationStatus}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Platform</td>
                      {items.map((item) => (
                        <td key={item.id} className="py-2.5 px-3 text-zinc-200">
                          {item.platform}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Niche & Format</td>
                      {items.map((item) => (
                        <td key={item.id} className="py-2.5 px-3 text-zinc-200">
                          {item.niche}
                          {item.format ? ` · ${item.format}` : ''}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Duration</td>
                      {items.map((item) => (
                        <td key={item.id} className="py-2.5 px-3 text-zinc-200">
                          {formatDuration(item.durationSec)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Views</td>
                      {items.map((item) => (
                        <td key={item.id} className="py-2.5 px-3 text-zinc-200">
                          {formatCompactNumber(item.views)}
                          {item.metricsAreUserProvided && item.views != null ? ' (User)' : ''}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Likes / Comments</td>
                      {items.map((item) => (
                        <td key={item.id} className="py-2.5 px-3 text-zinc-200">
                          {formatCompactNumber(item.likes)} / {formatCompactNumber(item.comments)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Hook & Editing</td>
                      {items.map((item) => (
                        <td key={item.id} className="py-2.5 px-3 text-zinc-300">
                          <div>{item.hookText || item.hookCategory || 'N/A'}</div>
                          <div className="text-[11px] text-zinc-500">{item.editingStyle || 'N/A'}</div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Audio</td>
                      {items.map((item) => (
                        <td key={item.id} className="py-2.5 px-3 text-zinc-300">
                          {item.audioName || 'N/A'}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        {items.length >= 2 && (
          <div className="p-4 border-t border-white/10 bg-[#0c0e13] flex flex-wrap items-center justify-end gap-2">
            <Link
              href={buildContextHref(VERIFIED_ROUTES.aiAssistant, {
                workspaceId,
                trendTitle: items.map((i) => i.title).join(' vs '),
                task: 'multimodal_analysis',
              })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-medium text-white transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Analyze in AI Assistant
            </Link>
            <Link
              href={buildContextHref(VERIFIED_ROUTES.newProject, {
                workspaceId,
                title: `Concept: ${items[0].title}`,
              })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] hover:border-violet-500/40 px-3.5 py-2 text-xs font-medium text-zinc-200 transition"
            >
              <FolderPlus className="w-3.5 h-3.5 text-violet-400" />
              Create Project
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
