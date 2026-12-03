'use client';

import React from 'react';
import { X, AlertTriangle, Trash2 } from 'lucide-react';
import { type UnifiedAccountView } from './channelConstants';

interface AccountComparisonDrawerProps {
  open: boolean;
  accounts: UnifiedAccountView[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

export default function AccountComparisonDrawer({
  open,
  accounts,
  onClose,
  onRemove,
  onClearAll,
}: AccountComparisonDrawerProps) {
  if (!open) return null;

  const mixedPlatforms = new Set(accounts.map((a) => a.platformLabel)).size > 1;
  const mixedSources = new Set(accounts.map((a) => a.statsSourceLabel)).size > 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Account Comparison ({accounts.length}/4)
            </h2>
            <p className="text-xs text-zinc-400">
              Compare available statistics, connection status, and capabilities side-by-side.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {accounts.length > 0 && (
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
          {accounts.length < 2 ? (
            <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-8 text-center space-y-2">
              <p className="text-sm font-medium text-zinc-200">
                Select 2 to 4 accounts to compare
              </p>
              <p className="text-xs text-zinc-500">
                Click &ldquo;Compare&rdquo; on any account card in My Accounts.
              </p>
            </div>
          ) : (
            <>
              {(mixedPlatforms || mixedSources) && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    {mixedPlatforms &&
                      'Cross-platform comparison: YouTube subscribers, Instagram followers, and TikTok followers are defined differently and are not equivalent. '}
                    {mixedSources &&
                      'Mixed data sources: API-reported public stats and user-reported numbers are labeled separately.'}
                  </span>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="py-2.5 pr-4 text-zinc-500 font-medium w-40">Attribute</th>
                      {accounts.map((a) => (
                        <th key={a.id} className="py-2.5 px-3 text-white font-semibold min-w-[200px]">
                          <div className="flex items-start justify-between gap-2">
                            <span>{a.accountName}</span>
                            <button
                              type="button"
                              onClick={() => onRemove(a.id)}
                              className="text-zinc-500 hover:text-rose-400 shrink-0"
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
                      <td className="py-2.5 pr-4 text-zinc-500">Platform</td>
                      {accounts.map((a) => (
                        <td key={a.id} className="py-2.5 px-3 text-violet-300">
                          {a.platformLabel}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Record / Auth Status</td>
                      {accounts.map((a) => (
                        <td key={a.id} className="py-2.5 px-3 text-zinc-200">
                          {a.statusLabel}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Followers / Subscribers</td>
                      {accounts.map((a) => (
                        <td key={a.id} className="py-2.5 px-3 text-zinc-200">
                          {a.followersDisplay}{' '}
                          <span className="text-[10px] text-zinc-500">({a.statsSourceLabel})</span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Total Views / Videos</td>
                      {accounts.map((a) => (
                        <td key={a.id} className="py-2.5 px-3 text-zinc-300">
                          {a.totalViewsDisplay} / {a.videoCountDisplay}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-zinc-500">Publishing Capability</td>
                      {accounts.map((a) => (
                        <td key={a.id} className="py-2.5 px-3 text-amber-300">
                          Manual Only (OAuth Pending)
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
