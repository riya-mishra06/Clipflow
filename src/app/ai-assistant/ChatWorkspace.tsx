'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Send,
  Paperclip,
  Sparkles,
  Copy,
  Check,
  Bookmark,
  FolderPlus,
  LayoutTemplate,
  Film,
  Scissors,
  Code2,
  X,
  StopCircle,
  MessageSquare,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import UniversalInput from '@/components/UniversalInput';
import type { UniversalInputItem } from '@/lib/inputDetector';
import {
  type ChatConversation,
  type ChatMessage,
  type SupportedApiTask,
  type ExecutionMode,
  type ResourceOption,
  type SavedOutputCategory,
  type AIStructuredOutput,
  SUPPORTED_API_TASKS,
  EXECUTION_MODES,
  CHAT_STARTER_PROMPTS,
  VERIFIED_ROUTES,
} from './aiConstants';

interface ChatWorkspaceProps {
  workspaceId: string;
  conversations: ChatConversation[];
  activeConversationId: string;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  // Composer state controlled or lifted so Tools / History can populate it
  promptText: string;
  onPromptTextChange: (val: string) => void;
  taskType: SupportedApiTask;
  onTaskTypeChange: (val: SupportedApiTask) => void;
  executionMode: ExecutionMode;
  onExecutionModeChange: (val: ExecutionMode) => void;
  approvedPaidExecution: boolean;
  onApprovedPaidExecutionChange: (val: boolean) => void;
  platform: string;
  onPlatformChange: (val: string) => void;
  tone: string;
  onToneChange: (val: string) => void;
  inputs: UniversalInputItem[];
  onInputsChange: React.Dispatch<React.SetStateAction<UniversalInputItem[]>>;
  selectedProjectId: string;
  onSelectedProjectIdChange: (id: string) => void;
  selectedClippingId: string;
  onSelectedClippingIdChange: (id: string) => void;
  selectedResourceRef: string;
  onSelectedResourceRefChange: (val: string) => void;
  resources: {
    projects: ResourceOption[];
    clippings: ResourceOption[];
    references: ResourceOption[];
    campaigns: ResourceOption[];
    ugcs: ResourceOption[];
  };
  isSubmitting: boolean;
  onSubmitPrompt: (overridePrompt?: string, overrideTask?: SupportedApiTask) => void;
  onCancelRequest: () => void;
  onSaveOutput: (params: {
    title: string;
    category: SavedOutputCategory;
    content: string;
    structuredOutput?: AIStructuredOutput | null;
    taskType?: string;
    platform?: string;
    sourceGenerationId?: string;
  }) => void;
  onImportManualJson: (generationId: string, jsonText: string, messageId: string) => Promise<void>;
}

