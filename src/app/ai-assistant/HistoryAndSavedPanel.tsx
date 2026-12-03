'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  RefreshCw,
  Copy,
  Check,
  Bookmark,
  Trash2,
  ArrowUpRight,
  RotateCcw,
  AlertCircle,
  History,
  FolderOpen,
  Info,
} from 'lucide-react';
import {
  type AIGenerationRecord,
  type SavedOutputItem,
  type SavedOutputCategory,
  type SupportedApiTask,
  SUPPORTED_API_TASKS,
  SAVED_CATEGORIES,
  VERIFIED_ROUTES,
} from './aiConstants';

interface HistoryAndSavedPanelProps {
  mode: 'history' | 'saved';
  // History props
  history: AIGenerationRecord[];
  isLoadingHistory: boolean;
  historyError: string | null;
  onRefreshHistory: () => void;
  onReuseInChat: (params: {
    taskType: SupportedApiTask;
    promptText: string;
    platform?: string;
    tone?: string;
  }) => void;
  onSaveOutput: (params: {
    title: string;
    category: SavedOutputCategory;
    content: string;
    taskType?: string;
    platform?: string;
    sourceGenerationId?: string;
  }) => void;
  onImportManualJsonForRecord: (generationId: string, jsonText: string) => Promise<void>;
  // Saved props
  savedOutputs: SavedOutputItem[];
  onDeleteSavedOutput: (id: string) => void;
}

const SUPPORTED_TASK_SET = new Set<string>(SUPPORTED_API_TASKS.map((t) => t.value));

