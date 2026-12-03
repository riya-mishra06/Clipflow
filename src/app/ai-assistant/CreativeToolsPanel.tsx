'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Star,
  Sparkles,
  Copy,
  Check,
  Bookmark,
  ArrowRight,
  Clock,
  SlidersHorizontal,
  Info,
} from 'lucide-react';
import {
  CREATIVE_TOOLS,
  TOOL_CATEGORIES,
  EXECUTION_MODES,
  type CreativeToolDefinition,
  type ToolCategoryId,
  type SupportedApiTask,
  type ExecutionMode,
  type SavedOutputCategory,
} from './aiConstants';

interface CreativeToolsPanelProps {
  executionMode: ExecutionMode;
  onExecutionModeChange: (mode: ExecutionMode) => void;
  approvedPaidExecution: boolean;
  onApprovedPaidExecutionChange: (val: boolean) => void;
  onRunSupportedToolInChat: (params: {
    tool: CreativeToolDefinition;
    taskType: SupportedApiTask;
    prompt: string;
    platform: string;
    tone: string;
  }) => void;
  onLoadIntoComposer: (params: {
    taskType: SupportedApiTask;
    prompt: string;
    platform: string;
    tone: string;
  }) => void;
  onSavePromptDraft: (params: {
    title: string;
    category: SavedOutputCategory;
    content: string;
    platform?: string;
  }) => void;
}