export default function ChatWorkspace({
  workspaceId,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  promptText,
  onPromptTextChange,
  taskType,
  onTaskTypeChange,
  executionMode,
  onExecutionModeChange,
  approvedPaidExecution,
  onApprovedPaidExecutionChange,
  platform,
  onPlatformChange,
  tone,
  onToneChange,
  inputs,
  onInputsChange,
  selectedProjectId,
  onSelectedProjectIdChange,
  selectedClippingId,
  onSelectedClippingIdChange,
  selectedResourceRef,
  onSelectedResourceRefChange,
  resources,
  isSubmitting,
  onSubmitPrompt,
  onCancelRequest,
  onSaveOutput,
  onImportManualJson,
}: ChatWorkspaceProps) {
  const [showAttachments, setShowAttachments] = useState(false);
  const [rawJsonMessageIds, setRawJsonMessageIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [manualJsonInputs, setManualJsonInputs] = useState<Record<string, string>>({});
  const [importingId, setImportingId] = useState<string | null>(null);
  const [importErrors, setImportErrors] = useState<Record<string, string>>({});

  const activeConversation = conversations.find((c) => c.id === activeConversationId) || conversations[0];
  const messages = activeConversation?.messages || [];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard might be restricted
    }
  };

  const toggleRawJson = (msgId: string) => {
    setRawJsonMessageIds((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const formatMessageCopyText = (msg: ChatMessage): string => {
    if (msg.structuredOutput) {
      const parts: string[] = [];
      if (msg.structuredOutput.summary) parts.push(`Summary:\n${msg.structuredOutput.summary}`);
      if (Array.isArray(msg.structuredOutput.suggestions) && msg.structuredOutput.suggestions.length > 0) {
        msg.structuredOutput.suggestions.forEach((s, idx) => {
          const lines = [`${idx + 1}. ${s.title || s.hook || 'Suggestion'}`];
          if (typeof s.startSec === 'number' && typeof s.endSec === 'number') {
            lines.push(`   Timestamps: ${s.startSec}s - ${s.endSec}s`);
          }
          if (s.hook) lines.push(`   Hook: ${s.hook}`);
          if (s.caption) lines.push(`   Caption: ${s.caption}`);
          if (s.hashtags?.length) lines.push(`   Hashtags: ${s.hashtags.join(' ')}`);
          if (s.seoKeywords?.length) lines.push(`   SEO: ${s.seoKeywords.join(', ')}`);
          if (s.reason) lines.push(`   Reason: ${s.reason}`);
          parts.push(lines.join('\n'));
        });
      }
      if (parts.length > 0) return parts.join('\n\n');
    }
    return msg.content || msg.manualPromptPack || '';
  };

  const inferSavedCategory = (task?: SupportedApiTask | null): SavedOutputCategory => {
    if (task === 'hook_generation') return 'Hooks';
    if (task === 'caption_seo') return 'Captions';
    return 'Analysis';
  };

  const handleManualImportSubmit = async (msg: ChatMessage) => {
    if (!msg.generationId) return;
    const raw = manualJsonInputs[msg.id]?.trim();
    if (!raw) {
      setImportErrors((prev) => ({ ...prev, [msg.id]: 'Paste valid JSON output first.' }));
      return;
    }
    setImportErrors((prev) => ({ ...prev, [msg.id]: '' }));
    setImportingId(msg.id);
    try {
      await onImportManualJson(msg.generationId, raw, msg.id);
      setManualJsonInputs((prev) => ({ ...prev, [msg.id]: '' }));
    } catch (err) {
      setImportErrors((prev) => ({
        ...prev,
        [msg.id]: err instanceof Error ? err.message : 'Failed to import JSON response.',
      }));
    } finally {
      setImportingId(null);
    }
  };

  const buildNewProjectHref = (msg: ChatMessage) => {
    const params = new URLSearchParams();
    if (workspaceId) params.set('workspaceId', workspaceId);
    const titleHint = msg.structuredOutput?.suggestions?.[0]?.title || msg.toolTitle || 'AI Concept Project';
    params.set('title', titleHint.slice(0, 80));
    return `${VERIFIED_ROUTES.newProject}?${params.toString()}`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[640px]">
      {/* Session Conversations Sidebar */}
      <aside className="lg:col-span-3 rounded-xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-3 border-b border-white/10 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Conversations
            </h2>
            <p className="text-[11px] text-zinc-500">Session threads (in-memory)</p>
          </div>
          <button
            type="button"
            onClick={onNewConversation}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-2.5 py-1.5 text-xs font-medium text-white transition"
          >
            <Plus className="w-3.5 h-3.5" />
            New Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1 max-h-[540px]">
          {conversations.map((conv) => {
            const isActive = conv.id === activeConversation?.id;
            return (
              <div
                key={conv.id}
                className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition cursor-pointer ${
                  isActive
                    ? 'bg-violet-600/20 border border-violet-500/40 text-white'
                    : 'hover:bg-white/5 border border-transparent text-zinc-300'
                }`}
                onClick={() => onSelectConversation(conv.id)}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    <span className="text-xs font-medium truncate">{conv.title}</span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
                    {conv.messages.length} {conv.messages.length === 1 ? 'message' : 'messages'}
                  </p>
                </div>
                {conversations.length > 1 && (
                  <button
                    type="button"
                    aria-label="Delete session conversation"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteConversation(conv.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400 p-1 rounded transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-3 border-t border-white/10 bg-[#0c0e13]/60">
          <p className="text-[11px] text-zinc-500 leading-relaxed">
            Chat threads are session-scoped. Completed AI runs are automatically persisted in{' '}
            <span className="text-zinc-300">Generation History</span>.
          </p>
        </div>
      </aside>

      {/* Main Conversational Workspace */}
      <section className="lg:col-span-9 rounded-xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        {/* Thread Messages or Empty Starter State */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 max-h-[540px]">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center py-6 text-center max-w-2xl mx-auto">
              <div className="w-11 h-11 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center mb-4">
                <Sparkles className="w-5 h-5 text-violet-400" />
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                What would you like to create today?
              </h2>
              <p className="text-sm text-zinc-400 mt-1.5 max-w-lg">
                Start with a creator workflow below, attach video/audio/links, or configure a custom AI task.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full mt-6 text-left">
                {CHAT_STARTER_PROMPTS.map((starter) => (
                  <button
                    key={starter.title}
                    type="button"
                    onClick={() => {
                      onTaskTypeChange(starter.taskType);
                      onPlatformChange(starter.platform);
                      onToneChange(starter.tone);
                      onPromptTextChange(starter.prompt);
                    }}
                    className="rounded-xl border border-white/10 bg-[#1a1b21] hover:border-violet-500/50 hover:bg-violet-500/5 p-3.5 transition group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-white group-hover:text-violet-300 transition">
                        {starter.title}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/5 text-zinc-400">
                        {starter.platform}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">{starter.subtitle}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-violet-600/20 border border-violet-500/30 px-4 py-3 text-sm text-zinc-100">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5 text-[11px] text-violet-300">
                        {msg.taskType && (
                          <span className="px-1.5 py-0.5 rounded bg-violet-500/20 border border-violet-500/30">
                            {SUPPORTED_API_TASKS.find((t) => t.value === msg.taskType)?.label || msg.taskType}
                          </span>
                        )}
                        {msg.executionMode && (
                          <span className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                            {msg.executionMode}
                          </span>
                        )}
                        {msg.inputs && msg.inputs.length > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                            {msg.inputs.length} attachment{msg.inputs.length === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    </div>
                  </div>
                );
              }

              // Assistant / System message
              const copyText = formatMessageCopyText(msg);
              const showRaw = Boolean(rawJsonMessageIds[msg.id]);

              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="w-full max-w-[95%] rounded-2xl rounded-tl-sm bg-[#1a1b21] border border-white/10 p-4 space-y-3">
                    {/* Message Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300">
                          <Sparkles className="w-3.5 h-3.5" />
                          AI Assistant
                        </span>
                        {msg.provider && (
                          <span className="text-[11px] px-2 py-0.5 rounded bg-white/5 text-zinc-300 border border-white/10">
                            {msg.provider}
                          </span>
                        )}
                        {msg.status && (
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded border ${
                              msg.status === 'failed' || msg.errorMessage
                                ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                : msg.status === 'awaiting_manual'
                                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            }`}
                          >
                            {msg.status}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {msg.structuredOutput && (
                          <button
                            type="button"
                            onClick={() => toggleRawJson(msg.id)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/10 transition"
                          >
                            <Code2 className="w-3 h-3" />
                            {showRaw ? 'Structured View' : 'Raw JSON'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, copyText)}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/10 transition"
                        >
                          {copiedId === msg.id ? (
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
                          onClick={() => {
                            onSaveOutput({
                              title:
                                msg.structuredOutput?.suggestions?.[0]?.title ||
                                msg.toolTitle ||
                                'AI Output Draft',
                              category: inferSavedCategory(msg.taskType),
                              content: copyText,
                              structuredOutput: msg.structuredOutput,
                              taskType: msg.taskType || undefined,
                              platform,
                              sourceGenerationId: msg.generationId,
                            });
                            setSavedId(msg.id);
                            setTimeout(() => setSavedId((p) => (p === msg.id ? null : p)), 1800);
                          }}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-violet-300 hover:bg-violet-500/15 transition"
                        >
                          <Bookmark className="w-3 h-3" />
                          {savedId === msg.id ? 'Saved Draft' : 'Save Draft'}
                        </button>
                      </div>
                    </div>

                    {/* Error Notice */}
                    {msg.errorMessage && (
                      <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <span>{msg.errorMessage}</span>
                      </div>
                    )}

                    {/* Body: Raw JSON or Structured Output or Plain Text */}
                    {showRaw && msg.structuredOutput ? (
                      <pre className="rounded-lg bg-[#0c0e13] border border-white/10 p-3 text-xs text-zinc-300 overflow-x-auto max-h-80">
                        {JSON.stringify(msg.structuredOutput, null, 2)}
                      </pre>
                    ) : msg.structuredOutput ? (
                      <div className="space-y-3">
                        {msg.structuredOutput.summary && (
                          <div className="rounded-lg bg-[#0c0e13]/70 border border-white/10 p-3">
                            <div className="text-[11px] uppercase tracking-wider text-zinc-400 mb-1">
                              Summary
                            </div>
                            <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
                              {msg.structuredOutput.summary}
                            </p>
                          </div>
                        )}

                        {Array.isArray(msg.structuredOutput.suggestions) &&
                          msg.structuredOutput.suggestions.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {msg.structuredOutput.suggestions.map((sug, idx) => (
                                <div
                                  key={idx}
                                  className="rounded-lg border border-white/10 bg-[#0c0e13]/80 p-3 space-y-1.5"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="text-xs font-semibold text-white">
                                      {sug.title || `Option ${idx + 1}`}
                                    </span>
                                    {typeof sug.startSec === 'number' &&
                                      typeof sug.endSec === 'number' && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 shrink-0">
                                          {sug.startSec}s–{sug.endSec}s
                                        </span>
                                      )}
                                  </div>
                                  {sug.hook && (
                                    <p className="text-xs text-violet-200">
                                      <span className="text-zinc-500">Hook: </span>
                                      {sug.hook}
                                    </p>
                                  )}
                                  {sug.caption && (
                                    <p className="text-xs text-zinc-300">
                                      <span className="text-zinc-500">Caption: </span>
                                      {sug.caption}
                                    </p>
                                  )}
                                  {sug.hashtags && sug.hashtags.length > 0 && (
                                    <p className="text-[11px] text-indigo-300">
                                      {sug.hashtags.join(' ')}
                                    </p>
                                  )}
                                  {sug.seoKeywords && sug.seoKeywords.length > 0 && (
                                    <p className="text-[11px] text-zinc-400">
                                      Keywords: {sug.seoKeywords.join(', ')}
                                    </p>
                                  )}
                                  {sug.reason && (
                                    <p className="text-[11px] text-zinc-400 italic">{sug.reason}</p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                      </div>
                    ) : (
                      <p className="text-sm text-zinc-200 whitespace-pre-wrap leading-relaxed">
                        {msg.content}
                      </p>
                    )}

                    {/* Manual Assisted Prompt Pack & JSON Import */}
                    {msg.manualPromptPack && (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-amber-300">
                            Manual Assisted Prompt Pack
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(`${msg.id}-pack`, msg.manualPromptPack || '')}
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
                          >
                            <Copy className="w-3 h-3" />
                            {copiedId === `${msg.id}-pack` ? 'Copied Pack' : 'Copy Prompt Pack'}
                          </button>
                        </div>
                        <pre className="text-xs text-zinc-300 bg-[#0c0e13] border border-white/10 rounded p-2.5 overflow-x-auto max-h-48 whitespace-pre-wrap">
                          {msg.manualPromptPack}
                        </pre>

                        {msg.generationId && (
                          <div className="space-y-2 pt-1">
                            <label className="block text-[11px] text-zinc-400">
                              Paste external AI JSON response to save into Generation History:
                            </label>
                            <textarea
                              rows={3}
                              value={manualJsonInputs[msg.id] || ''}
                              onChange={(e) =>
                                setManualJsonInputs((prev) => ({
                                  ...prev,
                                  [msg.id]: e.target.value,
                                }))
                              }
                              placeholder='{"summary": "...", "suggestions": [{"title": "...", "hook": "..."}]}'
                              className="w-full rounded-lg bg-[#0c0e13] border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
                            />
                            {importErrors[msg.id] && (
                              <p className="text-xs text-rose-400">{importErrors[msg.id]}</p>
                            )}
                            <button
                              type="button"
                              disabled={importingId === msg.id}
                              onClick={() => handleManualImportSubmit(msg)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {importingId === msg.id ? 'Importing...' : 'Import JSON Response'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Contextual Next-Step Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                      <span className="text-[11px] text-zinc-500 mr-1">Next steps:</span>
                      <Link
                        href={buildNewProjectHref(msg)}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2.5 py-1 text-[11px] text-zinc-200 transition"
                      >
                        <FolderPlus className="w-3 h-3 text-violet-400" />
                        Create Project
                      </Link>
                      <Link
                        href={VERIFIED_ROUTES.templates}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2.5 py-1 text-[11px] text-zinc-200 transition"
                      >
                        <LayoutTemplate className="w-3 h-3 text-violet-400" />
                        Templates
                      </Link>
                      <Link
                        href={VERIFIED_ROUTES.storyboards}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2.5 py-1 text-[11px] text-zinc-200 transition"
                      >
                        <Film className="w-3 h-3 text-violet-400" />
                        Storyboards
                      </Link>
                      <Link
                        href={
                          selectedClippingId
                            ? `${VERIFIED_ROUTES.clipping}/${selectedClippingId}`
                            : VERIFIED_ROUTES.clipping
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2.5 py-1 text-[11px] text-zinc-200 transition"
                      >
                        <Scissors className="w-3 h-3 text-violet-400" />
                        Clipping
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Multimodal Composer Footer */}
        <div className="border-t border-white/10 bg-[#0c0e13] p-3 sm:p-4 space-y-3">
          {/* Task & Execution Controls Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                AI Task Type
              </label>
              <select
                value={taskType}
                onChange={(e) => onTaskTypeChange(e.target.value as SupportedApiTask)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
              >
                {SUPPORTED_API_TASKS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Execution Mode
              </label>
              <select
                value={executionMode}
                onChange={(e) => onExecutionModeChange(e.target.value as ExecutionMode)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
              >
                {EXECUTION_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label} ({m.badge})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Platform
              </label>
              <input
                type="text"
                value={platform}
                onChange={(e) => onPlatformChange(e.target.value)}
                placeholder="TikTok, YouTube Shorts..."
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Tone / Style
              </label>
              <input
                type="text"
                value={tone}
                onChange={(e) => onToneChange(e.target.value)}
                placeholder="Sharp, Conversational..."
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          {/* Paid Execution Approval Warning when direct_api is selected */}
          {executionMode === 'direct_api' && (
            <label className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={approvedPaidExecution}
                onChange={(e) => onApprovedPaidExecutionChange(e.target.checked)}
                className="rounded border-amber-400 text-violet-600 focus:ring-violet-500"
              />
              <span>
                I approve paid AI API execution for this request (tracked against the workspace monthly AI budget).
              </span>
            </label>
          )}

          {/* Collapsible Multimodal Attachments & Internal Resource Picker */}
          {showAttachments && (
            <div className="rounded-xl border border-white/10 bg-[#121215] p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-200">
                  Multimodal Inputs & Internal Studio Context
                </span>
                <button
                  type="button"
                  onClick={() => setShowAttachments(false)}
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                    Project Context
                  </label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => onSelectedProjectIdChange(e.target.value)}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    <option value="">None</option>
                    {resources.projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                    Clipping Session
                  </label>
                  <select
                    value={selectedClippingId}
                    onChange={(e) => onSelectedClippingIdChange(e.target.value)}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    <option value="">None</option>
                    {resources.clippings.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                    Reference / Campaign / UGC
                  </label>
                  <select
                    value={selectedResourceRef}
                    onChange={(e) => onSelectedResourceRefChange(e.target.value)}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    <option value="">None</option>
                    {resources.references.length > 0 && (
                      <optgroup label="References">
                        {resources.references.map((r) => (
                          <option key={r.id} value={`Reference: ${r.label}`}>
                            {r.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {resources.campaigns.length > 0 && (
                      <optgroup label="Campaigns">
                        {resources.campaigns.map((c) => (
                          <option key={c.id} value={`Campaign: ${c.label}`}>
                            {c.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {resources.ugcs.length > 0 && (
                      <optgroup label="UGC Products">
                        {resources.ugcs.map((u) => (
                          <option key={u.id} value={`UGC Product: ${u.label}`}>
                            {u.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>
              </div>

              <UniversalInput
                items={inputs}
                onChange={onInputsChange}
                multiple={true}
                title="Attach files, links, assets, or transcripts"
              />
            </div>
          )}

          {/* Prompt Input Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
            <button
              type="button"
              onClick={() => setShowAttachments((v) => !v)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition shrink-0 ${
                showAttachments || inputs.length > 0 || selectedProjectId || selectedClippingId || selectedResourceRef
                  ? 'border-violet-500/50 bg-violet-500/15 text-violet-200'
                  : 'border-white/10 bg-[#1a1b21] text-zinc-300 hover:bg-white/5'
              }`}
            >
              <Paperclip className="w-4 h-4" />
              <span>Attach{inputs.length > 0 ? ` (${inputs.length})` : ''}</span>
              {showAttachments ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>

            <textarea
              rows={2}
              value={promptText}
              onChange={(e) => onPromptTextChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (!isSubmitting) onSubmitPrompt();
                }
              }}
              placeholder="Ask AI Creator Assistant to analyze media, generate hooks, write captions, or plan content..."
              className="flex-1 rounded-xl bg-[#1a1b21] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500 resize-none"
            />

            {isSubmitting ? (
              <button
                type="button"
                onClick={onCancelRequest}
                title="Cancels the client HTTP request (may not stop server processing if already started)"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2.5 text-xs font-semibold text-white transition shrink-0"
              >
                <StopCircle className="w-4 h-4" />
                Cancel Request
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSubmitPrompt()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-xs font-semibold text-white transition shrink-0"
              >
                <Send className="w-4 h-4" />
                Run AI
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
