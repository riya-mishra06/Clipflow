'use client';

import React, { useState } from 'react';
import { X, AlertCircle, CheckCircle2, Upload, Info } from 'lucide-react';
import {
  type ManualIncomeRecord,
  type IncomeCategory,
  type IncomeStatus,
  type ManualExpenseRecord,
  type ExpenseCategory,
  type ExpensePaymentStatus,
  type BudgetRecord,
  type BudgetType,
  type BudgetPeriod,
  type ManualPaymentRecord,
  type PaymentTargetKind,
  type PaymentSettlementType,
  type WorkspaceApiRecord,
  type ProjectApiRecord,
  type CampaignApiRecord,
  INCOME_CATEGORIES,
  INCOME_STATUSES,
  EXPENSE_CATEGORIES,
  BUDGET_TYPES,
  SUPPORTED_CURRENCIES,
  formatCurrency,
} from './financeConstants';
import { calcNetIncome, parseCsvRfc4180 } from './financeMetrics';

/* ========================================================================== */
/* 1. MANUAL INCOME MODAL                                                     */
/* ========================================================================== */

export function ManualIncomeModal({
  open,
  workspaces,
  projects,
  campaigns,
  existingRecords,
  editingRecord,
  onClose,
  onSave,
}: {
  open: boolean;
  workspaces: WorkspaceApiRecord[];
  projects: ProjectApiRecord[];
  campaigns: CampaignApiRecord[];
  existingRecords: ManualIncomeRecord[];
  editingRecord?: ManualIncomeRecord | null;
  onClose: () => void;
  onSave: (rec: ManualIncomeRecord) => void;
}) {
  const [title, setTitle] = useState(editingRecord?.title || '');
  const [category, setCategory] = useState<IncomeCategory>(editingRecord?.category || 'Campaign Rewards');
  const [sourceName, setSourceName] = useState(editingRecord?.sourceName || '');
  const [platform, setPlatform] = useState(editingRecord?.platform || 'YouTube');
  const [workspaceId, setWorkspaceId] = useState(editingRecord?.workspaceId || '');
  const [projectId, setProjectId] = useState(editingRecord?.projectId || '');
  const [campaignId, setCampaignId] = useState(editingRecord?.campaignId || '');
  const [grossStr, setGrossStr] = useState(editingRecord ? String(editingRecord.grossAmount) : '');
  const [feesStr, setFeesStr] = useState(editingRecord?.fees != null ? String(editingRecord.fees) : '');
  const [feesZero, setFeesZero] = useState(Boolean(editingRecord?.feesConfirmedZero));
  const [currency, setCurrency] = useState(editingRecord?.currency || 'USD');
  const [incomeDate, setIncomeDate] = useState(editingRecord?.incomeDate || new Date().toISOString().slice(0, 10));
  const [expectedDate, setExpectedDate] = useState(editingRecord?.expectedPaymentDate || '');
  const [receivedDate, setReceivedDate] = useState(editingRecord?.receivedDate || '');
  const [paymentStatus, setPaymentStatus] = useState<IncomeStatus>(editingRecord?.paymentStatus || 'Recorded');
  const [externalRef, setExternalRef] = useState(editingRecord?.externalRef || '');
  const [notes, setNotes] = useState(editingRecord?.notes || '');
  const [isCorrection, setIsCorrection] = useState(Boolean(editingRecord?.isCorrectionOrRefund));
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const parsedGross = grossStr.trim() === '' ? NaN : Number(grossStr);
  const parsedFees = feesStr.trim() === '' ? null : Number(feesStr);
  const previewNet = Number.isFinite(parsedGross)
    ? calcNetIncome(parsedGross, parsedFees, feesZero, currency)
    : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError('Income title is required.');
    if (!Number.isFinite(parsedGross)) return setError('Valid gross amount is required.');
    if (!isCorrection && parsedGross < 0) {
      return setError('Ordinary income cannot be negative. Enable Correction/Refund for negative adjustments.');
    }
    if (parsedFees != null && (!Number.isFinite(parsedFees) || parsedFees < 0)) {
      return setError('Fees must be a non-negative number.');
    }
    if (!incomeDate) return setError('Income date is required.');
    if (expectedDate && expectedDate < incomeDate) {
      return setError('Expected payment date cannot be earlier than income date.');
    }

    const dup = existingRecords.some(
      (r) =>
        r.id !== editingRecord?.id &&
        r.title.trim().toLowerCase() === title.trim().toLowerCase() &&
        r.category === category &&
        r.incomeDate === incomeDate &&
        r.currency === currency,
    );
    if (dup) {
      return setError('Duplicate detected: an income record with this title, category, date, and currency already exists.');
    }

    onSave({
      id: editingRecord?.id || `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      category,
      sourceName: sourceName.trim() || category,
      platform,
      workspaceId: workspaceId || undefined,
      projectId: projectId || undefined,
      campaignId: campaignId || undefined,
      grossAmount: parsedGross,
      fees: parsedFees,
      feesConfirmedZero: feesZero,
      currency,
      incomeDate,
      expectedPaymentDate: expectedDate || undefined,
      receivedDate: receivedDate || undefined,
      paymentStatus,
      externalRef: externalRef.trim() || undefined,
      notes: notes.trim() || undefined,
      isCorrectionOrRefund: isCorrection,
      verification: 'User-Reported — Not Externally Verified',
      sourceOrigin: editingRecord?.sourceOrigin || 'manual_entry',
      createdAt: editingRecord?.createdAt || new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              {editingRecord ? 'Edit Manual Income' : 'Add Manual Income'}
            </h2>
            <p className="text-[11px] text-amber-300">
              Session-Only · User-Reported — Not Externally Verified
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Income Title *</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Brand Reel Sponsorship"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as IncomeCategory)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                {INCOME_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Income Source</span>
              <input
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="Sponsor / Network"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Platform</span>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="YouTube">YouTube</option>
                <option value="Instagram">Instagram</option>
                <option value="TikTok">TikTok</option>
                <option value="Facebook">Facebook</option>
                <option value="Direct">Direct / Other</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Gross Amount *</span>
              <input
                type="number"
                step="0.01"
                value={grossStr}
                onChange={(e) => setGrossStr(e.target.value)}
                placeholder="1000.00"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Fees / Deductions</span>
              <input
                type="number"
                step="0.01"
                value={feesStr}
                disabled={feesZero}
                onChange={(e) => setFeesStr(e.target.value)}
                placeholder="Leave blank if unknown"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white disabled:opacity-50"
              />
            </label>
            <div className="space-y-1 flex flex-col justify-end">
              <label className="inline-flex items-center gap-2 text-zinc-300 py-2">
                <input
                  type="checkbox"
                  checked={feesZero}
                  onChange={(e) => {
                    setFeesZero(e.target.checked);
                    if (e.target.checked) setFeesStr('0');
                  }}
                />
                <span>Confirm fees = 0</span>
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#0c0e13] px-3 py-2 flex items-center justify-between text-xs">
            <span className="text-zinc-400">Calculated Net Income (Gross − Fees):</span>
            <span className="font-mono font-semibold text-white">
              {previewNet != null ? formatCurrency(previewNet, currency) : 'Not Available (fees unconfirmed)'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Income Date *</span>
              <input
                type="date"
                value={incomeDate}
                onChange={(e) => setIncomeDate(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Expected Payment Date</span>
              <input
                type="date"
                value={expectedDate}
                onChange={(e) => setExpectedDate(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Received Date</span>
              <input
                type="date"
                value={receivedDate}
                onChange={(e) => setReceivedDate(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Payment Status</span>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as IncomeStatus)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                {INCOME_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Workspace</span>
              <select
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="">None</option>
                {workspaces.map((w) => (
                  <option key={w._id} value={w._id}>{w.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Linked Project</span>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="">None</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.title || p.name || p._id}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Linked Campaign</span>
              <select
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="">None</option>
                {campaigns.map((c) => (
                  <option key={c._id} value={c._id}>{c.title}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">External Reference #</span>
              <input
                value={externalRef}
                onChange={(e) => setExternalRef(e.target.value)}
                placeholder="Invoice / Reference ID (never enter bank/card #)"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
          </div>

          <label className="inline-flex items-center gap-2 text-zinc-300">
            <input
              type="checkbox"
              checked={isCorrection}
              onChange={(e) => setIsCorrection(e.target.checked)}
            />
            <span>Refund / Correction Adjustment (allows negative value)</span>
          </label>

          <label className="block space-y-1">
            <span className="text-zinc-400">Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-zinc-300">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 font-medium text-white">
              {editingRecord ? 'Update Income' : 'Save Income'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 2. MANUAL EXPENSE MODAL                                                    */
/* ========================================================================== */

export function ManualExpenseModal({
  open,
  workspaces,
  projects,
  existingRecords,
  editingRecord,
  onClose,
  onSave,
}: {
  open: boolean;
  workspaces: WorkspaceApiRecord[];
  projects: ProjectApiRecord[];
  existingRecords: ManualExpenseRecord[];
  editingRecord?: ManualExpenseRecord | null;
  onClose: () => void;
  onSave: (rec: ManualExpenseRecord) => void;
}) {
  const [title, setTitle] = useState(editingRecord?.title || '');
  const [category, setCategory] = useState<ExpenseCategory>(editingRecord?.category || 'Production Expenses');
  const [vendor, setVendor] = useState(editingRecord?.vendor || '');
  const [amountStr, setAmountStr] = useState(editingRecord ? String(editingRecord.amount) : '');
  const [currency, setCurrency] = useState(editingRecord?.currency || 'USD');
  const [expenseDate, setExpenseDate] = useState(editingRecord?.expenseDate || new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(editingRecord?.dueDate || '');
  const [paymentStatus, setPaymentStatus] = useState<ExpensePaymentStatus>(
    editingRecord?.paymentStatus || 'Paid — User Reported',
  );
  const [workspaceId, setWorkspaceId] = useState(editingRecord?.workspaceId || '');
  const [projectId, setProjectId] = useState(editingRecord?.projectId || '');
  const [isRecurring, setIsRecurring] = useState(Boolean(editingRecord?.isRecurring));
  const [isCorrection, setIsCorrection] = useState(Boolean(editingRecord?.isCorrectionOrRefund));
  const [paymentRef, setPaymentRef] = useState(editingRecord?.paymentRef || '');
  const [notes, setNotes] = useState(editingRecord?.notes || '');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError('Expense title is required.');
    const amt = amountStr.trim() === '' ? NaN : Number(amountStr);
    if (!Number.isFinite(amt)) return setError('Valid expense amount is required.');
    if (!isCorrection && amt < 0) {
      return setError('Ordinary expenses cannot be negative. Enable Correction/Refund for expense refunds.');
    }
    if (!expenseDate) return setError('Expense date is required.');

    const dup = existingRecords.some(
      (r) =>
        r.id !== editingRecord?.id &&
        r.title.trim().toLowerCase() === title.trim().toLowerCase() &&
        r.category === category &&
        r.expenseDate === expenseDate &&
        r.currency === currency,
    );
    if (dup) {
      return setError('Duplicate detected: an expense with this title, category, date, and currency already exists.');
    }

    onSave({
      id: editingRecord?.id || `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      category,
      vendor: vendor.trim() || 'Manual Vendor',
      amount: amt,
      currency,
      expenseDate,
      dueDate: dueDate || undefined,
      paidDate: paymentStatus === 'Paid — User Reported' ? expenseDate : undefined,
      paymentStatus,
      workspaceId: workspaceId || undefined,
      projectId: projectId || undefined,
      isRecurring,
      isCorrectionOrRefund: isCorrection,
      paymentRef: paymentRef.trim() || undefined,
      notes: notes.trim() || undefined,
      verification: 'User-Reported — Not Externally Verified',
      sourceOrigin: editingRecord?.sourceOrigin || 'manual_entry',
      createdAt: editingRecord?.createdAt || new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              {editingRecord ? 'Edit Manual Expense' : 'Add Manual Expense'}
            </h2>
            <p className="text-[11px] text-amber-300">
              Session-Only · User-Reported — Never enter card numbers, bank credentials, CVV, or PINs
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Expense Title *</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Studio Lighting Rental"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Vendor</span>
              <input
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder="Vendor / Service"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Amount *</span>
              <input
                type="number"
                step="0.01"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="150.00"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Expense Date *</span>
              <input
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Due Date</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Payment Status</span>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as ExpensePaymentStatus)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="Paid — User Reported">Paid — User Reported</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Overdue">Overdue</option>
                <option value="Refunded">Refunded</option>
                <option value="Corrected">Corrected</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Workspace</span>
              <select
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="">None</option>
                {workspaces.map((w) => (
                  <option key={w._id} value={w._id}>{w.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Project</span>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="">None</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.title || p.name || p._id}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Receipt / Ref #</span>
              <input
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="Receipt ID"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 text-zinc-300">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
              />
              <span>Recurring Expense</span>
            </label>
            <label className="inline-flex items-center gap-2 text-zinc-300">
              <input
                type="checkbox"
                checked={isCorrection}
                onChange={(e) => setIsCorrection(e.target.checked)}
              />
              <span>Refund / Correction Adjustment</span>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-zinc-400">Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-zinc-300">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 font-medium text-white">
              {editingRecord ? 'Update Expense' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 3. BUDGET CREATION MODAL                                                   */
/* ========================================================================== */

export function BudgetModal({
  open,
  workspaces,
  projects,
  editingBudget,
  onClose,
  onSave,
}: {
  open: boolean;
  workspaces: WorkspaceApiRecord[];
  projects: ProjectApiRecord[];
  editingBudget?: BudgetRecord | null;
  onClose: () => void;
  onSave: (b: BudgetRecord) => void;
}) {
  const [name, setName] = useState(editingBudget?.name || '');
  const [budgetType, setBudgetType] = useState<BudgetType>(editingBudget?.budgetType || 'Overall Monthly Budget');
  const [allocatedStr, setAllocatedStr] = useState(editingBudget ? String(editingBudget.allocatedAmount) : '');
  const [currency, setCurrency] = useState(editingBudget?.currency || 'USD');
  const [period, setPeriod] = useState<BudgetPeriod>(editingBudget?.period || 'Monthly');
  const [startDate, setStartDate] = useState(
    editingBudget?.startDate || `${new Date().toISOString().slice(0, 7)}-01`,
  );
  const [endDate, setEndDate] = useState(
    editingBudget?.endDate || new Date().toISOString().slice(0, 10),
  );
  const [workspaceId, setWorkspaceId] = useState(editingBudget?.workspaceId || '');
  const [projectId, setProjectId] = useState(editingBudget?.projectId || '');
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory | ''>(
    editingBudget?.expenseCategory || '',
  );
  const [warningPct, setWarningPct] = useState(String(editingBudget?.warningThresholdPct ?? 80));
  const [notes, setNotes] = useState(editingBudget?.notes || '');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError('Budget name is required.');
    const alloc = Number(allocatedStr);
    if (!Number.isFinite(alloc) || alloc <= 0) return setError('Allocated amount must be > 0.');
    if (!startDate || !endDate || startDate > endDate) {
      return setError('Start date cannot be after end date.');
    }
    const warn = Number(warningPct);
    if (!Number.isFinite(warn) || warn <= 0 || warn > 100) {
      return setError('Warning threshold must be between 1 and 100%.');
    }

    onSave({
      id: editingBudget?.id || `bdg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      budgetType,
      allocatedAmount: alloc,
      currency,
      period,
      startDate,
      endDate,
      workspaceId: workspaceId || undefined,
      projectId: projectId || undefined,
      expenseCategory: expenseCategory || undefined,
      warningThresholdPct: warn,
      notes: notes.trim() || undefined,
      archived: editingBudget?.archived || false,
      createdAt: editingBudget?.createdAt || new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              {editingBudget ? 'Edit Budget' : 'Create Budget'}
            </h2>
            <p className="text-[11px] text-zinc-400">
              Planned budgets do not count as actual expenses. Frontend-only alerts.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Budget Name *</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Q4 Production Budget"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Budget Type</span>
              <select
                value={budgetType}
                onChange={(e) => setBudgetType(e.target.value as BudgetType)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                {BUDGET_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Allocated Amount *</span>
              <input
                type="number"
                step="0.01"
                value={allocatedStr}
                onChange={(e) => setAllocatedStr(e.target.value)}
                placeholder="1000.00"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Period</span>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as BudgetPeriod)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Annual">Annual</option>
                <option value="Custom">Custom</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Start Date *</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">End Date *</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Warning %</span>
              <input
                type="number"
                value={warningPct}
                onChange={(e) => setWarningPct(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Workspace Scope</span>
              <select
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="">All Workspaces</option>
                {workspaces.map((w) => (
                  <option key={w._id} value={w._id}>{w.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Project Scope</span>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.title || p.name || p._id}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Category Scope</span>
              <select
                value={expenseCategory}
                onChange={(e) => setExpenseCategory(e.target.value as ExpenseCategory | '')}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="">All Categories</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-zinc-400">Notes</span>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-zinc-300">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 font-medium text-white">
              {editingBudget ? 'Update Budget' : 'Save Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 4. PAYMENT SETTLEMENT MODAL (PARTIAL / CORRECTION / REFUND)                */
/* ========================================================================== */

export function PaymentSettlementModal({
  open,
  targetKind,
  targetId,
  targetTitle,
  expectedAmount,
  alreadySettled,
  currency,
  onClose,
  onSave,
}: {
  open: boolean;
  targetKind: PaymentTargetKind;
  targetId: string;
  targetTitle: string;
  expectedAmount: number;
  alreadySettled: number;
  currency: string;
  onClose: () => void;
  onSave: (p: ManualPaymentRecord) => void;
}) {
  const [settlementType, setSettlementType] = useState<PaymentSettlementType>('partial_payment');
  const [amountStr, setAmountStr] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [ackOverpay, setAckOverpay] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const outstanding = expectedAmount - alreadySettled;
  const amt = amountStr.trim() === '' ? NaN : Number(amountStr);
  const isOverpay =
    settlementType !== 'refund' &&
    settlementType !== 'correction' &&
    Number.isFinite(amt) &&
    amt > outstanding;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!Number.isFinite(amt) || amt <= 0) {
      return setError('Enter a valid positive amount.');
    }
    if (isOverpay && !ackOverpay) {
      return setError(
        `Amount exceeds outstanding balance (${formatCurrency(outstanding, currency)}). Switch to Correction or acknowledge Overpayment explicitly.`,
      );
    }
    if (!paymentDate) return setError('Payment date is required.');

    onSave({
      id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      targetKind,
      targetId,
      targetTitle,
      settlementType,
      amount: amt,
      currency,
      paymentDate,
      reference: reference.trim() || undefined,
      notes: notes.trim() || undefined,
      overpaymentAcknowledged: isOverpay ? ackOverpay : undefined,
      verification: 'User-Reported — Not Externally Verified',
      createdAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Record Payment Settlement</h2>
            <p className="text-xs text-zinc-400 truncate">{targetTitle}</p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-3 text-xs space-y-1">
          <div className="flex justify-between">
            <span className="text-zinc-400">Expected:</span>
            <span className="text-white font-mono">{formatCurrency(expectedAmount, currency)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Already Settled:</span>
            <span className="text-emerald-300 font-mono">{formatCurrency(alreadySettled, currency)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span className="text-zinc-300">Outstanding:</span>
            <span className="text-amber-300 font-mono">{formatCurrency(outstanding, currency)}</span>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="text-zinc-400">Settlement Type</span>
            <select
              value={settlementType}
              onChange={(e) => setSettlementType(e.target.value as PaymentSettlementType)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            >
              <option value="partial_payment">Partial Payment</option>
              <option value="payment">Full Settlement Payment</option>
              <option value="refund">Refund (reduces settled total)</option>
              <option value="correction">Payment Correction</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-zinc-400">Amount ({currency}) *</span>
              <input
                type="number"
                step="0.01"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder={String(Math.max(0, outstanding))}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Payment Date *</span>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </label>
          </div>

          {isOverpay && (
            <label className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-amber-200">
              <input
                type="checkbox"
                checked={ackOverpay}
                onChange={(e) => setAckOverpay(e.target.checked)}
                className="mt-0.5"
              />
              <span>Confirm intentional overpayment above remaining {formatCurrency(outstanding, currency)}.</span>
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-zinc-400">Reference (non-sensitive)</span>
            <input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Invoice / Receipt reference"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-zinc-400">Notes</span>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-zinc-300">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 font-medium text-white">
              Record Settlement
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 5. 7-STEP CSV / JSON IMPORT MODAL                                          */
/* ========================================================================== */

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 500;

export function FinanceImportModal({
  open,
  existingIncomes,
  existingExpenses,
  onClose,
  onImportIncomes,
  onImportExpenses,
}: {
  open: boolean;
  existingIncomes: ManualIncomeRecord[];
  existingExpenses: ManualExpenseRecord[];
  onClose: () => void;
  onImportIncomes: (rows: ManualIncomeRecord[]) => void;
  onImportExpenses: (rows: ManualExpenseRecord[]) => void;
}) {
  const [targetType, setTargetType] = useState<'income' | 'expense'>('income');
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [rawText, setRawText] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [titleCol, setTitleCol] = useState('title');
  const [amountCol, setAmountCol] = useState('amount');
  const [dateCol, setDateCol] = useState('date');
  const [currencyCol, setCurrencyCol] = useState('currency');
  const [validIncomes, setValidIncomes] = useState<ManualIncomeRecord[]>([]);
  const [validExpenses, setValidExpenses] = useState<ManualExpenseRecord[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setParseError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setParseError('File exceeds 2 MB limit.');
      return;
    }
    const text = await file.text();
    setRawText(text);
    if (format === 'csv') {
      const parsed = parseCsvRfc4180(text);
      if (parsed.length > 0) setHeaders(parsed[0].map((h) => h.trim()));
    }
  };

  const handleValidate = () => {
    setParseError(null);
    setErrors([]);
    setValidIncomes([]);
    setValidExpenses([]);

    if (!rawText.trim()) return setParseError('Paste or upload CSV/JSON data first.');

    let objects: Array<Record<string, unknown>> = [];
    if (format === 'json') {
      try {
        const parsed = JSON.parse(rawText);
        if (!Array.isArray(parsed)) return setParseError('JSON root must be an array of records.');
        objects = parsed;
      } catch {
        return setParseError('Malformed JSON input.');
      }
    } else {
      const rows = parseCsvRfc4180(rawText);
      if (rows.length < 2) return setParseError('CSV must include a header row and at least 1 data row.');
      const hdr = rows[0].map((h) => h.trim());
      setHeaders(hdr);
      objects = rows.slice(1).map((r) => {
        const obj: Record<string, unknown> = {};
        hdr.forEach((h, i) => {
          obj[h] = r[i] ?? '';
        });
        return obj;
      });
    }

    if (objects.length > MAX_ROWS) {
      return setParseError(`Row limit exceeded (${objects.length} > ${MAX_ROWS} max rows).`);
    }

    const errs: string[] = [];
    const incOut: ManualIncomeRecord[] = [];
    const expOut: ManualExpenseRecord[] = [];

    objects.forEach((row, idx) => {
      const rowNum = idx + 1;
      const t = String(row[titleCol] ?? row.title ?? '').trim();
      const rawAmt = row[amountCol] ?? row.amount ?? row.grossAmount;
      const amt = typeof rawAmt === 'number' ? rawAmt : Number(String(rawAmt ?? '').trim());
      const dt = String(row[dateCol] ?? row.date ?? '').trim();
      const cur = String(row[currencyCol] ?? row.currency ?? 'USD').trim().toUpperCase() || 'USD';

      if (!t) {
        errs.push(`Row ${rowNum}: missing title.`);
        return;
      }
      if (!Number.isFinite(amt)) {
        errs.push(`Row ${rowNum}: invalid numeric amount.`);
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) {
        errs.push(`Row ${rowNum}: date must be YYYY-MM-DD.`);
        return;
      }
      if (!SUPPORTED_CURRENCIES.includes(cur as (typeof SUPPORTED_CURRENCIES)[number])) {
        errs.push(`Row ${rowNum}: unsupported currency "${cur}".`);
        return;
      }

      if (targetType === 'income') {
        const dup =
          existingIncomes.some(
            (e) => e.title.toLowerCase() === t.toLowerCase() && e.incomeDate === dt && e.currency === cur,
          ) ||
          incOut.some(
            (e) => e.title.toLowerCase() === t.toLowerCase() && e.incomeDate === dt && e.currency === cur,
          );
        if (dup) {
          errs.push(`Row ${rowNum}: duplicate income "${t}" (${dt}).`);
          return;
        }
        incOut.push({
          id: `imp_inc_${Date.now()}_${rowNum}`,
          title: t,
          category: 'Other Income',
          sourceName: 'Imported Record',
          platform: 'Direct',
          grossAmount: amt,
          fees: null,
          feesConfirmedZero: false,
          currency: cur,
          incomeDate: dt,
          paymentStatus: 'Recorded',
          isCorrectionOrRefund: amt < 0,
          verification: 'User-Reported — Not Externally Verified',
          sourceOrigin: format === 'csv' ? 'csv_import' : 'json_import',
          createdAt: new Date().toISOString(),
        });
      } else {
        const dup =
          existingExpenses.some(
            (e) => e.title.toLowerCase() === t.toLowerCase() && e.expenseDate === dt && e.currency === cur,
          ) ||
          expOut.some(
            (e) => e.title.toLowerCase() === t.toLowerCase() && e.expenseDate === dt && e.currency === cur,
          );
        if (dup) {
          errs.push(`Row ${rowNum}: duplicate expense "${t}" (${dt}).`);
          return;
        }
        expOut.push({
          id: `imp_exp_${Date.now()}_${rowNum}`,
          title: t,
          category: 'Other Expenses',
          vendor: 'Imported Vendor',
          amount: amt,
          currency: cur,
          expenseDate: dt,
          paymentStatus: 'Paid — User Reported',
          isRecurring: false,
          isCorrectionOrRefund: amt < 0,
          verification: 'User-Reported — Not Externally Verified',
          sourceOrigin: format === 'csv' ? 'csv_import' : 'json_import',
          createdAt: new Date().toISOString(),
        });
      }
    });

    setErrors(errs);
    setValidIncomes(incOut);
    setValidExpenses(expOut);
  };

  const validCount = targetType === 'income' ? validIncomes.length : validExpenses.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#121215] p-5 space-y-4 text-xs">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Import Financial Data (CSV / JSON)</h2>
            <p className="text-[11px] text-amber-300">
              7-Step Session-Only Import · Max 2 MB / 500 rows · Untrusted data is validated & sanitized
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-zinc-400">1. Target Record Type</span>
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value as 'income' | 'expense')}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            >
              <option value="income">Income Records</option>
              <option value="expense">Expense Records</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">2. File Format & Upload</span>
            <div className="flex gap-2">
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as 'csv' | 'json')}
                className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              >
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
              </select>
              <label className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#1a1b21] px-3 py-2 text-zinc-200 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Choose File</span>
                <input type="file" accept=".csv,.json,text/csv,application/json" onChange={handleFile} className="hidden" />
              </label>
            </div>
          </label>
        </div>

        <div className="space-y-1">
          <span className="text-zinc-400">3. Column Mapping (CSV/JSON Keys)</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input value={titleCol} onChange={(e) => setTitleCol(e.target.value)} placeholder="title" className="rounded bg-[#1a1b21] border border-white/10 px-2 py-1.5 text-white" />
            <input value={amountCol} onChange={(e) => setAmountCol(e.target.value)} placeholder="amount" className="rounded bg-[#1a1b21] border border-white/10 px-2 py-1.5 text-white" />
            <input value={dateCol} onChange={(e) => setDateCol(e.target.value)} placeholder="date" className="rounded bg-[#1a1b21] border border-white/10 px-2 py-1.5 text-white" />
            <input value={currencyCol} onChange={(e) => setCurrencyCol(e.target.value)} placeholder="currency" className="rounded bg-[#1a1b21] border border-white/10 px-2 py-1.5 text-white" />
          </div>
          {headers.length > 0 && (
            <p className="text-[10px] text-zinc-500">Detected CSV headers: {headers.join(', ')}</p>
          )}
        </div>

        <label className="block space-y-1">
          <span className="text-zinc-400">Raw CSV / JSON Content</span>
          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={
              format === 'csv'
                ? 'title,amount,date,currency\n"Sponsor, Q4",1200,2026-12-01,USD'
                : '[{"title":"Sponsor Q4","amount":1200,"date":"2026-12-01","currency":"USD"}]'
            }
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white font-mono text-[11px]"
          />
        </label>

        {parseError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-rose-200">
            {parseError}
          </div>
        )}

        {errors.length > 0 && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-amber-200 space-y-1">
            <div className="font-semibold">4–5. Validation & Duplicate Warnings ({errors.length}):</div>
            {errors.slice(0, 6).map((err, i) => (
              <div key={i}>{err}</div>
            ))}
          </div>
        )}

        {validCount > 0 && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>6. Preview Ready: {validCount} valid record(s) ready for session-only import.</span>
          </div>
        )}

        <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 text-[11px] text-zinc-400 flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0 text-violet-300" />
          <span>Imported records remain session-only and are never uploaded to backend APIs.</span>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={handleValidate} className="rounded-lg border border-white/15 px-3.5 py-2 text-zinc-200">
            Validate &amp; Preview Rows
          </button>
          <button
            type="button"
            disabled={validCount === 0}
            onClick={() => {
              if (targetType === 'income') onImportIncomes(validIncomes);
              else onImportExpenses(validExpenses);
              onClose();
            }}
            className="rounded-lg bg-violet-600 disabled:opacity-40 px-4 py-2 font-medium text-white"
          >
            7. Confirm Session Import ({validCount})
          </button>
        </div>
      </div>
    </div>
  );
}
