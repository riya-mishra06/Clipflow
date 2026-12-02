'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bookmark,
  Plus,
  Search,
  Star,
  FolderPlus,
  LayoutGrid,
  List,
  ExternalLink,
  Trash2,
  Loader2,
  AlertCircle,
  Link2,
  FileText,
  Film,
  Compass,
  GitCompare,
} from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import {
  CollectionItem,
  REFERENCE_CATEGORIES,
  ReferenceItem,
} from './referenceConstants';
import AddReferenceModal from './AddReferenceModal';

type MainTab = 'all' | 'collections' | 'analysis' | 'favorites';

export default function ReferenceLibraryPage() {
  const router = useRouter();

  const [references, setReferences] = useState<ReferenceItem[]>([]);
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [workspaces, setWorkspaces] = useState<Array<{ _id: string; name: string }>>([]);
  const [projects, setProjects] = useState<Array<{ _id: string; title: string }>>([]);
  const [assets, setAssets] = useState<Array<{ _id: string; name: string; assetType?: string; category: string }>>([]);
  const [stats, setStats] = useState({
    totalReferences: 0,
    analyzedReferences: 0,
    pendingAnalysis: 0,
    favoritesCount: 0,
    collectionsCount: 0,
    linkedProjectsCount: 0,
  });

  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('clipflow_active_workspace_id') || 'all';
    }
    return 'all';
  });
  const [activeTab, setActiveTab] = useState<MainTab>('all');
  const [viewLayout, setViewLayout] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [collectionFilter, setCollectionFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showColModal, setShowColModal] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');

  // Multi-reference comparison
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const debouncedSearch = useDebounce(search, 250);

  const loadReferences = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = new URLSearchParams();
      if (activeWorkspaceId && activeWorkspaceId !== 'all') p.set('workspaceId', activeWorkspaceId);
      if (activeTab === 'favorites') p.set('favorites', 'true');
      if (activeTab === 'analysis') p.set('analysisStatus', 'completed');
      if (categoryFilter !== 'all') p.set('category', categoryFilter);
      if (typeFilter !== 'all') p.set('referenceType', typeFilter);
      if (collectionFilter !== 'all') p.set('collectionId', collectionFilter);
      if (sortBy) p.set('sort', sortBy);
      if (debouncedSearch.trim()) p.set('search', debouncedSearch.trim());

      const res = await fetch(`/api/references?${p.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load Reference Library');
      setReferences(json.data?.references || []);
      setCollections(json.data?.collections || []);
      setWorkspaces(json.data?.workspaces || []);
      setProjects(json.data?.projects || []);
      setAssets(json.data?.assets || []);
      if (json.stats) setStats(json.stats);
    } catch (err: any) {
      setError(err?.message || 'Unable to load Reference Library');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId, activeTab, categoryFilter, typeFilter, collectionFilter, sortBy, debouncedSearch]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadReferences();
    });
    return () => {
      cancelled = true;
    };
  }, [loadReferences]);

  const workspaceMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const w of workspaces) m.set(w._id, w.name);
    return m;
  }, [workspaces]);

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    const res = await fetch('/api/references/collections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newColName.trim(),
        description: newColDesc.trim(),
        workspaceId: activeWorkspaceId !== 'all' ? activeWorkspaceId : undefined,
      }),
    });
    if (res.ok) {
      setShowColModal(false);
      setNewColName('');
      setNewColDesc('');
      loadReferences();
    }
  };

  const handleDeleteCollection = async (id: string) => {
    const res = await fetch(`/api/references/collections?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      if (collectionFilter === id) setCollectionFilter('all');
      loadReferences();
    }
  };

  const handleToggleFavorite = async (id: string) => {
    const res = await fetch(`/api/references/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_favorite' }),
    });
    if (res.ok) loadReferences();
  };

  const handleDeleteReference = async (id: string) => {
    const res = await fetch(`/api/references/${id}`, { method: 'DELETE' });
    if (res.ok) loadReferences();
  };

  const handleCompare = async () => {
    if (compareIds.length < 2) return;
    setComparing(true);
    try {
      const primaryId = compareIds[0];
      const res = await fetch(`/api/references/${primaryId}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'competitor', compareIds }),
      });
      if (res.ok) {
        router.push(`/references/${primaryId}`);
      }
    } finally {
      setComparing(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-headline">
              Reference Library
            </h1>
            <p className="text-xs text-[#a1a1aa] mt-1">
              Discover, collect, analyze with AI, and generate original production concepts.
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
              onClick={() => setShowColModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#121215] border border-white/[0.08] hover:border-white/[0.2] text-xs font-semibold text-white"
            >
              <FolderPlus className="w-3.5 h-3.5" /> Create Collection
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Add Reference
            </button>
          </div>
        </div>

        {/* 6 Overview KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            type="button"
            onClick={() => { setActiveTab('all'); setCollectionFilter('all'); }}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Total References</div>
            <div className="text-xl font-bold text-white font-mono mt-1">{stats.totalReferences}</div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('analysis')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Analyzed</div>
            <div className="text-xl font-bold text-emerald-400 font-mono mt-1">{stats.analyzedReferences}</div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Pending Analysis</div>
            <div className="text-xl font-bold text-amber-300 font-mono mt-1">{stats.pendingAnalysis}</div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('favorites')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Favorites</div>
            <div className="text-xl font-bold text-amber-400 font-mono mt-1">{stats.favoritesCount}</div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('collections')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Collections</div>
            <div className="text-xl font-bold text-[#d0bcff] font-mono mt-1">{stats.collectionsCount}</div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className="text-left p-3.5 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50"
          >
            <div className="text-[11px] text-[#71717a] uppercase">Linked Projects</div>
            <div className="text-xl font-bold text-white font-mono mt-1">{stats.linkedProjectsCount}</div>
          </button>
        </div>

        {/* 4 Primary Tabs + Quick Module Links */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: 'All References' },
                { id: 'collections', label: 'Collections' },
                { id: 'analysis', label: 'AI Analysis' },
                { id: 'favorites', label: 'Favorites' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                  activeTab === t.id
                    ? 'bg-[#8b5cf6]/20 text-[#d0bcff] border border-[#8b5cf6]/40'
                    : 'bg-[#121215] text-[#a1a1aa] border border-white/[0.06] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <Link href="/trends" className="text-[#d0bcff] hover:underline inline-flex items-center gap-1">
              <Compass className="w-3.5 h-3.5" /> Discover Trends
            </Link>
            <Link href="/ai-assistant" className="text-zinc-300 hover:underline">
              AI Assistant
            </Link>
            <Link href="/templates" className="text-zinc-300 hover:underline">
              Templates
            </Link>
          </div>
        </div>

        {/* Collections Tab */}
        {activeTab === 'collections' ? (
          <div className="space-y-4">
            {collections.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#121215] border border-white/[0.08] text-center space-y-3 text-xs">
                <FolderPlus className="w-8 h-8 text-[#8b5cf6] mx-auto" />
                <div className="text-white font-semibold">No collections created yet</div>
                <p className="text-[#a1a1aa]">
                  Group references into Pinterest-style boards (e.g. Gaming Hooks, UGC Skincare Ads, Motion Ideas).
                </p>
                <button
                  type="button"
                  onClick={() => setShowColModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] text-white font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Collection
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {collections.map((col) => {
                  const count = references.filter((r) => r.collectionIds?.includes(col._id)).length;
                  return (
                    <div key={col._id} className="rounded-xl bg-[#121215] border border-white/[0.08] p-4 space-y-3 text-xs">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-bold text-white text-sm">{col.name}</div>
                          <div className="text-[11px] text-[#71717a] mt-0.5">{count} reference(s)</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCollection(col._id)}
                          className="p-1 text-red-400 hover:text-red-300"
                          title="Delete collection (keeps references)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {col.description && <p className="text-[#a1a1aa] line-clamp-2">{col.description}</p>}
                      <button
                        type="button"
                        onClick={() => {
                          setCollectionFilter(col._id);
                          setActiveTab('all');
                        }}
                        className="text-[#d0bcff] hover:underline font-semibold"
                      >
                        Open Collection References →
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Search & Filters */}
            <div className="p-3 rounded-xl bg-[#121215] border border-white/[0.08] flex flex-col md:flex-row gap-2.5 items-stretch md:items-center">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#71717a] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, creator, URL, purpose, tags, notes, or transcript..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white"
                >
                  <option value="all">All Types</option>
                  <option value="external_url">External URL</option>
                  <option value="upload">Uploaded File</option>
                  <option value="text">Text / Prompt</option>
                </select>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white"
                >
                  <option value="all">All Categories</option>
                  {REFERENCE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={collectionFilter}
                  onChange={(e) => setCollectionFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white"
                >
                  <option value="all">All Collections</option>
                  {collections.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white"
                >
                  <option value="recent">Recently Added</option>
                  <option value="updated">Recently Updated</option>
                  <option value="name">Name</option>
                  <option value="most_used">Most Used</option>
                  <option value="views">Verified Views</option>
                </select>
                <div className="inline-flex p-0.5 rounded-lg bg-[#0c0e13] border border-white/[0.08]">
                  <button type="button" onClick={() => setViewLayout('grid')} className={`p-1.5 rounded ${viewLayout === 'grid' ? 'bg-white/[0.1] text-white' : 'text-[#71717a]'}`}>
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => setViewLayout('list')} className={`p-1.5 rounded ${viewLayout === 'list' ? 'bg-white/[0.1] text-white' : 'text-[#71717a]'}`}>
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {compareIds.length >= 2 && (
              <div className="p-3 rounded-lg bg-[#8b5cf6]/15 border border-[#8b5cf6]/40 flex items-center justify-between text-xs">
                <span className="text-white font-semibold">{compareIds.length} references selected for comparison</span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setCompareIds([])} className="text-[#a1a1aa] hover:text-white">
                    Clear
                  </button>
                  <button
                    type="button"
                    disabled={comparing}
                    onClick={handleCompare}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#6366f1] text-white font-semibold"
                  >
                    <GitCompare className="w-3.5 h-3.5" />
                    {comparing ? 'Comparing...' : 'Compare with Gemini'}
                  </button>
                </div>
              </div>
            )}

            {loading ? (
              <div className="p-10 flex items-center justify-center gap-2 text-xs text-[#71717a]">
                <Loader2 className="w-5 h-5 animate-spin text-[#8b5cf6]" /> Loading references...
              </div>
            ) : error ? (
              <div className="p-6 rounded-xl bg-[#121215] border border-red-500/30 text-center space-y-2 text-xs">
                <AlertCircle className="w-7 h-7 text-red-400 mx-auto" />
                <div className="text-white">{error}</div>
                <button type="button" onClick={loadReferences} className="px-3.5 py-1.5 rounded bg-white/[0.08] text-white">
                  Retry
                </button>
              </div>
            ) : references.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#121215] border border-white/[0.08] text-center space-y-3 text-xs">
                <Bookmark className="w-8 h-8 text-[#8b5cf6] mx-auto" />
                <div className="text-white font-semibold">No references saved yet</div>
                <p className="text-[#a1a1aa] max-w-md mx-auto">
                  Save YouTube, Instagram, or website links, upload media files, or store scripts &amp; prompts to
                  analyze with Gemini and turn into original projects.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] text-white font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add First Reference
                </button>
              </div>
            ) : (
              <div className={viewLayout === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-2'}>
                {references.map((ref) => {
                  const wsName = ref.workspaceId ? workspaceMap.get(ref.workspaceId) : null;
                  const isCompared = compareIds.includes(ref._id);
                  return (
                    <div key={ref._id} className="rounded-xl bg-[#121215] border border-white/[0.08] overflow-hidden flex flex-col justify-between text-xs">
                      <Link href={`/references/${ref._id}`} className="block relative h-36 bg-[#0c0e13] border-b border-white/[0.06] overflow-hidden">
                        {ref.thumbnailUrl ? (
                          <img src={ref.thumbnailUrl} alt={ref.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-zinc-500">
                            {ref.referenceType === 'external_url' ? (
                              <Link2 className="w-7 h-7 text-sky-400" />
                            ) : ref.referenceType === 'text' ? (
                              <FileText className="w-7 h-7 text-zinc-300" />
                            ) : (
                              <Film className="w-7 h-7 text-[#8b5cf6]" />
                            )}
                            <span className="text-[10px] font-mono uppercase">{ref.sourcePlatform}</span>
                          </div>
                        )}
                        <span
                          className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                            ref.analysisStatus === 'completed'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : ref.analysisStatus === 'failed'
                              ? 'bg-red-500/20 text-red-300'
                              : 'bg-black/70 text-zinc-300'
                          }`}
                        >
                          {ref.analysisStatus}
                        </span>
                      </Link>

                      <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <Link href={`/references/${ref._id}`} className="font-bold text-sm text-white hover:text-[#d0bcff] line-clamp-1">
                              {ref.title}
                            </Link>
                            <div className="flex items-center gap-1 shrink-0">
                              <input
                                type="checkbox"
                                checked={isCompared}
                                title="Select for multi-reference comparison"
                                onChange={(e) => {
                                  if (e.target.checked && compareIds.length < 5) {
                                    setCompareIds((p) => [...p, ref._id]);
                                  } else {
                                    setCompareIds((p) => p.filter((x) => x !== ref._id));
                                  }
                                }}
                              />
                              <button type="button" onClick={() => handleToggleFavorite(ref._id)}>
                                <Star className={`w-3.5 h-3.5 ${ref.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-zinc-500'}`} />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-white/[0.06] text-[10px] text-zinc-200">{ref.category}</span>
                            <span className="px-2 py-0.5 rounded bg-[#8b5cf6]/15 text-[10px] text-[#d0bcff]">
                              {ref.purposes?.[0]}
                            </span>
                          </div>

                          {ref.verifiedMetrics?.verificationStatus === 'verified_api' &&
                            typeof ref.verifiedMetrics.views === 'number' && (
                              <div className="text-[11px] font-mono text-emerald-300">
                                {ref.verifiedMetrics.views.toLocaleString()} verified views
                              </div>
                            )}
                        </div>

                        <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#71717a]">
                          <span>{wsName || ref.sourcePlatform}</span>
                          <div className="flex items-center gap-2">
                            {ref.sourceUrl && (
                              <a href={ref.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-zinc-300 hover:text-white" title="Open Original Source">
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button type="button" onClick={() => handleDeleteReference(ref._id)} className="text-red-400 hover:text-red-300" title="Delete Reference">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {showAddModal && (
        <AddReferenceModal
          activeWorkspaceId={activeWorkspaceId}
          collections={collections}
          assets={assets}
          projects={projects}
          onClose={() => setShowAddModal(false)}
          onCreated={async (refId, shouldAnalyze) => {
            setShowAddModal(false);
            if (shouldAnalyze) {
              await fetch(`/api/references/${refId}/analyze`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mode: 'detailed' }),
              }).catch(() => {});
              router.push(`/references/${refId}`);
            } else {
              loadReferences();
            }
          }}
        />
      )}

      {showColModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleCreateCollection} className="w-full max-w-sm rounded-xl bg-[#1a1b21] border border-white/[0.12] p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white">Create Reference Collection</h3>
            <input
              type="text"
              required
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="e.g. GTA Viral Hooks"
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            />
            <textarea
              rows={2}
              value={newColDesc}
              onChange={(e) => setNewColDesc(e.target.value)}
              placeholder="Optional description..."
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowColModal(false)} className="px-3 py-1.5 rounded bg-white/[0.06] text-white">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded bg-[#6366f1] text-white font-semibold">
                Create
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
