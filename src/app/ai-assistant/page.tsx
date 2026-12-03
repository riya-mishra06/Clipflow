'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  MessageSquare,
  Wrench,
  History,
  Bookmark,
  DollarSign,
  Layers,
  X,
} from 'lucide-react';
import type { UniversalInputItem } from '@/lib/inputDetector';
import ChatWorkspace from './ChatWorkspace';
import CreativeToolsPanel from './CreativeToolsPanel';
import HistoryAndSavedPanel from './HistoryAndSavedPanel';
import {
  type AiTab,
  type AIGenerationRecord,
  type AIBudgetInfo,
  type ChatConversation,
  type ChatMessage,
  type SupportedApiTask,
  type ExecutionMode,
  type SavedOutputItem,
  type SavedOutputCategory,
  type AIStructuredOutput,
  type WorkspaceOption,
  type ResourceOption,
  type CreativeToolDefinition,
  VERIFIED_ROUTES,
} from './aiConstants';

function createInitialConversation(workspaceId: string): ChatConversation {
  return {
    id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: 'New Creator Session',
    workspaceId,
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

export default function AIAssistantPage() {
  const [activeTab, setActiveTab] = useState<AiTab>('chat');

  // Workspace & Studio Resources
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [workspaceId, setWorkspaceId] = useState<string>('');
  const [resources, setResources] = useState<{
    projects: ResourceOption[];
    clippings: ResourceOption[];
    references: ResourceOption[];
    campaigns: ResourceOption[];
    ugcs: ResourceOption[];
  }>({
    projects: [],
    clippings: [],
    references: [],
    campaigns: [],
    ugcs: [],
  });

  // Persisted AI History & Budget
  const [history, setHistory] = useState<AIGenerationRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [budget, setBudget] = useState<AIBudgetInfo | null>(null);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [showBudgetDrawer, setShowBudgetDrawer] = useState(false);

  // Session Conversations & Saved Outputs
  const [conversations, setConversations] = useState<ChatConversation[]>(() => [
    createInitialConversation(''),
  ]);
  const [activeConversationId, setActiveConversationId] = useState<string>(() => '');
  const [savedOutputs, setSavedOutputs] = useState<SavedOutputItem[]>([]);

  // Composer State
  const [promptText, setPromptText] = useState('');
  const [taskType, setTaskType] = useState<SupportedApiTask>('hook_generation');
  const [executionMode, setExecutionMode] = useState<ExecutionMode>('local_free');
  const [approvedPaidExecution, setApprovedPaidExecution] = useState(false);
  const [platform, setPlatform] = useState('TikTok');
  const [tone, setTone] = useState('Bold & Punchy');
  const [inputs, setInputs] = useState<UniversalInputItem[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedClippingId, setSelectedClippingId] = useState('');
  const [selectedResourceRef, setSelectedResourceRef] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const currentConversationId = activeConversationId || conversations[0]?.id || '';

  const loadHistoryAndBudget = useCallback(async () => {
    setIsLoadingHistory(true);
    setHistoryError(null);
    try {
      const [histRes, budgetRes] = await Promise.all([
        fetch('/api/ai/history'),
        fetch('/api/ai/budget'),
      ]);

      if (histRes.ok) {
        const histJson = await histRes.json();
        setHistory(Array.isArray(histJson.data) ? histJson.data : []);
      } else {
        setHistoryError(`Failed to load AI generation history (${histRes.status}).`);
      }

      if (budgetRes.ok) {
        const budgetJson = await budgetRes.json();
        setBudget(budgetJson.data || null);
        setBudgetError(null);
      } else {
        setBudgetError(`Budget unavailable (${budgetRes.status})`);
      }
    } catch {
      setHistoryError('Network error while loading AI generation history.');
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  const loadStudioResources = useCallback(async (wsId: string) => {
    const qs = wsId ? `?workspaceId=${encodeURIComponent(wsId)}` : '';
    const safeFetch = async (url: string) => {
      try {
        const r = await fetch(url);
        if (!r.ok) return [];
        const j = await r.json();
        return Array.isArray(j.data) ? j.data : Array.isArray(j) ? j : [];
      } catch {
        return [];
      }
    };

    const [projList, clipList, refList, campList, ugcList] = await Promise.all([
      safeFetch(`/api/projects${qs}`),
      safeFetch(`/api/clipping${qs}`),
      safeFetch(`/api/references${qs}`),
      safeFetch(`/api/campaigns${qs}`),
      safeFetch(`/api/ugc${qs}`),
    ]);

    setResources({
      projects: projList.map((p: { _id: string; title?: string; name?: string }) => ({
        id: p._id,
        label: p.title || p.name || 'Untitled Project',
        kind: 'project',
      })),
      clippings: clipList.map((c: { _id: string; title?: string; sourceUrl?: string }) => ({
        id: c._id,
        label: c.title || c.sourceUrl || 'Clipping Session',
        kind: 'clipping',
      })),
      references: refList.map((r: { _id: string; title?: string }) => ({
        id: r._id,
        label: r.title || 'Reference',
        kind: 'reference',
      })),
      campaigns: campList.map((c: { _id: string; name?: string; title?: string }) => ({
        id: c._id,
        label: c.name || c.title || 'Campaign',
        kind: 'campaign',
      })),
      ugcs: ugcList.map((u: { _id: string; productName?: string; title?: string }) => ({
        id: u._id,
        label: u.productName || u.title || 'UGC Product',
        kind: 'ugc',
      })),
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      await loadHistoryAndBudget();

      try {
        const wsRes = await fetch('/api/workspaces');
        if (wsRes.ok && !cancelled) {
          const wsJson = await wsRes.json();
          const list: WorkspaceOption[] = Array.isArray(wsJson.data)
            ? wsJson.data
            : Array.isArray(wsJson)
              ? wsJson
              : [];
          setWorkspaces(list);
          const initialWs = list[0]?._id || '';
          setWorkspaceId(initialWs);
          await loadStudioResources(initialWs);
          return;
        }
      } catch {
        // Ignore optional workspace load error
      }
      if (!cancelled) {
        await loadStudioResources('');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadHistoryAndBudget, loadStudioResources]);

  const handleWorkspaceChange = (nextWsId: string) => {
    setWorkspaceId(nextWsId);
    Promise.resolve().then(() => loadStudioResources(nextWsId));
  };

  const appendMessagesToConversation = useCallback(
    (convId: string, newMsgs: ChatMessage[], titleHint?: string) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convId) return c;
          const updatedTitle =
            c.messages.length === 0 && titleHint
              ? titleHint.slice(0, 42) + (titleHint.length > 42 ? '...' : '')
              : c.title;
          return {
            ...c,
            title: updatedTitle,
            updatedAt: new Date().toISOString(),
            messages: [...c.messages, ...newMsgs],
          };
        }),
      );
    },
    [],
  );

  const handleSubmitPrompt = async (
    overridePrompt?: string,
    overrideTask?: SupportedApiTask,
    overridePlatform?: string,
    overrideTone?: string,
    toolTitle?: string,
  ) => {
    const effectivePrompt = (overridePrompt ?? promptText).trim();
    const effectiveTask = overrideTask ?? taskType;
    const effectivePlatform = overridePlatform ?? platform;
    const effectiveTone = overrideTone ?? tone;

    if (!effectivePrompt && inputs.length === 0) {
      return;
    }

    if (executionMode === 'direct_api' && !approvedPaidExecution) {
      const warnMsg: ChatMessage = {
        id: `msg-${Date.now()}-warn`,
        role: 'assistant',
        content:
          'Direct AI API execution requires explicit paid-execution approval. Please check the approval box above or switch to Local / Free or Manual Assisted mode.',
        createdAt: new Date().toISOString(),
        status: 'failed',
        errorMessage: 'Paid execution approval checkbox is required for Direct AI API mode.',
      };
      appendMessagesToConversation(currentConversationId, [warnMsg]);
      return;
    }

    const contextPrefix = selectedResourceRef
      ? `[Context: ${selectedResourceRef}]\n`
      : '';
    const finalPrompt = `${contextPrefix}${effectivePrompt}`;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: finalPrompt || '(Attached multimodal inputs)',
      createdAt: new Date().toISOString(),
      taskType: effectiveTask,
      executionMode,
      inputs,
    };

    appendMessagesToConversation(
      currentConversationId,
      [userMsg],
      effectivePrompt || toolTitle || effectiveTask,
    );
    if (!overridePrompt) {
      setPromptText('');
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          taskType: effectiveTask,
          executionMode,
          approvedPaidExecution,
          projectId: selectedProjectId || undefined,
          clippingSessionId: selectedClippingId || undefined,
          promptText: finalPrompt,
          platform: effectivePlatform,
          tone: effectiveTone,
          inputs,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const errMsg: ChatMessage = {
          id: `msg-${Date.now()}-err`,
          role: 'assistant',
          content: data?.error || `AI request failed (${res.status}).`,
          createdAt: new Date().toISOString(),
          taskType: effectiveTask,
          toolTitle,
          executionMode,
          status: 'failed',
          errorMessage: data?.error || `Request returned status ${res.status}`,
        };
        appendMessagesToConversation(currentConversationId, [errMsg]);
      } else {
        const record: AIGenerationRecord | undefined = data.data;
        const assistantMsg: ChatMessage = {
          id: `msg-${Date.now()}-a`,
          role: 'assistant',
          content:
            record?.outputJson?.summary ||
            (data.manualPromptPack
              ? 'Manual Assisted Prompt Pack generated. Run it externally and import the JSON response below.'
              : 'Analysis completed.'),
          createdAt: new Date().toISOString(),
          taskType: effectiveTask,
          toolTitle,
          executionMode,
          provider: record?.provider,
          status: record?.status || 'completed',
          generationId: record?._id,
          structuredOutput: record?.outputJson || null,
          manualPromptPack: data.manualPromptPack || record?.outputJson?.manualPromptPack,
        };
        appendMessagesToConversation(currentConversationId, [assistantMsg]);
        await loadHistoryAndBudget();
      }
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      const errMsg: ChatMessage = {
        id: `msg-${Date.now()}-catch`,
        role: 'assistant',
        content: isAbort
          ? 'Client HTTP request cancelled.'
          : 'Network error while executing AI request.',
        createdAt: new Date().toISOString(),
        taskType: effectiveTask,
        status: 'failed',
        errorMessage: isAbort
          ? 'Request aborted by user on client (note: server processing may still complete if already dispatched).'
          : err instanceof Error
            ? err.message
            : 'Unknown network error',
      };
      appendMessagesToConversation(currentConversationId, [errMsg]);
    } finally {
      abortControllerRef.current = null;
      setIsSubmitting(false);
    }
  };

  const handleCancelRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleImportManualJson = async (
    generationId: string,
    jsonText: string,
    messageId?: string,
  ) => {
    const res = await fetch('/api/ai/history', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ generationId, manualJsonText: jsonText }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `Failed to import JSON (${res.status})`);
    }
    const updated: AIGenerationRecord = data.data;
    if (messageId) {
      setConversations((prev) =>
        prev.map((c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === messageId
              ? {
                  ...m,
                  status: updated.status,
                  structuredOutput: updated.outputJson || null,
                  manualPromptPack: undefined,
                }
              : m,
          ),
        })),
      );
    }
    await loadHistoryAndBudget();
  };

  const handleSaveOutput = (params: {
    title: string;
    category: SavedOutputCategory;
    content: string;
    structuredOutput?: AIStructuredOutput | null;
    taskType?: string;
    platform?: string;
    sourceGenerationId?: string;
  }) => {
    const item: SavedOutputItem = {
      id: `saved-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: params.title,
      category: params.category,
      content: params.content,
      structuredOutput: params.structuredOutput,
      taskType: params.taskType,
      platform: params.platform,
      createdAt: new Date().toISOString(),
      sourceGenerationId: params.sourceGenerationId,
      persistence: 'session_draft',
    };
    setSavedOutputs((prev) => [item, ...prev]);
  };

  const handleNewConversation = () => {
    const next = createInitialConversation(workspaceId);
    setConversations((prev) => [next, ...prev]);
    setActiveConversationId(next.id);
    setActiveTab('chat');
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fallback = createInitialConversation(workspaceId);
        setActiveConversationId(fallback.id);
        return [fallback];
      }
      if (currentConversationId === id) {
        setActiveConversationId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleRunSupportedToolInChat = async (params: {
    tool: CreativeToolDefinition;
    taskType: SupportedApiTask;
    prompt: string;
    platform: string;
    tone: string;
  }) => {
    setTaskType(params.taskType);
    setPlatform(params.platform);
    setTone(params.tone);
    setActiveTab('chat');
    await handleSubmitPrompt(
      params.prompt,
      params.taskType,
      params.platform,
      params.tone,
      params.tool.title,
    );
  };

  const handleLoadIntoComposer = (params: {
    taskType: SupportedApiTask;
    prompt: string;
    platform: string;
    tone: string;
  }) => {
    setTaskType(params.taskType);
    setPromptText(params.prompt);
    setPlatform(params.platform);
    setTone(params.tone);
    setActiveTab('chat');
  };

  const spentLabel = budget ? `$${budget.spentUsd.toFixed(2)}` : '$0.00';
  const limitLabel = budget ? `$${budget.monthlyLimitUsd.toFixed(2)}` : '—';

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                AI Creator Assistant
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400">
                Research, analyze, create and grow with AI.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {workspaces.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#121215] px-3 py-1.5">
              <Layers className="w-3.5 h-3.5 text-violet-400" />
              <select
                aria-label="Workspace context"
                value={workspaceId}
                onChange={(e) => handleWorkspaceChange(e.target.value)}
                className="bg-transparent text-xs text-zinc-200 focus:outline-none"
              >
                {workspaces.map((ws) => (
                  <option key={ws._id} value={ws._id} className="bg-[#121215]">
                    {ws.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Link
            href={VERIFIED_ROUTES.projects}
            className="rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-1.5 text-xs text-zinc-300 transition"
          >
            Projects
          </Link>
          <Link
            href={VERIFIED_ROUTES.templates}
            className="rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-1.5 text-xs text-zinc-300 transition"
          >
            Templates
          </Link>
          <Link
            href={VERIFIED_ROUTES.references}
            className="rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-1.5 text-xs text-zinc-300 transition"
          >
            References
          </Link>
          <Link
            href={VERIFIED_ROUTES.assets}
            className="rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-1.5 text-xs text-zinc-300 transition"
          >
            Assets
          </Link>
        </div>
      </header>

      {/* 4 Clickable Overview KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-4 transition group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Total AI Generations</span>
            <History className="w-4 h-4 text-violet-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">
            {isLoadingHistory ? '—' : history.length}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1 group-hover:text-violet-300 transition">
            Persisted in database · View history →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('saved')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-4 transition group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Saved Outputs</span>
            <Bookmark className="w-4 h-4 text-violet-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{savedOutputs.length}</div>
          <p className="text-[11px] text-zinc-500 mt-1 group-hover:text-violet-300 transition">
            Session drafts · View saved →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-4 transition group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Active Conversations</span>
            <MessageSquare className="w-4 h-4 text-violet-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{conversations.length}</div>
          <p className="text-[11px] text-zinc-500 mt-1 group-hover:text-violet-300 transition">
            Session threads · Open chat →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setShowBudgetDrawer((v) => !v)}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-4 transition group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">AI Usage & Expenses</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">
            {budgetError ? 'Unavailable' : spentLabel}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1 group-hover:text-violet-300 transition">
            {budget ? `Monthly limit ${limitLabel} (${budget.periodKey})` : 'Click for budget details'}
          </p>
        </button>
      </section>

      {/* Collapsible Budget & Expense Details Drawer */}
      {showBudgetDrawer && (
        <div className="rounded-xl border border-violet-500/30 bg-[#121215] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white">
              Workspace AI Budget & Expense Summary
            </h3>
            {budget ? (
              <p className="text-xs text-zinc-300">
                Period: <span className="text-white font-medium">{budget.periodKey}</span> · Spent:{' '}
                <span className="text-emerald-400 font-medium">${budget.spentUsd.toFixed(4)}</span> ·
                Reserved: <span className="text-amber-300">${budget.reservedUsd.toFixed(4)}</span> ·
                Monthly Limit: <span className="text-white">${budget.monthlyLimitUsd.toFixed(2)}</span>
              </p>
            ) : (
              <p className="text-xs text-zinc-400">
                {budgetError || 'No budget record returned.'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowBudgetDrawer(false)}
            className="self-start sm:self-center text-zinc-400 hover:text-white p-1"
            aria-label="Close budget summary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 Internal Tabs */}
      <nav className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition ${
            activeTab === 'chat'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'bg-[#121215] text-zinc-300 border border-white/10 hover:bg-white/5'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          AI Chat
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tools')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition ${
            activeTab === 'tools'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'bg-[#121215] text-zinc-300 border border-white/10 hover:bg-white/5'
          }`}
        >
          <Wrench className="w-4 h-4" />
          Creative Tools
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition ${
            activeTab === 'history'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'bg-[#121215] text-zinc-300 border border-white/10 hover:bg-white/5'
          }`}
        >
          <History className="w-4 h-4" />
          Generation History
          <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px]">
            {history.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('saved')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition ${
            activeTab === 'saved'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'bg-[#121215] text-zinc-300 border border-white/10 hover:bg-white/5'
          }`}
        >
          <Bookmark className="w-4 h-4" />
          Saved Outputs
          <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px]">
            {savedOutputs.length}
          </span>
        </button>
      </nav>

      {/* Active Tab Content */}
      {activeTab === 'chat' && (
        <ChatWorkspace
          workspaceId={workspaceId}
          conversations={conversations}
          activeConversationId={currentConversationId}
          onSelectConversation={setActiveConversationId}
          onNewConversation={handleNewConversation}
          onDeleteConversation={handleDeleteConversation}
          promptText={promptText}
          onPromptTextChange={setPromptText}
          taskType={taskType}
          onTaskTypeChange={setTaskType}
          executionMode={executionMode}
          onExecutionModeChange={setExecutionMode}
          approvedPaidExecution={approvedPaidExecution}
          onApprovedPaidExecutionChange={setApprovedPaidExecution}
          platform={platform}
          onPlatformChange={setPlatform}
          tone={tone}
          onToneChange={setTone}
          inputs={inputs}
          onInputsChange={setInputs}
          selectedProjectId={selectedProjectId}
          onSelectedProjectIdChange={setSelectedProjectId}
          selectedClippingId={selectedClippingId}
          onSelectedClippingIdChange={setSelectedClippingId}
          selectedResourceRef={selectedResourceRef}
          onSelectedResourceRefChange={setSelectedResourceRef}
          resources={resources}
          isSubmitting={isSubmitting}
          onSubmitPrompt={(p, t) => handleSubmitPrompt(p, t)}
          onCancelRequest={handleCancelRequest}
          onSaveOutput={handleSaveOutput}
          onImportManualJson={(genId, jsonText, msgId) =>
            handleImportManualJson(genId, jsonText, msgId)
          }
        />
      )}

      {activeTab === 'tools' && (
        <CreativeToolsPanel
          executionMode={executionMode}
          onExecutionModeChange={setExecutionMode}
          approvedPaidExecution={approvedPaidExecution}
          onApprovedPaidExecutionChange={setApprovedPaidExecution}
          onRunSupportedToolInChat={handleRunSupportedToolInChat}
          onLoadIntoComposer={handleLoadIntoComposer}
          onSavePromptDraft={(params) =>
            handleSaveOutput({
              title: params.title,
              category: params.category,
              content: params.content,
              platform: params.platform,
            })
          }
        />
      )}

      {(activeTab === 'history' || activeTab === 'saved') && (
        <HistoryAndSavedPanel
          mode={activeTab}
          history={history}
          isLoadingHistory={isLoadingHistory}
          historyError={historyError}
          onRefreshHistory={loadHistoryAndBudget}
          onReuseInChat={(params) => {
            setTaskType(params.taskType);
            setPromptText(params.promptText);
            if (params.platform) setPlatform(params.platform);
            if (params.tone) setTone(params.tone);
            setActiveTab('chat');
          }}
          onSaveOutput={handleSaveOutput}
          onImportManualJsonForRecord={(genId, jsonText) =>
            handleImportManualJson(genId, jsonText)
          }
          savedOutputs={savedOutputs}
          onDeleteSavedOutput={(id) =>
            setSavedOutputs((prev) => prev.filter((item) => item.id !== id))
          }
        />
      )}
    </div>
  );
}