export default function CreativeToolsPanel({
  executionMode,
  onExecutionModeChange,
  approvedPaidExecution,
  onApprovedPaidExecutionChange,
  onRunSupportedToolInChat,
  onLoadIntoComposer,
  onSavePromptDraft,
}: CreativeToolsPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'favorites' | ToolCategoryId>('all');
  const [favoriteToolIds, setFavoriteToolIds] = useState<string[]>([
    'tool-hook-gen',
    'tool-clip-moments',
    'tool-caption-seo',
  ]);
  const [recentToolIds, setRecentToolIds] = useState<string[]>([]);
  const [activeTool, setActiveTool] = useState<CreativeToolDefinition>(CREATIVE_TOOLS[0]);

  // Dynamic configuration fields state
  const [platform, setPlatform] = useState(CREATIVE_TOOLS[0].defaultPlatform || 'TikTok');
  const [tone, setTone] = useState(CREATIVE_TOOLS[0].defaultTone || 'Sharp & Analytical');
  const [duration, setDuration] = useState('30-45 seconds');
  const [audience, setAudience] = useState('Short-form creators & marketers');
  const [cta, setCta] = useState('Comment or click link in bio');
  const [visualStyle, setVisualStyle] = useState('Studio Obsidian, high-contrast editorial');
  const [language, setLanguage] = useState('English');
  const [customBrief, setCustomBrief] = useState(CREATIVE_TOOLS[0].promptTemplate);
  const [copiedToolPrompt, setCopiedToolPrompt] = useState(false);
  const [savedDraftNotice, setSavedDraftNotice] = useState(false);

  const selectTool = (tool: CreativeToolDefinition) => {
    setActiveTool(tool);
    setPlatform(tool.defaultPlatform || 'TikTok');
    setTone(tool.defaultTone || 'Engaging');
    setCustomBrief(tool.promptTemplate);
    setRecentToolIds((prev) => [tool.id, ...prev.filter((id) => id !== tool.id)].slice(0, 5));
  };

  const toggleFavorite = (toolId: string) => {
    setFavoriteToolIds((prev) =>
      prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [...prev, toolId],
    );
  };

  const filteredTools = useMemo(() => {
    return CREATIVE_TOOLS.filter((tool) => {
      if (selectedCategory === 'favorites' && !favoriteToolIds.includes(tool.id)) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'favorites' &&
        tool.category !== selectedCategory
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          tool.title.toLowerCase().includes(q) ||
          tool.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedCategory, favoriteToolIds, searchQuery]);

  const assembledPrompt = useMemo(() => {
    const lines = [`Tool: ${activeTool.title}`, `Instructions: ${customBrief.trim()}`];
    if (activeTool.fields.includes('platform') && platform) lines.push(`Platform: ${platform}`);
    if (activeTool.fields.includes('tone') && tone) lines.push(`Tone: ${tone}`);
    if (activeTool.fields.includes('duration') && duration) lines.push(`Target Duration: ${duration}`);
    if (activeTool.fields.includes('audience') && audience) lines.push(`Target Audience: ${audience}`);
    if (activeTool.fields.includes('cta') && cta) lines.push(`CTA Goal: ${cta}`);
    if (activeTool.fields.includes('visualStyle') && visualStyle) {
      lines.push(`Visual Direction: ${visualStyle}`);
    }
    if (activeTool.fields.includes('language') && language) lines.push(`Language: ${language}`);
    return lines.join('\n');
  }, [activeTool, customBrief, platform, tone, duration, audience, cta, visualStyle, language]);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(assembledPrompt);
      setCopiedToolPrompt(true);
      setTimeout(() => setCopiedToolPrompt(false), 1800);
    } catch {
      // Clipboard might be restricted
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Category Filters */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 18 creative tools across 6 categories..."
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          {recentToolIds.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                <Clock className="w-3 h-3" />
                Recent:
              </span>
              {recentToolIds.map((id) => {
                const t = CREATIVE_TOOLS.find((item) => item.id === id);
                if (!t) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectTool(t)}
                    className="rounded-md bg-white/5 hover:bg-violet-500/20 border border-white/10 px-2 py-1 text-[11px] text-zinc-300 transition"
                  >
                    {t.title}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              selectedCategory === 'all'
                ? 'bg-violet-600 text-white'
                : 'bg-[#1a1b21] text-zinc-300 hover:bg-white/10'
            }`}
          >
            All Tools ({CREATIVE_TOOLS.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory('favorites')}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              selectedCategory === 'favorites'
                ? 'bg-violet-600 text-white'
                : 'bg-[#1a1b21] text-zinc-300 hover:bg-white/10'
            }`}
          >
            <Star className="w-3 h-3" />
            Favorites ({favoriteToolIds.length})
          </button>
          {TOOL_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                selectedCategory === cat.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#1a1b21] text-zinc-300 hover:bg-white/10'
              }`}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Tool Grid + Dynamic Configuration Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Tool Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
          {filteredTools.length === 0 ? (
            <div className="sm:col-span-2 rounded-xl border border-white/10 bg-[#121215] p-8 text-center text-sm text-zinc-400">
              No creative tools match your current filter.
            </div>
          ) : (
            filteredTools.map((tool) => {
              const isSelected = activeTool.id === tool.id;
              const isFav = favoriteToolIds.includes(tool.id);
              const catInfo = TOOL_CATEGORIES.find((c) => c.id === tool.category);

              return (
                <div
                  key={tool.id}
                  onClick={() => selectTool(tool)}
                  className={`rounded-xl border p-4 cursor-pointer transition flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-violet-500 bg-violet-500/10'
                      : 'border-white/10 bg-[#121215] hover:border-white/25'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 text-zinc-400">
                        {catInfo?.shortLabel}
                      </span>
                      <button
                        type="button"
                        aria-label="Toggle favorite tool"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(tool.id);
                        }}
                        className="text-zinc-500 hover:text-amber-400 transition"
                      >
                        <Star
                          className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`}
                        />
                      </button>
                    </div>

                    <h3 className="text-sm font-semibold text-white">{tool.title}</h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">{tool.description}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    {tool.supportedApiTask ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        <Sparkles className="w-3 h-3" />
                        AI Executable
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        <SlidersHorizontal className="w-3 h-3" />
                        Prompt Builder
                      </span>
                    )}
                    <span className="text-[11px] text-violet-300 font-medium">Configure →</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Dynamic Configuration Form */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#121215] p-5 space-y-4 h-fit lg:sticky lg:top-4">
          <div className="border-b border-white/10 pb-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-white">{activeTool.title}</h3>
              {activeTool.supportedApiTask ? (
                <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Live AI Task
                </span>
              ) : (
                <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  Prompt Builder
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-1">{activeTool.description}</p>
          </div>

          {!activeTool.supportedApiTask && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-200">
              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                This creative tool configures a structured prompt you can copy or save as a draft. Direct AI execution for this category requires future backend task integration.
              </span>
            </div>
          )}

          {/* Dynamic Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeTool.fields.includes('platform') && (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Target Platform</label>
                <input
                  type="text"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                />
              </div>
            )}

            {activeTool.fields.includes('tone') && (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Tone & Voice</label>
                <input
                  type="text"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                />
              </div>
            )}

            {activeTool.fields.includes('duration') && (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Target Duration</label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                />
              </div>
            )}

            {activeTool.fields.includes('audience') && (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Target Audience</label>
                <input
                  type="text"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                />
              </div>
            )}

            {activeTool.fields.includes('cta') && (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Call to Action</label>
                <input
                  type="text"
                  value={cta}
                  onChange={(e) => setCta(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                />
              </div>
            )}

            {activeTool.fields.includes('visualStyle') && (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Visual Style</label>
                <input
                  type="text"
                  value={visualStyle}
                  onChange={(e) => setVisualStyle(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                />
              </div>
            )}

            {activeTool.fields.includes('language') && (
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Language</label>
                <input
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Task Brief / Instructions</label>
            <textarea
              rows={4}
              value={customBrief}
              onChange={(e) => setCustomBrief(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
            />
          </div>

          {/* Execution Mode when supported */}
          {activeTool.supportedApiTask && (
            <div className="space-y-2 pt-1">
              <label className="block text-[11px] text-zinc-400">Execution Mode</label>
              <select
                value={executionMode}
                onChange={(e) => onExecutionModeChange(e.target.value as ExecutionMode)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
              >
                {EXECUTION_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label} — {m.badge}
                  </option>
                ))}
              </select>

              {executionMode === 'direct_api' && (
                <label className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={approvedPaidExecution}
                    onChange={(e) => onApprovedPaidExecutionChange(e.target.checked)}
                    className="rounded border-amber-400 text-violet-600"
                  />
                  <span>Approve paid API execution for this run</span>
                </label>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
            {activeTool.supportedApiTask && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onRunSupportedToolInChat({
                      tool: activeTool,
                      taskType: activeTool.supportedApiTask!,
                      prompt: assembledPrompt,
                      platform,
                      tone,
                    })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-semibold text-white transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Run in AI Chat
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onLoadIntoComposer({
                      taskType: activeTool.supportedApiTask!,
                      prompt: assembledPrompt,
                      platform,
                      tone,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#1a1b21] hover:bg-white/10 px-3 py-2 text-xs font-medium text-zinc-200 transition"
                >
                  Load Composer
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] hover:bg-white/10 px-3 py-2 text-xs font-medium text-zinc-200 transition"
            >
              {copiedToolPrompt ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copied Prompt
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Prompt
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onSavePromptDraft({
                  title: `${activeTool.title} Prompt`,
                  category: activeTool.defaultSavedCategory,
                  content: assembledPrompt,
                  platform,
                });
                setSavedDraftNotice(true);
                setTimeout(() => setSavedDraftNotice(false), 1800);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 px-3 py-2 text-xs font-medium text-violet-200 transition"
            >
              <Bookmark className="w-3.5 h-3.5" />
              {savedDraftNotice ? 'Saved Draft' : 'Save Draft'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
