'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  LayoutTemplate,
  Plus,
  Download,
  Search,
  Star,
  Copy,
  Trash2,
  Play,
  Edit3,
  Loader2,
  AlertCircle,
  LayoutGrid,
  List,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import {
  ExportRecordItem,
  PresetAssetItem,
  StudioAssetItem,
  StudioProjectItem,
  StudioWorkspaceItem,
  TEMPLATE_CATEGORIES,
  TemplateRecord,
} from './templateConstants';
import TemplateEditorModal from './TemplateEditorModal';
import ExportStudioPanel from './ExportStudioPanel';

type MainTab = 'templates' | 'presets' | 'queue' | 'history';

export default function TemplatesAndExportsPage() {
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [presets, setPresets] = useState<PresetAssetItem[]>([]);
  const [exportsList, setExportsList] = useState<ExportRecordItem[]>([]);
  const [assets, setAssets] = useState<StudioAssetItem[]>([]);
  const [workspaces, setWorkspaces] = useState<StudioWorkspaceItem[]>([]);
  const [projects, setProjects] = useState<StudioProjectItem[]>([]);
  const [stats, setStats] = useState({
    totalTemplates: 0,
    savedPresets: 0,
    activeExports: 0,
    completedExports: 0,
    failedExports: 0,
  });

  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('clipflow_active_workspace_id') || 'all';
    }
    return 'all';
  });
  const [activeTab, setActiveTab] = useState<MainTab>('templates');
  const [viewLayout, setViewLayout] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'apply' | null>(null);
  const [modalTemplate, setModalTemplate] = useState<TemplateRecord | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q =
        activeWorkspaceId && activeWorkspaceId !== 'all'
          ? `?workspaceId=${encodeURIComponent(activeWorkspaceId)}`
          : '';
      const res = await fetch(`/api/templates${q}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load Templates & Exports');
      setTemplates(json.data?.templates || []);
      setPresets(json.data?.presets || []);
      setExportsList(json.data?.exports || []);
      setAssets(json.data?.assets || []);
      setWorkspaces(json.data?.workspaces || []);
      setProjects(json.data?.projects || []);
      if (json.stats) setStats(json.stats);
    } catch (err: any) {
      setError(err?.message || 'Unable to load Templates & Exports');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadData();
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const workspaceMap = useMemo(() => {
    const m = new Map<string, StudioWorkspaceItem>();
    for (const w of workspaces) m.set(w._id, w);
    return m;
  }, [workspaces]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (favoritesOnly && !t.isFavorite) return false;
      if (search.trim()) {
        const s = search.trim().toLowerCase();
        return (
          t.name.toLowerCase().includes(s) ||
          t.category.toLowerCase().includes(s) ||
          t.purpose.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [templates, categoryFilter, favoritesOnly, search]);

  const handleTemplateAction = async (id: string, action: 'duplicate' | 'toggle_favorite' | 'delete') => {
    if (action === 'delete') {
      const res = await fetch(`/api/templates/${id}`, { method: 'DELETE' });
      if (res.ok) loadData();
      return;
    }
    const res = await fetch(`/api/templates/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (res.ok) loadData();
  };

  const handleExportTemplateJson = (tpl: TemplateRecord) => {
    const blob = new Blob([JSON.stringify(tpl, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tpl.name.replace(/\s+/g, '_')}_v${tpl.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-headline">
              Templates &amp; Exports
            </h1>
            <p className="text-xs text-[#a1a1aa] mt-1">
              Create once, reuse everywhere, and export verified content across platforms.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              value={activeWorkspaceId}
              onChange={(e) => {
                const next = e.target.value;
                setActiveWorkspaceId(next);
                if (typeof window !== 'undefined' && next !== 'all') {
                  localStorage.setItem('clipflow_active_workspace_id', next);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-[#121215] border border-white/[0.08] text-xs text-white"
            >
              <option value="all">All Workspaces</option>
              {workspaces.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setActiveTab('queue')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#121215] border border-white/[0.08] hover:border-white/[0.2] text-xs font-semibold text-white"
            >
              <Download className="w-3.5 h-3.5" /> New Export
            </button>

            <button
              type="button"
              onClick={() => {
                setModalTemplate(null);
                setModalMode('create');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" /> New Template
            </button>
          </div>
        </div>

        {/* 5 Overview KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Total Templates</div>
            <div className="text-xl font-bold text-white font-mono mt-1">{stats.totalTemplates}</div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('presets')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Saved Presets</div>
            <div className="text-xl font-bold text-[#d0bcff] font-mono mt-1">{stats.savedPresets}</div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Active Exports</div>
            <div className="text-xl font-bold text-amber-300 font-mono mt-1">{stats.activeExports}</div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Completed Exports</div>
            <div className="text-xl font-bold text-emerald-400 font-mono mt-1">{stats.completedExports}</div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-red-500/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Failed Exports</div>
            <div className="text-xl font-bold text-red-400 font-mono mt-1">{stats.failedExports}</div>
          </button>
        </div>

        {/* 4 Primary Navigation Tabs & Quick Links */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'templates', label: 'Templates' },
                { id: 'presets', label: 'Presets' },
                { id: 'queue', label: 'Export Queue' },
                { id: 'history', label: 'Export History' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#8b5cf6]/20 text-[#d0bcff] border border-[#8b5cf6]/40'
                    : 'bg-[#121215] text-[#a1a1aa] border border-white/[0.06] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <Link href="/ai-assistant" className="text-[#d0bcff] hover:underline inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> AI Ideas
            </Link>
            <Link href="/references" className="text-zinc-300 hover:underline">
              References
            </Link>
            <Link href="/toolkit" className="text-zinc-300 hover:underline">
              Motion &amp; Toolkit
            </Link>
            <Link href="/audio" className="text-zinc-300 hover:underline">
              Audio Studio
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-xs text-[#71717a]">
            <Loader2 className="w-5 h-5 animate-spin text-[#8b5cf6]" /> Loading Templates &amp; Exports...
          </div>
        ) : error ? (
          <div className="p-6 rounded-xl bg-[#121215] border border-red-500/30 text-center space-y-2 text-xs">
            <AlertCircle className="w-7 h-7 text-red-400 mx-auto" />
            <div className="text-white">{error}</div>
            <button type="button" onClick={loadData} className="px-3.5 py-1.5 rounded bg-white/[0.08] text-white">
              Retry
            </button>
          </div>
        ) : activeTab === 'templates' ? (
          <div className="space-y-4">
            {/* Search & Filters */}
            <div className="p-3 rounded-xl bg-[#121215] border border-white/[0.08] flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#71717a] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search templates by name, category, or purpose..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white"
              >
                <option value="all">All Categories</option>
                {TEMPLATE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setFavoritesOnly(!favoritesOnly)}
                className={`px-3 py-1.5 rounded-lg text-xs border ${
                  favoritesOnly ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'bg-[#0c0e13] border-white/[0.08] text-zinc-300'
                }`}
              >
                Favorites
              </button>
              <div className="inline-flex p-0.5 rounded-lg bg-[#0c0e13] border border-white/[0.08]">
                <button type="button" onClick={() => setViewLayout('grid')} className={`p-1.5 rounded ${viewLayout === 'grid' ? 'bg-white/[0.1] text-white' : 'text-[#71717a]'}`}>
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => setViewLayout('list')} className={`p-1.5 rounded ${viewLayout === 'list' ? 'bg-white/[0.1] text-white' : 'text-[#71717a]'}`}>
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {filteredTemplates.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#121215] border border-white/[0.08] text-center space-y-3 text-xs">
                <LayoutTemplate className="w-8 h-8 text-[#8b5cf6] mx-auto" />
                <div className="text-white font-semibold">No reusable templates yet</div>
                <p className="text-[#a1a1aa] max-w-md mx-auto">
                  Create a template from scratch, use a starter content structure (Gaming, UGC, Affiliate, Faceless,
                  Podcast, Educational), or save an existing project as a template.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setModalTemplate(null);
                    setModalMode('create');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] text-white font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Create First Template
                </button>
              </div>
            ) : (
              <div className={viewLayout === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-2'}>
                {filteredTemplates.map((tpl) => {
                  const wsName = tpl.workspaceId ? workspaceMap.get(tpl.workspaceId)?.name : 'Global';
                  return (
                    <div key={tpl._id} className="rounded-xl bg-[#121215] border border-white/[0.08] p-4 space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-white text-sm">{tpl.name}</div>
                          <div className="text-[11px] text-[#d0bcff] mt-0.5">
                            {tpl.category} · v{tpl.version}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleTemplateAction(tpl._id, 'toggle_favorite')}
                          className="p-1 rounded hover:bg-white/[0.06]"
                        >
                          <Star className={`w-4 h-4 ${tpl.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-zinc-500'}`} />
                        </button>
                      </div>

                      <div className="text-[#a1a1aa] line-clamp-2">{tpl.description || tpl.purpose}</div>

                      <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono text-zinc-400">
                        <span>{tpl.aspectRatio}</span>
                        <span>· {tpl.defaultDurationSec}s</span>
                        <span>· {tpl.scenes?.length || 0} scenes</span>
                        <span>· {tpl.usageCount} uses</span>
                        <span>· {wsName}</span>
                      </div>

                      <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            setModalTemplate(tpl);
                            setModalMode('apply');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#6366f1] text-white font-semibold"
                        >
                          <Play className="w-3 h-3" /> Use Template
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setModalTemplate(tpl);
                              setModalMode('edit');
                            }}
                            className="p-1.5 rounded bg-white/[0.06] text-white"
                            title="Edit"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTemplateAction(tpl._id, 'duplicate')}
                            className="p-1.5 rounded bg-white/[0.06] text-white"
                            title="Duplicate"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportTemplateJson(tpl)}
                            className="p-1.5 rounded bg-white/[0.06] text-white"
                            title="Export JSON Config"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTemplateAction(tpl._id, 'delete')}
                            className="p-1.5 rounded bg-red-500/15 text-red-300"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'presets' ? (
          <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white">Reusable Tool Presets</h2>
                <p className="text-[#a1a1aa]">
                  Presets saved from Motion &amp; Toolkit, Audio &amp; Voiceover, and Templates &amp; Exports.
                </p>
              </div>
              <div className="flex gap-2">
                <Link href="/toolkit" className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-white inline-flex items-center gap-1">
                  Open Toolkit <ExternalLink className="w-3 h-3" />
                </Link>
                <Link href="/audio" className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-white inline-flex items-center gap-1">
                  Open Audio <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {presets.length === 0 ? (
              <div className="p-6 text-center text-[#71717a]">
                No saved presets yet. Save presets in Motion &amp; Toolkit or Templates &amp; Exports to reuse them here.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {presets.map((pr) => (
                  <div key={pr._id} className="p-3.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] space-y-2">
                    <div className="font-bold text-white">{pr.name}</div>
                    <div className="text-[11px] text-[#d0bcff]">{pr.purpose || 'Reusable Preset'}</div>
                    <div className="text-[#71717a] line-clamp-2">{pr.description}</div>
                    <div className="flex items-center justify-between pt-1">
                      <Link href={`/assets/${pr._id}`} className="text-[#d0bcff] hover:underline">
                        Open Detail
                      </Link>
                      <Link href="/toolkit" className="text-zinc-300 hover:text-white">
                        Use in Toolkit
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <ExportStudioPanel
            mode={activeTab === 'queue' ? 'queue' : 'history'}
            exportsList={exportsList}
            assets={assets}
            projects={projects}
            activeWorkspaceId={activeWorkspaceId}
            onRefresh={loadData}
          />
        )}
      </main>

      {modalMode && (
        <TemplateEditorModal
          mode={modalMode}
          initialTemplate={modalTemplate}
          activeWorkspaceId={activeWorkspaceId}
          projects={projects}
          assets={assets}
          onClose={() => setModalMode(null)}
          onSaved={loadData}
        />
      )}
    </div>
  );
}
