'use client';

import React, { useState } from 'react';
import { X, Calculator, Info } from 'lucide-react';
import { type CampaignRecord, formatCurrency } from './campaignConstants';

interface CampaignCalculatorModalProps {
  open: boolean;
  campaign?: CampaignRecord | null;
  onClose: () => void;
}

export default function CampaignCalculatorModal({
  open,
  campaign,
  onClose,
}: CampaignCalculatorModalProps) {
  const [model, setModel] = useState<'views' | 'fixed' | 'per_video' | 'hybrid'>(() => {
    if (!campaign) return 'views';
    if (campaign.payoutModel === 'CPM Views') return 'views';
    if (campaign.payoutModel === 'Fixed Per Clip') return 'fixed';
    return 'hybrid';
  });
  const [currency, setCurrency] = useState(campaign?.currency || 'USD');
  const [ratePer1k, setRatePer1k] = useState(String(campaign?.ratePer1kViews ?? 4));
  const [totalViews, setTotalViews] = useState('50000');
  const [eligiblePct, setEligiblePct] = useState('80');
  const [videoCount, setVideoCount] = useState('2');
  const [fixedPerVideo, setFixedPerVideo] = useState(String(campaign?.baseRate ?? 100));
  const [expenses, setExpenses] = useState('0');

  if (!open) return null;

  const safeNum = (v: string, max?: number) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return 0;
    return typeof max === 'number' ? Math.min(n, max) : n;
  };

  const nVideos = Math.max(0, Math.floor(safeNum(videoCount)));
  const nViews = safeNum(totalViews);
  const nEligiblePct = safeNum(eligiblePct, 100);
  const nRate1k = safeNum(ratePer1k);
  const nFixed = safeNum(fixedPerVideo);
  const nExpenses = safeNum(expenses);

  const eligibleViews = nViews * (nEligiblePct / 100);
  const viewsReward = (eligibleViews / 1000) * nRate1k;
  const fixedReward = nFixed * nVideos;

  let grossReward = 0;
  if (model === 'views') grossReward = viewsReward;
  else if (model === 'fixed' || model === 'per_video') grossReward = fixedReward;
  else grossReward = fixedReward + viewsReward;

  // Apply genuine campaign caps if present
  let cappedNotice: string | null = null;
  if (typeof campaign?.maxRewardPerCreator === 'number' && campaign.maxRewardPerCreator > 0) {
    if (grossReward > campaign.maxRewardPerCreator) {
      grossReward = campaign.maxRewardPerCreator;
      cappedNotice = `Capped at creator maximum (${formatCurrency(campaign.maxRewardPerCreator, currency)})`;
    }
  }
  if (typeof campaign?.remainingBudget === 'number' && campaign.remainingBudget >= 0) {
    if (grossReward > campaign.remainingBudget) {
      grossReward = campaign.remainingBudget;
      cappedNotice = `Capped at remaining campaign budget (${formatCurrency(campaign.remainingBudget, currency)})`;
    }
  }

  const perVideoReward = nVideos > 0 ? grossReward / nVideos : 0;
  const netReward = grossReward - nExpenses;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#121215] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-violet-400" />
            <div>
              <h2 className="text-base font-bold text-white">Reward Estimator</h2>
              <p className="text-[11px] text-zinc-400">
                {campaign ? `Estimating for: ${campaign.title}` : 'Frontend-only estimate calculator'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
            aria-label="Close calculator"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-200">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Estimate Only:</strong> Calculator outputs are hypothetical projections and are never included in actual approved or received earnings.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Reward Model</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value as typeof model)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              >
                <option value="views">Views-Based (CPM)</option>
                <option value="fixed">Fixed Payment</option>
                <option value="per_video">Per Approved Video</option>
                <option value="hybrid">Hybrid (Base + Views)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Currency (No FX conversion)</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="INR">INR (₹)</option>
              </select>
            </div>

            {(model === 'views' || model === 'hybrid') && (
              <>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Rate per 1,000 Eligible Views
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={ratePer1k}
                    onChange={(e) => setRatePer1k(e.target.value)}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Expected Total Views</label>
                  <input
                    type="number"
                    min="0"
                    value={totalViews}
                    onChange={(e) => setTotalViews(e.target.value)}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Estimated Eligible Views (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={eligiblePct}
                    onChange={(e) => setEligiblePct(e.target.value)}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                  />
                </div>
              </>
            )}

            {(model === 'fixed' || model === 'per_video' || model === 'hybrid') && (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  Base / Per Approved Video
                </label>
                <input
                  type="number"
                  min="0"
                  value={fixedPerVideo}
                  onChange={(e) => setFixedPerVideo(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Planned / Approved Videos</label>
              <input
                type="number"
                min="0"
                value={videoCount}
                onChange={(e) => setVideoCount(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Optional Production Expenses
              </label>
              <input
                type="number"
                min="0"
                value={expenses}
                onChange={(e) => setExpenses(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {/* Outputs */}
          <div className="rounded-xl border border-violet-500/30 bg-[#0c0e13] p-4 space-y-2.5">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-zinc-500 block text-[10px]">Estimated Eligible Views</span>
                <span className="text-white font-semibold">
                  {Math.round(eligibleViews).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px]">Est. Reward / Video</span>
                <span className="text-white font-semibold">
                  {formatCurrency(perVideoReward, currency)}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px]">Estimated Gross Reward</span>
                <span className="text-lg font-bold text-violet-300">
                  {formatCurrency(grossReward, currency)}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px]">Est. Net Before Taxes</span>
                <span className="text-lg font-bold text-emerald-300">
                  {formatCurrency(netReward, currency)}
                </span>
              </div>
            </div>
            {cappedNotice && <p className="text-[11px] text-amber-300">{cappedNotice}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
