'use client';

import React from 'react';
import Link from 'next/link';
import { X, AlertTriangle, Sparkles, FolderPlus, Calculator, Trash2 } from 'lucide-react';
import {
  type CampaignRecord,
  VERIFIED_ROUTES,
  buildSafeHref,
  formatCurrency,
} from './campaignConstants';

interface CampaignComparisonDrawerProps {
  open: boolean;
  items: CampaignRecord[];
  workspaceId?: string;
  onClose: () => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onOpenCalculator: (campaign: CampaignRecord) => void;
}

export default function CampaignComparisonDrawer({
  open,
  items,
  workspaceId,
  onClose,
  onRemoveItem,
  onClearAll,
  onOpenCalculator,
}: CampaignComparisonDrawerProps) {
  if (!open) return null;

  const mixedModels = new Set(items.map((i) => i.payoutModel)).size > 1;
  const mixedCurrencies = new Set(items.map((i) => i.currency || 'USD')).size > 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Campaign Comparison ({items.length}/4)
            </h2>
            <p className="text-xs text-zinc-400">
              Compare payout models, requirements, budgets, and deadlines side-by-side.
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

        <div className="flex-1 overflow-auto p-4 sm:p-5 space-y-4">
          {items.length < 2 ? (
            <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-8 text-center space-y-2">
              <p className="text-sm font-medium text-zinc-200">
                Select 2 to 4 campaigns to compare
              </p>
              <p className="text-xs text-zinc-500">
                Click &ldquo;Compare&rdquo; on any campaign card in Discover or Saved Campaigns.
              </p>
            </div>
          ) : (
            <>
              {(mixedModels || mixedCurrencies) && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    {mixedModels &&
                      'Incompatible payment models: Fixed-payment and views-based (CPM) campaigns cannot be compared as directly equivalent. '}
                    {mixedCurrencies && 'Multiple currencies detected without exchange conversion.'}
                  </span>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="py-2.5 pr-4 text-zinc-500 font-medium w-40">Attribute</th>
                      {items.map((c) => (
                        <th key={c._id} className="py-2.5 px-3 text-white font-semibold min-w-[200px]">
                          <div className="flex items-start justify-between gap-2">
                            <Link href={`/campaigns/${c._id}`} className="hover:text-violet-300 line-clamp-2">
                              {c.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(c._id)}
                              className="text-zinc-500 hover:text-rose-400 shrink-0"
                              aria-label={`Remove ${c.title}`}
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
                      <td className="py-2.5 pr-4 text-zinc-500">Brand &amp; Source</td>
                      {items.map((c) => (
                        <td key={c._id} className="py-2.5 px-3 text-zinc-200">
                          {c.brand} · <span className="text-zinc-400">{c.source}</span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Niche &amp; Difficulty</td>
                      {items.map((c) => (
                        <td key={c._id} className="py-2.5 px-3 text-zinc-200">
                          {c.category} · {c.difficulty}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Payment Model</td>
                      {items.map((c) => (
                        <td key={c._id} className="py-2.5 px-3 text-violet-300 font-medium">
                          {c.payoutModel}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Base / CPM Rate</td>
                      {items.map((c) => (
                        <td key={c._id} className="py-2.5 px-3 text-zinc-200">
                          {formatCurrency(c.baseRate, c.currency)}
                          {c.ratePer1kViews ? ` + ${formatCurrency(c.ratePer1kViews, c.currency)}/1k` : ''}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Pool &amp; Aspect Ratio</td>
                      {items.map((c) => (
                        <td key={c._id} className="py-2.5 px-3 text-zinc-300">
                          {c.estPool || 'N/A'} · {c.aspectRatio}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Deadline</td>
                      {items.map((c) => (
                        <td key={c._id} className="py-2.5 px-3 text-amber-300">
                          {c.deadlineDays ? `${c.deadlineDays} days left` : 'N/A'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Actions</td>
                      {items.map((c) => (
                        <td key={c._id} className="py-2.5 px-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenCalculator(c)}
                              className="inline-flex items-center gap-1 rounded bg-white/10 hover:bg-white/15 px-2 py-1 text-[11px] text-zinc-200"
                            >
                              <Calculator className="w-3 h-3" />
                              Estimate
                            </button>
                            <Link
                              href={buildSafeHref(VERIFIED_ROUTES.newProject, {
                                campaignId: c._id,
                                workspaceId,
                              })}
                              className="inline-flex items-center gap-1 rounded bg-violet-600/80 hover:bg-violet-500 px-2 py-1 text-[11px] text-white"
                            >
                              <FolderPlus className="w-3 h-3" />
                              Project
                            </Link>
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {items.length >= 2 && (
          <div className="p-4 border-t border-white/10 bg-[#0c0e13] flex justify-end gap-2">
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.aiAssistant, {
                workspaceId,
                task: 'document_analysis',
              })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-medium text-white"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Compare in AI Assistant
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