export default function HistoryAndSavedPanel({
  mode,
  history,
  isLoadingHistory,
  historyError,
  onRefreshHistory,
  onReuseInChat,
  onSaveOutput,
  onImportManualJsonForRecord,
  savedOutputs,
  onDeleteSavedOutput,
}: HistoryAndSavedPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [taskFilter, setTaskFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [savedCategoryFilter, setSavedCategoryFilter] = useState<'all' | SavedOutputCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [manualJsonByRecord, setManualJsonByRecord] = useState<Record<string, string>>({});
  const [importingRecordId, setImportingRecordId] = useState<string | null>(null);
  const [importErrorByRecord, setImportErrorByRecord] = useState<Record<string, string>>({});

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard might be restricted
    }
  };

  const filteredHistory = useMemo(() => {
    const list = history.filter((item) => {
      if (taskFilter !== 'all' && item.taskType !== taskFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const summary = item.outputJson?.summary || '';
        return (
          (item.promptText || '').toLowerCase().includes(q) ||
          item.taskType.toLowerCase().includes(q) ||
          (item.provider || '').toLowerCase().includes(q) ||
          summary.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const tA = new Date(a.createdAt).getTime();
      const tB = new Date(b.createdAt).getTime();
      return sortOrder === 'newest' ? tB - tA : tA - tB;
    });
  }, [history, taskFilter, statusFilter, searchQuery, sortOrder]);

  const filteredSaved = useMemo(() => {
    return savedOutputs.filter((item) => {
      if (savedCategoryFilter !== 'all' && item.category !== savedCategoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.content.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [savedOutputs, savedCategoryFilter, searchQuery]);

  if (mode === 'history') {
    return (
      <div className="space-y-4">
        {/* Controls */}
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="flex flex-1 flex-wrap gap-2 items-center">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search persisted generation history..."
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
              />
            </div>

            <select
              value={taskFilter}
              onChange={(e) => setTaskFilter(e.target.value)}
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="all">All Task Types</option>
              {SUPPORTED_API_TASKS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="awaiting_manual">Awaiting Manual</option>
              <option value="failed">Failed</option>
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onRefreshHistory}
            disabled={isLoadingHistory}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] hover:bg-white/10 disabled:opacity-50 px-3 py-2 text-xs font-medium text-zinc-200 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Error State */}
        {historyError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-center gap-2 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{historyError}</span>
          </div>
        )}

        {/* Loading / Empty / List */}
        {isLoadingHistory && history.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center text-sm text-zinc-400">
            Loading persisted AI generation history...
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
            <History className="w-7 h-7 text-zinc-500 mx-auto" />
            <p className="text-sm font-medium text-zinc-200">No generation records found</p>
            <p className="text-xs text-zinc-500">
              Run an AI task in the AI Chat tab or adjust your filters.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredHistory.map((rec) => {
              const summaryText =
                rec.outputJson?.summary ||
                (rec.outputJson ? JSON.stringify(rec.outputJson, null, 2) : rec.promptText || '');
              const reusableTask: SupportedApiTask = SUPPORTED_TASK_SET.has(rec.taskType)
                ? (rec.taskType as SupportedApiTask)
                : 'multimodal_analysis';

              return (
                <div
                  key={rec._id}
                  className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-white">
                        {SUPPORTED_API_TASKS.find((t) => t.value === rec.taskType)?.label ||
                          rec.taskType}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-white/5 text-zinc-300 border border-white/10">
                        {rec.executionMode}
                      </span>
                      {rec.provider && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
                          {rec.provider}
                        </span>
                      )}
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded border ${
                          rec.status === 'failed'
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            : rec.status === 'awaiting_manual'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        }`}
                      >
                        {rec.status}
                      </span>
                      {(typeof rec.actualCostUsd === 'number' ||
                        typeof rec.estimatedCostUsd === 'number') && (
                        <span className="text-[11px] text-zinc-400">
                          Cost: ${(rec.actualCostUsd ?? rec.estimatedCostUsd ?? 0).toFixed(4)}
                        </span>
                      )}
                    </div>

                    <span className="text-[11px] text-zinc-500">
                      {new Date(rec.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {rec.promptText && (
                    <p className="text-xs text-zinc-400 line-clamp-2">
                      <span className="text-zinc-500">Prompt: </span>
                      {rec.promptText}
                    </p>
                  )}

                  {rec.errorMessage && (
                    <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg p-2.5">
                      {rec.errorMessage}
                    </p>
                  )}

                  {rec.outputJson?.summary && (
                    <div className="rounded-lg bg-[#0c0e13] border border-white/10 p-3">
                      <p className="text-xs text-zinc-200 whitespace-pre-wrap leading-relaxed">
                        {rec.outputJson.summary}
                      </p>
                    </div>
                  )}

                  {rec.status === 'awaiting_manual' && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 space-y-2">
                      <label className="block text-[11px] text-amber-200">
                        Import JSON result for this manual generation:
                      </label>
                      <textarea
                        rows={2}
                        value={manualJsonByRecord[rec._id] || ''}
                        onChange={(e) =>
                          setManualJsonByRecord((prev) => ({
                            ...prev,
                            [rec._id]: e.target.value,
                          }))
                        }
                        placeholder='{"summary": "...", "suggestions": []}'
                        className="w-full rounded-lg bg-[#0c0e13] border border-white/15 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                      />
                      {importErrorByRecord[rec._id] && (
                        <p className="text-xs text-rose-400">{importErrorByRecord[rec._id]}</p>
                      )}
                      <button
                        type="button"
                        disabled={importingRecordId === rec._id}
                        onClick={async () => {
                          const raw = manualJsonByRecord[rec._id]?.trim();
                          if (!raw) {
                            setImportErrorByRecord((prev) => ({
                              ...prev,
                              [rec._id]: 'Please enter valid JSON.',
                            }));
                            return;
                          }
                          setImportErrorByRecord((prev) => ({ ...prev, [rec._id]: '' }));
                          setImportingRecordId(rec._id);
                          try {
                            await onImportManualJsonForRecord(rec._id, raw);
                            setManualJsonByRecord((prev) => ({ ...prev, [rec._id]: '' }));
                          } catch (err) {
                            setImportErrorByRecord((prev) => ({
                              ...prev,
                              [rec._id]:
                                err instanceof Error ? err.message : 'Failed to import JSON.',
                            }));
                          } finally {
                            setImportingRecordId(null);
                          }
                        }}
                        className="rounded-lg bg-amber-600 hover:bg-amber-500 px-3 py-1.5 text-xs font-medium text-white"
                      >
                        {importingRecordId === rec._id ? 'Saving...' : 'Import JSON'}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onReuseInChat({
                          taskType: reusableTask,
                          promptText: rec.promptText || '',
                          platform: rec.platform,
                          tone: rec.tone,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#1a1b21] hover:border-violet-500/40 px-2.5 py-1 text-[11px] text-zinc-200 transition"
                    >
                      <RotateCcw className="w-3 h-3 text-violet-400" />
                      Reuse in Chat
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(rec._id, summaryText)}
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#1a1b21] hover:bg-white/10 px-2.5 py-1 text-[11px] text-zinc-200 transition"
                    >
                      {copiedId === rec._id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy Output
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSaveOutput({
                          title: `${rec.taskType} (${new Date(rec.createdAt).toLocaleDateString()})`,
                          category:
                            rec.taskType === 'hook_generation'
                              ? 'Hooks'
                              : rec.taskType === 'caption_seo'
                                ? 'Captions'
                                : 'Analysis',
                          content: summaryText,
                          taskType: rec.taskType,
                          platform: rec.platform,
                          sourceGenerationId: rec._id,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 px-2.5 py-1 text-[11px] text-violet-200 transition"
                    >
                      <Bookmark className="w-3 h-3" />
                      Save Draft
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // mode === 'saved'
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-violet-200">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
          <span>
            <strong>Session Drafts:</strong> Saved Outputs are stored in your active browser session for quick reuse. For permanent studio storage, manage media & documents in the Asset Library.
          </span>
        </div>
        <Link
          href={VERIFIED_ROUTES.assets}
          className="inline-flex items-center gap-1 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white shrink-0 transition"
        >
          Open Asset Library
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search saved drafts..."
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSavedCategoryFilter('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              savedCategoryFilter === 'all'
                ? 'bg-violet-600 text-white'
                : 'bg-[#1a1b21] text-zinc-300 hover:bg-white/10'
            }`}
          >
            All ({savedOutputs.length})
          </button>
          {SAVED_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSavedCategoryFilter(cat)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                savedCategoryFilter === cat
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#1a1b21] text-zinc-300 hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Saved Cards */}
      {filteredSaved.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
          <FolderOpen className="w-7 h-7 text-zinc-500 mx-auto" />
          <p className="text-sm font-medium text-zinc-200">No saved drafts in this category</p>
          <p className="text-xs text-zinc-500">
            Click &ldquo;Save Draft&rdquo; on any AI Chat response, Creative Tool prompt, or Generation History item.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredSaved.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-white/10 bg-[#121215] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
                      {item.category}
                    </span>
                    <h3 className="text-sm font-semibold text-white mt-1.5">{item.title}</h3>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete saved draft"
                    onClick={() => onDeleteSavedOutput(item.id)}
                    className="text-zinc-500 hover:text-rose-400 p-1 rounded transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <pre className="rounded-lg bg-[#0c0e13] border border-white/10 p-3 text-xs text-zinc-300 whitespace-pre-wrap max-h-44 overflow-y-auto font-sans">
                  {item.content}
                </pre>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <span className="text-[11px] text-zinc-500">
                  {new Date(item.createdAt).toLocaleTimeString()} · Session Draft
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.content)}
                    className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#1a1b21] hover:bg-white/10 px-2.5 py-1 text-[11px] text-zinc-200 transition"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onReuseInChat({
                        taskType:
                          item.taskType && SUPPORTED_TASK_SET.has(item.taskType)
                            ? (item.taskType as SupportedApiTask)
                            : 'multimodal_analysis',
                        promptText: item.content,
                        platform: item.platform,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 px-2.5 py-1 text-[11px] text-violet-200 transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Load in Chat
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
