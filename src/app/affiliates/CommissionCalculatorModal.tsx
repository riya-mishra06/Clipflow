'use client';

import React, { useState } from 'react';
import { X, Calculator, Info } from 'lucide-react';
import {
  type AffiliateProduct,
  type CommissionModel,
  formatMoney,
} from './affiliateConstants';

interface CommissionCalculatorModalProps {
  open: boolean;
  product?: AffiliateProduct | null;
  onClose: () => void;
}

export default function CommissionCalculatorModal({
  open,
  product,
  onClose,
}: CommissionCalculatorModalProps) {
  const [model, setModel] = useState<CommissionModel>(product?.commissionModel || 'Percentage');
  const [currency, setCurrency] = useState<string>(product?.currency || 'INR');
  const [productPrice, setProductPrice] = useState<string>(
    product?.price != null ? String(product.price) : '1500',
  );
  const [commissionPercent, setCommissionPercent] = useState<string>(
    product?.commissionPercent != null ? String(product.commissionPercent) : '10',
  );
  const [fixedCommission, setFixedCommission] = useState<string>(
    product?.fixedCommission != null ? String(product.fixedCommission) : '150',
  );
  const [renewalMonths, setRenewalMonths] = useState<string>('3');
  const [contentViews, setContentViews] = useState<string>('50000');
  const [ctrPct, setCtrPct] = useState<string>('2.0');
  const [convPct, setConvPct] = useState<string>('3.0');
  const [eligiblePct, setEligiblePct] = useState<string>('90');
  const [cancelPct, setCancelPct] = useState<string>('10');
  const [expenses, setExpenses] = useState<string>('0');

  if (!open) return null;

  const safeNum = (raw: string, max?: number) => {
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return 0;
    return typeof max === 'number' ? Math.min(n, max) : n;
  };

  const nViews = safeNum(contentViews);
  const nCtr = safeNum(ctrPct, 100);
  const nConv = safeNum(convPct, 100);
  const nEligible = safeNum(eligiblePct, 100);
  const nCancel = safeNum(cancelPct, 100);
  const nPrice = safeNum(productPrice);
  const nCommPct = safeNum(commissionPercent, 100);
  const nFixed = safeNum(fixedCommission);
  const nMonths = Math.max(1, safeNum(renewalMonths));
  const nExpenses = safeNum(expenses);

  const estimatedClicks = nViews * (nCtr / 100);
  const estimatedConversions = estimatedClicks * (nConv / 100);
  const estimatedEligibleConversions =
    estimatedConversions * (nEligible / 100) * (1 - nCancel / 100);

  let commissionPerConversion = 0;
  if (model === 'Percentage') {
    commissionPerConversion = nPrice * (nCommPct / 100);
  } else if (model === 'Fixed per Sale' || model === 'CPA' || model === 'CPL') {
    commissionPerConversion = nFixed;
  } else if (model === 'Recurring') {
    commissionPerConversion = nPrice * (nCommPct / 100) * nMonths;
  } else {
    // Hybrid
    commissionPerConversion = nFixed + nPrice * (nCommPct / 100);
  }

  const estimatedGrossCommission = estimatedEligibleConversions * commissionPerConversion;
  const estimatedNetCommission = estimatedGrossCommission - nExpenses;
  const rpmPer1k = nViews > 0 ? (estimatedGrossCommission / nViews) * 1000 : 0;
  const breakEvenConversions =
    nExpenses > 0 && commissionPerConversion > 0
      ? Math.ceil(nExpenses / commissionPerConversion)
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-violet-400" />
            <div>
              <h2 className="text-base font-bold text-white">Affiliate Commission Calculator</h2>
              <p className="text-[11px] text-zinc-400">
                {product ? `Estimating for: ${product.title}` : 'Illustrative user-entered assumptions'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
            aria-label="Close commission calculator"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-200">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Estimate Only (Illustrative Assumptions):</strong> All CTR, conversion, eligibility, and cancellation rates are user-entered estimates. Results are never added to actual or approved commissions.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Commission Model</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value as CommissionModel)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
              >
                <option value="Percentage">Percentage-Based</option>
                <option value="Fixed per Sale">Fixed Commission per Sale</option>
                <option value="CPA">Cost per Action (CPA)</option>
                <option value="CPL">Cost per Lead (CPL)</option>
                <option value="Recurring">Recurring Commission</option>
                <option value="Hybrid">Hybrid Commission</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Currency (No FX)</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Product / Order Value</label>
              <input
                type="number"
                min="0"
                value={productPrice}
                onChange={(e) => setProductPrice(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
              />
            </div>

            {(model === 'Percentage' || model === 'Recurring' || model === 'Hybrid') && (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Commission % (0-100)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={commissionPercent}
                  onChange={(e) => setCommissionPercent(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
                />
              </div>
            )}

            {(model === 'Fixed per Sale' ||
              model === 'CPA' ||
              model === 'CPL' ||
              model === 'Hybrid') && (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Fixed Commission</label>
                <input
                  type="number"
                  min="0"
                  value={fixedCommission}
                  onChange={(e) => setFixedCommission(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
                />
              </div>
            )}

            {model === 'Recurring' && (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  Assumed Renewal Months (Uncertain)
                </label>
                <input
                  type="number"
                  min="1"
                  value={renewalMonths}
                  onChange={(e) => setRenewalMonths(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Expected Content Views</label>
              <input
                type="number"
                min="0"
                value={contentViews}
                onChange={(e) => setContentViews(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Assumed CTR % (0-100)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={ctrPct}
                onChange={(e) => setCtrPct(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Assumed Conversion % (0-100)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={convPct}
                onChange={(e) => setConvPct(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Eligible Conversion % (0-100)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={eligiblePct}
                onChange={(e) => setEligiblePct(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">
                Est. Return/Cancel % (0-100)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={cancelPct}
                onChange={(e) => setCancelPct(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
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
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="rounded-xl border border-violet-500/30 bg-[#0c0e13] p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-zinc-500 block text-[10px]">Estimated Clicks</span>
              <span className="text-white font-semibold">{estimatedClicks.toFixed(1)}</span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[10px]">Est. Raw Conversions</span>
              <span className="text-white font-semibold">{estimatedConversions.toFixed(1)}</span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[10px]">Est. Eligible Conversions</span>
              <span className="text-white font-semibold">
                {estimatedEligibleConversions.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[10px]">Commission / Conversion</span>
              <span className="text-white font-semibold">
                {formatMoney(commissionPerConversion, currency)}
              </span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[10px]">Est. Gross Commission</span>
              <span className="text-base font-bold text-violet-300">
                {formatMoney(estimatedGrossCommission, currency)}
              </span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[10px]">Est. Net Commission</span>
              <span className="text-base font-bold text-emerald-300">
                {formatMoney(estimatedNetCommission, currency)}
              </span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[10px]">Est. Earnings / 1k Views</span>
              <span className="text-white font-semibold">{formatMoney(rpmPer1k, currency)}</span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[10px]">Break-even Conversions</span>
              <span className="text-white font-semibold">
                {breakEvenConversions !== null ? breakEvenConversions : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
