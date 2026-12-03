'use client';

import React, { useState } from 'react';
import {
  X,
  AlertCircle,
  CheckCircle2,
  Upload,
  Info,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import {
  type ManualAnalyticsRecord,
  type ManualRecordType,
  type WorkspaceRecord,
  formatCurrencyAmount,
} from './analyticsConstants';
import { parseCsvText } from './analyticsMetrics';

/* ========================================================================== */
/* 1. MANUAL ANALYTICS ENTRY MODAL                                            */
/* ========================================================================== */

interface ManualAnalyticsModalProps {
  open: boolean;
  workspaces: WorkspaceRecord[];
  existingRecords: ManualAnalyticsRecord[];
  editingRecord?: ManualAnalyticsRecord | null;
  onClose: () => void;
  onSaveRecord: (rec: ManualAnalyticsRecord) => void;
}

export function ManualAnalyticsModal({
  open,
  workspaces,
  existingRecords,
  editingRecord,
  onClose,
  onSaveRecord,
}: ManualAnalyticsModalProps) {
  const [recordType, setRecordType] = useState<ManualRecordType>(
    editingRecord?.recordType || 'Content Performance',
  );
  const [title, setTitle] = useState(editingRecord?.title || '');
  const [platform, setPlatform] = useState(editingRecord?.platform || 'YouTube');
  const [contentUrl, setContentUrl] = useState(editingRecord?.contentUrl || '');
  const [workspaceId, setWorkspaceId] = useState(editingRecord?.workspaceId || '');
  const [observationDate, setObservationDate] = useState(
    editingRecord?.observationDate || new Date().toISOString().slice(0, 10),
  );
  const [views, setViews] = useState(editingRecord?.views != null ? String(editingRecord.views) : '');
  const [likes, setLikes] = useState(editingRecord?.likes != null ? String(editingRecord.likes) : '');
  const [comments, setComments] = useState(
    editingRecord?.comments != null ? String(editingRecord.comments) : '',
  );
  const [clicks, setClicks] = useState(
    editingRecord?.clicks != null ? String(editingRecord.clicks) : '',
  );
  const [conversions, setConversions] = useState(
    editingRecord?.conversions != null ? String(editingRecord.conversions) : '',
  );
  const [revenue, setRevenue] = useState(
    editingRecord?.revenue != null ? String(editingRecord.revenue) : '',
  );
  const [expenses, setExpenses] = useState(
    editingRecord?.expenses != null ? String(editingRecord.expenses) : '',
  );
  const [currency, setCurrency] = useState(editingRecord?.currency || 'USD');
  const [isCorrectionOrRefund, setIsCorrectionOrRefund] = useState(
    Boolean(editingRecord?.isCorrectionOrRefund),
  );
  const [notes, setNotes] = useState(editingRecord?.notes || '');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const isFinancial = recordType === 'Revenue' || recordType === 'Expense';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 2) {
      setError('Title / label must be at least 2 characters.');
      return;
    }
    if (!observationDate) {
      setError('Observation date is required.');
      return;
    }
    if (contentUrl.trim()) {
      try {
        const u = new URL(contentUrl.trim());
        if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error();
      } catch {
        setError('Content URL must start with http:// or https://');
        return;
      }
    }

    const parseNonNeg = (raw: string, label: string): number | null => {
      if (!raw.trim()) return null;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) {
        throw new Error(`${label} cannot be negative or non-numeric.`);
      }
      return n;
    };

    const parseFinancial = (raw: string, label: string): number | null => {
      if (!raw.trim()) return null;
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new Error(`${label} must be a valid number.`);
      if (!isCorrectionOrRefund && n < 0) {
        throw new Error(`${label} cannot be negative unless marked as a refund/correction.`);
      }
      return n;
    };

    try {
      const parsedViews = parseNonNeg(views, 'Views');
      const parsedLikes = parseNonNeg(likes, 'Likes');
      const parsedComments = parseNonNeg(comments, 'Comments');
      const parsedClicks = parseNonNeg(clicks, 'Clicks');
      const parsedConversions = parseNonNeg(conversions, 'Conversions');
      const parsedRevenue = parseFinancial(revenue, 'Revenue');
      const parsedExpenses = parseFinancial(expenses, 'Expenses');

      if (!editingRecord) {
        const dup = existingRecords.some(
          (r) =>
            r.recordType === recordType &&
            r.title.toLowerCase() === title.trim().toLowerCase() &&
            r.observationDate === observationDate,
        );
        if (dup) {
          setError(
            'A manual observation with this same type, title, and date already exists (duplicate prevented).',
          );
          return;
        }
      }

      onSaveRecord({
        id: editingRecord?.id || `man-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        recordType,
        title: title.trim(),
        platform,
        contentUrl: contentUrl.trim() || undefined,
        workspaceId: workspaceId || undefined,
        observationDate,
        views: parsedViews,
        likes: parsedLikes,
        comments: parsedComments,
        clicks: parsedClicks,
        conversions: parsedConversions,
        revenue: parsedRevenue,
        expenses: parsedExpenses,
        currency,
        isCorrectionOrRefund,
        notes: notes.trim() || undefined,
        verification: 'User-Reported Analytics — Not Platform Verified',
        sourceOrigin: 'manual_entry',
        createdAt: editingRecord?.createdAt || new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid numeric field.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              {editingRecord ? 'Edit Manual Observation' : 'Log Manual Analytics'}
            </h2>
            <p className="text-[11px] text-zinc-400">
              User-Reported Analytics — Not Platform Verified (Session-Only).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white"
            aria-label="Close manual analytics modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Record Type</label>
              <select
                value={recordType}
                onChange={(e) => setRecordType(e.target.value as ManualRecordType)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-zinc-200"
              >
                <option value="Content Performance">Content Performance</option>
                <option value="Social Account Snapshot">Social Account Snapshot</option>
                <option value="Campaign Performance">Campaign Performance</option>
                <option value="Affiliate Performance">Affiliate Performance</option>
                <option value="Revenue">Revenue</option>
                <option value="Expense">Expense</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Observation Date *</label>
              <input
                type="date"
                required
                value={observationDate}
                onChange={(e) => setObservationDate(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] text-zinc-400 mb-1">Title / Label *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., AI Hooks Reel #12 or Editing Software"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-zinc-200"
              >
                <option value="YouTube">YouTube</option>
                <option value="Instagram">Instagram</option>
                <option value="TikTok">TikTok</option>
                <option value="Facebook">Facebook</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Workspace (Optional)</label>
              <select
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-zinc-200"
              >
                <option value="">General</option>
                {workspaces.map((ws) => (
                  <option key={ws._id} value={ws._id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            </div>

            {!isFinancial && (
              <>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Views</label>
                  <input
                    type="number"
                    min="0"
                    value={views}
                    onChange={(e) => setViews(e.target.value)}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Likes</label>
                  <input
                    type="number"
                    min="0"
                    value={likes}
                    onChange={(e) => setLikes(e.target.value)}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Comments</label>
                  <input
                    type="number"
                    min="0"
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Clicks / Conversions</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      min="0"
                      value={clicks}
                      onChange={(e) => setClicks(e.target.value)}
                      placeholder="Clicks"
                      className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white"
                    />
                    <input
                      type="number"
                      min="0"
                      value={conversions}
                      onChange={(e) => setConversions(e.target.value)}
                      placeholder="Conv."
                      className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-white"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Revenue</label>
              <input
                type="number"
                step="0.01"
                value={revenue}
                onChange={(e) => setRevenue(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Expenses</label>
              <input
                type="number"
                step="0.01"
                value={expenses}
                onChange={(e) => setExpenses(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-zinc-200"
              >
                <option value="USD">USD</option>
                <option value="INR">INR</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Content URL (Optional)</label>
              <input
                type="url"
                value={contentUrl}
                onChange={(e) => setContentUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
              />
            </div>
          </div>

          {isFinancial && (
            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isCorrectionOrRefund}
                onChange={(e) => setIsCorrectionOrRefund(e.target.checked)}
                className="rounded border-zinc-500 text-violet-600"
              />
              <span>This is a financial refund / correction (allows negative adjustments)</span>
            </label>
          )}

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/10 bg-[#1a1b21] px-4 py-2 text-xs text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white"
            >
              {editingRecord ? 'Update Record' : 'Save Manual Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 2. 7-STEP CSV / JSON IMPORT MODAL                                          */
/* ========================================================================== */

interface AnalyticsImportModalProps {
  open: boolean;
  existingRecords: ManualAnalyticsRecord[];
  onClose: () => void;
  onImportConfirmed: (rows: ManualAnalyticsRecord[]) => void;
}

const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
const MAX_IMPORT_ROWS = 500;

export function AnalyticsImportModal({
  open,
  existingRecords,
  onClose,
  onImportConfirmed,
}: AnalyticsImportModalProps) {
  const [recordType, setRecordType] = useState<ManualRecordType>('Content Performance');
  const [rawText, setRawText] = useState('');
  const [fileFormat, setFileFormat] = useState<'csv' | 'json'>('csv');
  const [validRows, setValidRows] = useState<ManualAnalyticsRecord[]>([]);
  const [invalidErrors, setInvalidErrors] = useState<string[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  if (!open) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setParseError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setParseError('File exceeds 2 MB limit.');
      return;
    }
    const ext = file.name.toLowerCase();
    if (!ext.endsWith('.csv') && !ext.endsWith('.json')) {
      setParseError('Unsupported file type. Upload a .csv or .json file.');
      return;
    }
    setFileFormat(ext.endsWith('.json') ? 'json' : 'csv');
    const text = await file.text();
    setRawText(text);
  };

  const handleValidateAndPreview = () => {
    setParseError(null);
    setValidRows([]);
    setInvalidErrors([]);

    if (!rawText.trim()) {
      setParseError('Upload a file or paste CSV/JSON content first.');
      return;
    }

    const parsedObjects: Array<Record<string, unknown>> = [];
    try {
      if (fileFormat === 'json') {
        const j = JSON.parse(rawText);
        if (!Array.isArray(j)) {
          setParseError('JSON must be an array of analytics objects.');
          return;
        }
        j.slice(0, MAX_IMPORT_ROWS).forEach((row) => {
          if (row && typeof row === 'object') parsedObjects.push(row as Record<string, unknown>);
        });
      } else {
        const matrix = parseCsvText(rawText);
        if (matrix.length < 2) {
          setParseError('CSV must contain a header row and at least one data row.');
          return;
        }
        const headers = matrix[0].map((h) => h.toLowerCase());
        matrix.slice(1, MAX_IMPORT_ROWS + 1).forEach((cells) => {
          const obj: Record<string, unknown> = {};
          headers.forEach((h, idx) => {
            obj[h] = cells[idx] ?? '';
          });
          parsedObjects.push(obj);
        });
      }
    } catch {
      setParseError(`Malformed ${fileFormat.toUpperCase()} content.`);
      return;
    }

    const valid: ManualAnalyticsRecord[] = [];
    const errs: string[] = [];

    parsedObjects.forEach((obj, idx) => {
      const rowNum = idx + 1;
      const title = String(obj.title || obj.name || '').trim();
      const dateStr = String(obj.date || obj.observationdate || new Date().toISOString().slice(0, 10)).trim();
      if (!title) {
        errs.push(`Row ${rowNum}: Missing title.`);
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        errs.push(`Row ${rowNum}: Invalid date "${dateStr}" (expected YYYY-MM-DD).`);
        return;
      }

      const numOrNull = (val: unknown, label: string): number | null => {
        if (val === undefined || val === null || String(val).trim() === '') return null;
        const n = Number(val);
        if (!Number.isFinite(n) || n < 0) {
          throw new Error(`Row ${rowNum}: Invalid ${label}.`);
        }
        return n;
      };

      try {
        const viewsVal = numOrNull(obj.views, 'views');
        const revenueVal = numOrNull(obj.revenue, 'revenue');
        const expensesVal = numOrNull(obj.expenses, 'expenses');
        const dup =
          existingRecords.some(
            (e) =>
              e.title.toLowerCase() === title.toLowerCase() &&
              e.observationDate === dateStr &&
              e.recordType === recordType,
          ) ||
          valid.some(
            (v) => v.title.toLowerCase() === title.toLowerCase() && v.observationDate === dateStr,
          );
        if (dup) {
          errs.push(`Row ${rowNum}: Duplicate skipped ("${title}" on ${dateStr}).`);
          return;
        }

        valid.push({
          id: `imp-${Date.now()}-${idx}`,
          recordType,
          title,
          platform: String(obj.platform || 'Other'),
          observationDate: dateStr,
          views: viewsVal,
          revenue: revenueVal,
          expenses: expensesVal,
          currency: String(obj.currency || 'USD').toUpperCase(),
          verification: 'User-Reported Analytics — Not Platform Verified',
          sourceOrigin: fileFormat === 'json' ? 'json_import' : 'csv_import',
          createdAt: new Date().toISOString(),
        });
      } catch (err) {
        errs.push(err instanceof Error ? err.message : `Row ${rowNum}: Invalid numeric field.`);
      }
    });

    setValidRows(valid);
    setInvalidErrors(errs);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-violet-400" />
            <div>
              <h2 className="text-base font-bold text-white">Import Analytics (CSV / JSON)</h2>
              <p className="text-[11px] text-zinc-400">
                Session-only import with RFC-4180 CSV parsing and duplicate checks.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">1. Target Record Type</label>
              <select
                value={recordType}
                onChange={(e) => setRecordType(e.target.value as ManualRecordType)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-zinc-200"
              >
                <option value="Content Performance">Content Performance</option>
                <option value="Campaign Performance">Campaign Performance</option>
                <option value="Affiliate Performance">Affiliate Performance</option>
                <option value="Revenue">Revenue</option>
                <option value="Expense">Expense</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">2. Format / File</label>
              <input
                type="file"
                accept=".csv,.json"
                onChange={handleFileUpload}
                className="w-full text-xs text-zinc-300 file:mr-2 file:rounded file:border-0 file:bg-violet-600 file:px-2.5 file:py-1 file:text-xs file:text-white"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFileFormat('csv')}
              className={`rounded px-2.5 py-1 text-[11px] ${
                fileFormat === 'csv' ? 'bg-violet-600 text-white' : 'bg-[#1a1b21] text-zinc-300'
              }`}
            >
              CSV
            </button>
            <button
              type="button"
              onClick={() => setFileFormat('json')}
              className={`rounded px-2.5 py-1 text-[11px] ${
                fileFormat === 'json' ? 'bg-violet-600 text-white' : 'bg-[#1a1b21] text-zinc-300'
              }`}
            >
              JSON
            </button>
          </div>

          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder='title,platform,date,views,revenue,expenses,currency&#10;"AI Hooks, Reel",Instagram,2026-12-01,12000,150,25,USD'
            className="w-full rounded-lg bg-[#0c0e13] border border-white/10 p-3 font-mono text-[11px] text-zinc-200"
          />

          <button
            type="button"
            onClick={handleValidateAndPreview}
            className="rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-200"
          >
            Validate &amp; Preview Rows
          </button>

          {parseError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-rose-200">
              {parseError}
            </div>
          )}

          {invalidErrors.length > 0 && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-amber-200 space-y-1 max-h-28 overflow-y-auto">
              {invalidErrors.map((e, i) => (
                <div key={i}>{e}</div>
              ))}
            </div>
          )}

          {validRows.length > 0 && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{validRows.length} valid row(s) ready for session-only import.</span>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/10 bg-[#0c0e13] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-[#1a1b21] px-4 py-2 text-xs text-zinc-300"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={validRows.length === 0}
            onClick={() => {
              onImportConfirmed(validRows);
              onClose();
            }}
            className="rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white"
          >
            Confirm Session Import ({validRows.length})
          </button>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 3. ANALYTICS COMPARISON DRAWER                                             */
/* ========================================================================== */

export interface ComparableAnalyticsEntity {
  id: string;
  label: string;
  entityKind: 'Account' | 'Workspace' | 'Manual Record';
  platformOrCategory: string;
  primaryCountLabel: string;
  primaryCount: number | null;
  revenue: number | null;
  currency: string;
  dataSource: string;
}

interface AnalyticsComparisonDrawerProps {
  open: boolean;
  entities: ComparableAnalyticsEntity[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

export function AnalyticsComparisonDrawer({
  open,
  entities,
  onClose,
  onRemove,
  onClearAll,
}: AnalyticsComparisonDrawerProps) {
  if (!open) return null;

  const mixedKinds = new Set(entities.map((e) => e.entityKind)).size > 1;
  const mixedCurrencies = new Set(entities.map((e) => e.currency)).size > 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl max-h-[85vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              Performance Comparison ({entities.length}/4)
            </h2>
            <p className="text-xs text-zinc-400">
              Compare compatible entities without unsupported rankings.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {entities.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-zinc-300"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 space-y-3">
          {entities.length < 2 ? (
            <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-8 text-center text-xs text-zinc-400">
              <Info className="w-5 h-5 mx-auto mb-2 text-zinc-500" />
              Select 2 to 4 accounts, workspaces, or manual records to compare.
            </div>
          ) : (
            <>
              {(mixedKinds || mixedCurrencies) && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {mixedKinds && 'Incompatible entity types selected. '}
                    {mixedCurrencies && 'Different currencies cannot be directly compared without FX conversion.'}
                  </span>
                </div>
              )}

              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-zinc-500">
                    <th className="py-2 pr-3">Entity</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Primary Metric</th>
                    <th className="py-2 px-3">Recorded Revenue</th>
                    <th className="py-2 px-3">Source</th>
                    <th className="py-2 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {entities.map((e) => (
                    <tr key={e.id}>
                      <td className="py-2 pr-3 font-semibold text-white">{e.label}</td>
                      <td className="py-2 px-3 text-zinc-300">{e.platformOrCategory}</td>
                      <td className="py-2 px-3 text-zinc-200">
                        {e.primaryCount !== null
                          ? `${e.primaryCount.toLocaleString()} (${e.primaryCountLabel})`
                          : 'Not Available'}
                      </td>
                      <td className="py-2 px-3 text-zinc-200">
                        {formatCurrencyAmount(e.revenue, e.currency)}
                      </td>
                      <td className="py-2 px-3 text-amber-300">{e.dataSource}</td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => onRemove(e.id)}
                          className="text-zinc-500 hover:text-rose-400"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
