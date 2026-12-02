'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Film,
  Sparkles,
  Type,
  ArrowRightLeft,
  Wand2,
  Layers,
  Image as ImageIcon,
  Calculator,
  Plus,
  Upload,
  Search,
  ExternalLink,
  Download,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  ToolkitCreation,
  ToolkitMediaOption,
  ToolkitProjectOption,
  ToolkitWorkspaceOption,
  formatDurationMs,
} from './toolkitConstants';
import PlatformUtilitiesPanel from './PlatformUtilitiesPanel';
import VideoAndEffectsPanel from './VideoAndEffectsPanel';
import MotionAndImagePanel from './MotionAndImagePanel';

type ToolkitCategory =
  | 'video'
  | 'motion'
  | 'text'
  | 'transitions'
  | 'effects'
  | 'overlays'
  | 'image'
  | 'utilities';

export default function MotionToolkitPage() {
  const [creations, setCreations] = useState<ToolkitCreation[]>([]);
  const [videoAssets, setVideoAssets] = useState<ToolkitMediaOption[]>([]);
  const [imageAssets, setImageAssets] = useState<ToolkitMediaOption[]>([]);
  const [workspaces, setWorkspaces] = useState<ToolkitWorkspaceOption[]>([]);
  const [projects, setProjects] = useState<ToolkitProjectOption[]>([]);
  const [stats, setStats] = useState({
    totalMotionAssets: 0,
    savedPresets: 0,
    mediaTransformations: 0,
    activeRenderingJobs: 0,
  });
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('clipflow_active_workspace_id') || 'all';
    }
    return 'all';
  });
  const [activeCategory, setActiveCategory] = useState<ToolkitCategory>('utilities');
  const [creationFilter, setCreationFilter] = useState<'all' | 'rendered' | 'draft' | 'preset'>('all');
  const [search, setSearch] = useState('');
  const [loadedDraft, setLoadedDraft] = useState<ToolkitCreation | null>(null);
  const [passedDims, setPassedDims] = useState<{ w: number; h: number } | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadToolkit = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = activeWorkspaceId && activeWorkspaceId !== 'all' ? `?workspaceId=${encodeURIComponent(activeWorkspaceId)}` : '';
      const res = await fetch(`/api/toolkit${q}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load Motion & Toolkit');
      setCreations(json.data?.creations || []);
      setVideoAssets(json.data?.videoAssets || []);
      setImageAssets(json.data?.imageAssets || []);
      setWorkspaces(json.data?.workspaces || []);
      setProjects(json.data?.projects || []);
      if (json.stats) setStats(json.stats);
      setGeminiConfigured(Boolean(json.capabilities?.geminiConfigured));
    } catch (err: any) {
      setError(err?.message || 'Failed to load Motion & Toolkit');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadToolkit();
    });
    return () => {
      cancelled = true;
    };
  }, [loadToolkit]);

  const workspaceMap = useMemo(() => {
    const m = new Map<string, ToolkitWorkspaceOption>();
    for (const w of workspaces) m.set(w._id, w);
    return m;
  }, [workspaces]);

  const projectMap = useMemo(() => {
    const m = new Map<string, ToolkitProjectOption>();
    for (const p of projects) m.set(p._id, p);
    return m;
  }, [projects]);

  const filteredCreations = useMemo(() => {
    return creations.filter((c) => {
      const rs = c.technicalMetadata?.renderStatus;
      if (creationFilter === 'preset' && rs !== 'preset' && c.assetType !== 'template') return false;
      if (creationFilter === 'draft' && rs !== 'draft') return false;
      if (creationFilter === 'rendered' && !c.objectKey) return false;
      if (search.trim()) {
        const s = search.trim().toLowerCase();
        return (
          c.name.toLowerCase().includes(s) ||
          (c.purpose || '').toLowerCase().includes(s) ||
          (c.assetType || '').toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [creations, creationFilter, search]);

  const categories: Array<{ id: ToolkitCategory; label: string; desc: string; icon: React.ReactNode }> = [
    { id: 'video', label: 'Video Tools', desc: 'Crop, trim, speed, GIF, frame', icon: <Film className="w-4 h-4 text-[#818cf8]" /> },
    { id: 'motion', label: 'Motion Graphics', desc: 'Canvas editor & FFmpeg render', icon: <Sparkles className="w-4 h-4 text-[#d0bcff]" /> },
    { id: 'text', label: 'Text Animation', desc: 'Hooks, titles & kinetic text', icon: <Type className="w-4 h-4 text-emerald-400" /> },
    { id: 'transitions', label: 'Transitions', desc: '2-clip xfade video merges', icon: <ArrowRightLeft className="w-4 h-4 text-sky-400" /> },
    { id: 'effects', label: 'Visual Effects', desc: 'Color, blur, grain & filters', icon: <Wand2 className="w-4 h-4 text-pink-400" /> },
    { id: 'overlays', label: 'Overlays & Stickers', desc: 'Transparent WebM & badges', icon: <Layers className="w-4 h-4 text-amber-400" /> },
    { id: 'image', label: 'Image Tools', desc: 'Canvas edit & PNG/JPG/WebP', icon: <ImageIcon className="w-4 h-4 text-teal-400" /> },
    { id: 'utilities', label: 'Platform Utilities', desc: '9 production calculators', icon: <Calculator className="w-4 h-4 text-indigo-400" /> },
  ];

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-headline">
              Motion & Toolkit
            </h1>
            <p className="text-xs text-[#a1a1aa] mt-1">
              Transform, animate, enhance, and calculate production requirements across your workspaces.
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

            <Link
              href="/assets/upload"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#121215] border border-white/[0.08] hover:border-white/[0.2] text-xs font-semibold text-white"
            >
              <Upload className="w-3.5 h-3.5" /> Import Media
            </Link>

            <button
              type="button"
              onClick={() => setActiveCategory('motion')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Create Motion
            </button>
          </div>
        </div>

        {/* 4 Overview KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => setCreationFilter('all')}
            className="text-left p-4 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Total Motion Assets</div>
            <div className="text-2xl font-bold text-white font-mono mt-1">{stats.totalMotionAssets}</div>
          </button>

          <button
            type="button"
            onClick={() => setCreationFilter('preset')}
            className="text-left p-4 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Saved Presets</div>
            <div className="text-2xl font-bold text-[#d0bcff] font-mono mt-1">{stats.savedPresets}</div>
          </button>

          <button
            type="button"
            onClick={() => setCreationFilter('rendered')}
            className="text-left p-4 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Media Transformations</div>
            <div className="text-2xl font-bold text-emerald-400 font-mono mt-1">{stats.mediaTransformations}</div>
          </button>

          <div className="p-4 rounded-xl bg-[#121215] border border-white/[0.08]">
            <div className="text-[11px] text-[#71717a] uppercase">Active Rendering Jobs</div>
            <div className="text-2xl font-bold text-amber-300 font-mono mt-1">{stats.activeRenderingJobs}</div>
          </div>
        </div>

        {/* 8 Main Tool Categories */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`p-3 rounded-xl border text-left transition-colors ${
                activeCategory === cat.id
                  ? 'bg-[#8b5cf6]/15 border-[#8b5cf6] text-white'
                  : 'bg-[#121215] border-white/[0.08] text-[#a1a1aa] hover:text-white hover:border-white/[0.2]'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-xs text-white">
                {cat.icon}
                <span className="truncate">{cat.label}</span>
              </div>
              <div className="text-[11px] text-[#71717a] mt-1 truncate">{cat.desc}</div>
            </button>
          ))}
        </div>

        {/* Active Tool Workbench */}
        {activeCategory === 'utilities' && (
          <PlatformUtilitiesPanel
            onApplyDimensions={(w, h) => {
              setPassedDims({ w, h });
              setActiveCategory('video');
            }}
          />
        )}

        {(activeCategory === 'video' || activeCategory === 'transitions' || activeCategory === 'effects') && (
          <VideoAndEffectsPanel
            mode={activeCategory}
            videoAssets={videoAssets}
            projects={projects}
            activeWorkspaceId={activeWorkspaceId}
            initialWidth={passedDims?.w}
            initialHeight={passedDims?.h}
            onCreated={loadToolkit}
          />
        )}

        {(activeCategory === 'motion' ||
          activeCategory === 'text' ||
          activeCategory === 'overlays' ||
          activeCategory === 'image') && (
          <MotionAndImagePanel
            mode={activeCategory}
            imageAssets={imageAssets}
            videoAssets={videoAssets}
            projects={projects}
            activeWorkspaceId={activeWorkspaceId}
            geminiConfigured={geminiConfigured}
            loadedDraft={loadedDraft}
            onSaved={loadToolkit}
          />
        )}

        {/* Recent Creations & Saved Presets */}
        <div className="rounded-xl bg-[#121215] border border-white/[0.08] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white">Recent Creations & Presets</h2>
              <div className="inline-flex gap-1 text-[11px]">
                {(['all', 'rendered', 'draft', 'preset'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setCreationFilter(f)}
                    className={`px-2 py-0.5 rounded capitalize ${
                      creationFilter === f ? 'bg-[#8b5cf6]/25 text-[#d0bcff]' : 'text-[#71717a] hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#71717a] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search creations..."
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white"
                />
              </div>
              <Link href="/assets" className="text-xs text-[#d0bcff] hover:underline flex items-center gap-1">
                View All <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="p-8 flex items-center justify-center gap-2 text-xs text-[#71717a]">
              <Loader2 className="w-4 h-4 animate-spin text-[#8b5cf6]" /> Loading creations...
            </div>
          ) : error ? (
            <div className="p-6 text-center space-y-2 text-xs">
              <AlertCircle className="w-6 h-6 text-red-400 mx-auto" />
              <div className="text-white">{error}</div>
              <button type="button" onClick={loadToolkit} className="px-3 py-1 rounded bg-white/[0.08] text-white">
                Retry
              </button>
            </div>
          ) : filteredCreations.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#71717a]">
              No motion creations or presets yet. Use any tool above to render or save a draft/preset.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.06] text-[10px] uppercase text-[#71717a]">
                  <tr>
                    <th className="p-3">Creation</th>
                    <th className="p-3">Type / Purpose</th>
                    <th className="p-3">Specs</th>
                    <th className="p-3">Workspace</th>
                    <th className="p-3">Project</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredCreations.map((c) => {
                    const ws = c.workspaceId ? workspaceMap.get(c.workspaceId) : null;
                    const projId = c.attachedProjectIds?.[0];
                    const proj = projId ? projectMap.get(String(projId)) : null;
                    return (
                      <tr key={c._id} className="hover:bg-white/[0.02]">
                        <td className="p-3">
                          <Link href={`/assets/${c._id}`} className="font-semibold text-white hover:text-[#d0bcff]">
                            {c.name}
                          </Link>
                        </td>
                        <td className="p-3">
                          <span className="capitalize text-zinc-300">{c.assetType || 'motion'}</span>
                          <span className="text-[#71717a]"> · {c.purpose || 'Reusable Resource'}</span>
                        </td>
                        <td className="p-3 font-mono text-zinc-400">
                          {c.technicalMetadata?.resolution || c.technicalMetadata?.fileFormat || 'JSON'}{' '}
                          {c.durationMs ? `· ${formatDurationMs(c.durationMs)}` : ''}
                        </td>
                        <td className="p-3">
                          {ws ? (
                            <Link href={`/workspaces/${ws._id}`} className="text-zinc-300 hover:underline">
                              {ws.name}
                            </Link>
                          ) : (
                            <span className="text-[#71717a]">Global</span>
                          )}
                        </td>
                        <td className="p-3">
                          {proj ? (
                            <Link href={`/projects/${proj._id}`} className="text-[#d0bcff] hover:underline">
                              {proj.title}
                            </Link>
                          ) : (
                            <span className="text-[#71717a]">Unlinked</span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-2.5">
                            {c.configJson && (
                              <button
                                type="button"
                                onClick={() => {
                                  setLoadedDraft(c);
                                  setActiveCategory('motion');
                                }}
                                className="text-[#d0bcff] hover:underline"
                              >
                                Load
                              </button>
                            )}
                            <Link href={`/assets/${c._id}`} className="text-zinc-300 hover:text-white">
                              Detail
                            </Link>
                            {c.objectKey && (
                              <a href={`/api/assets/${c._id}/media?download=1`} className="text-zinc-300 hover:text-white" title="Download">
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
