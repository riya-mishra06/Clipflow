'use client';

import React from 'react';
import Link from 'next/link';
import { X, AlertTriangle, Calculator, Sparkles, FolderPlus, Trash2 } from 'lucide-react';
import {
  type AffiliateProduct,
  VERIFIED_ROUTES,
  buildSafeHref,
  formatMoney,
} from './affiliateConstants';

interface ProductComparisonDrawerProps {
  open: boolean;
  items: AffiliateProduct[];
  workspaceId?: string;
  onClose: () => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onOpenCalculator: (product: AffiliateProduct) => void;
}

export default function ProductComparisonDrawer({
  open,
  items,
  workspaceId,
  onClose,
  onRemoveItem,
  onClearAll,
  onOpenCalculator,
}: ProductComparisonDrawerProps) {
  if (!open) return null;

  const mixedCurrencies = new Set(items.map((i) => i.currency)).size > 1;
  const mixedModels = new Set(items.map((i) => i.commissionModel)).size > 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Product Comparison ({items.length}/4)
            </h2>
            <p className="text-xs text-zinc-400">
              Compare prices, commission models, availability, and restrictions side-by-side.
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
                Select 2 to 4 products to compare
              </p>
              <p className="text-xs text-zinc-500">
                Click &ldquo;Compare&rdquo; on any product card.
              </p>
            </div>
          ) : (
            <>
              {(mixedCurrencies || mixedModels) && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    {mixedCurrencies &&
                      'Different currencies detected without verified FX conversion. '}
                    {mixedModels &&
                      'Different commission models (e.g., percentage vs fixed) are not directly equivalent.'}
                  </span>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="py-2.5 pr-4 text-zinc-500 font-medium w-40">Attribute</th>
                      {items.map((p) => (
                        <th key={p.id} className="py-2.5 px-3 text-white font-semibold min-w-[200px]">
                          <div className="flex items-start justify-between gap-2">
                            <Link href={`/affiliates/${p.id}`} className="hover:text-violet-300 line-clamp-2">
                              {p.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(p.id)}
                              className="text-zinc-500 hover:text-rose-400 shrink-0"
                              aria-label={`Remove ${p.title}`}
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
                      <td className="py-2.5 pr-4 text-zinc-500">Brand &amp; Merchant</td>
                      {items.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 text-zinc-200">
                          {p.brand} · {p.merchant}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Category &amp; Source</td>
                      {items.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 text-zinc-200">
                          {p.category} · <span className="text-violet-300">{p.affiliateSource}</span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Price</td>
                      {items.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 text-zinc-200">
                          {formatMoney(p.price, p.currency)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Commission</td>
                      {items.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 text-emerald-300">
                          {p.commissionModel}:{' '}
                          {p.commissionPercent != null
                            ? `${p.commissionPercent}%`
                            : p.fixedCommission != null
                              ? formatMoney(p.fixedCommission, p.currency)
                              : 'N/A'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Availability</td>
                      {items.map((p) => (
                        <td key={p.id} className="py-2.5 px-3 text-zinc-300">
                          {p.availability}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Actions</td>
                      {items.map((p) => (
                        <td key={p.id} className="py-2.5 px-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenCalculator(p)}
                              className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-1 text-[11px] text-zinc-200"
                            >
                              <Calculator className="w-3 h-3" />
                              Estimate
                            </button>
                            <Link
                              href={buildSafeHref(VERIFIED_ROUTES.newProject, {
                                productId: p.id,
                                workspaceId,
                              })}
                              className="inline-flex items-center gap-1 rounded bg-violet-600/80 px-2 py-1 text-[11px] text-white"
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
          <div className="p-4 border-t border-white/10 bg-[#0c0e13] flex justify-end">
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.aiAssistant, {
                workspaceId,
                task: 'document_analysis',
              })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-medium text-white"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Compare Angles in AI Assistant
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
