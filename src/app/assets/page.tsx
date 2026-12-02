'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Film,
  Music,
  Image as ImageIcon,
  FileText,
  Search,
  CloudUpload,
  HardDrive,
  Trash2,
  ExternalLink,
  Loader2,
  Link2,
  X,
  AlertCircle,
  RotateCcw,
  Star,
  MoreVertical,
  Folder,
  LayoutGrid,
  List,
  Sparkles,
  CheckSquare,
  Square,
  Archive,
  Tag,
  Plus,
  Copy,
  Layers,
  Subtitles,
  Palette,
  Wand2,
  Package,
  ShieldAlert,
} from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import {
  ASSET_PURPOSE_OPTIONS,
  ASSET_TYPE_OPTIONS,
  COLLECTION_TABS,
  SOURCE_TYPE_LABELS,
  USAGE_RIGHTS_OPTIONS,
  AssetSourceTypeValue,
  AssetTypeValue,
  UsageRightsValue,
  formatBytes,
  formatDurationMs,
} from './assetConstants';

interface AssetRecord {
  _id: string;
  name: string;
  kind: 'upload' | 'link' | 'text' | 'generated' | 'project_output';
  category: string;
  assetType?: AssetTypeValue;
  purpose?: string;
  sourceType?: AssetSourceTypeValue;
  description?: string;
  folder?: string;
  isFavorite?: boolean;
  workspaceId?: string;
  sharedWorkspaceIds?: string[];
  mimeType?: string;
  sizeBytes?: number;
  durationMs?: number;
  externalUrl?: string;
  objectKey?: string;
  projectTitle?: string;
  attachedProjectIds?: string[];
  linkedCampaignIds?: string[];
  linkedProductIds?: string[];
  usageCount?: number;
  confirmedOutputRefs?: Array<{ projectId: string; outputId: string; projectTitle?: string; outputTitle?: string }>;
  technicalMetadata?: {
    originalFilename?: string;
    fileFormat?: string;
    resolution?: string;
    platform?: string;
    thumbnailUrl?: string;
  };
  usageRights?: {
    status: UsageRightsValue;
  };
  tags: string[];
  archivedAt?: string | null;
  deletedAt?: string | null;
  expireAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface StorageStats {
  usedBytes: number;
  quotaBytes: number | null;
  diskFreeBytes: number | null;
  maxUploadBytes: number;
}

interface AssetStats {
  totalAssets: number;
  projectLinkedAssets: number;
  unusedAssets: number;
  favoritesCount: number;
  trashCount: number;
  folders: string[];
}

interface WorkspaceOption {
  _id: string;
  name: string;
  type: string;
}

export default function AssetLibraryPage() {
  const router = useRouter();

  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [stats, setStats] = useState<AssetStats>({
    totalAssets: 0,
    projectLinkedAssets: 0,
    unusedAssets: 0,
    favoritesCount: 0,
    trashCount: 0,
    folders: ['General'],
  });
  const [storage, setStorage] = useState<StorageStats>({
    usedBytes: 0,
    quotaBytes: null,
    diskFreeBytes: null,
    maxUploadBytes: 250 * 1024 * 1024,
  });
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('clipflow_active_workspace_id') || 'all';
    }
    return 'all';
  });

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'vault' | 'trash'>('vault');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [collection, setCollection] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedPurpose, setSelectedPurpose] = useState<string>('all');
  const [selectedUsageStatus, setSelectedUsageStatus] = useState<string>('all');
  const [selectedRights, setSelectedRights] = useState<string>('all');
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [search, setSearch] = useState('');

  // Multi-select & bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);
  const [bulkFolderInput, setBulkFolderInput] = useState('');
  const [showBulkFolderModal, setShowBulkFolderModal] = useState(false);
  const [bulkTagInput, setBulkTagInput] = useState('');
  const [showBulkTagModal, setShowBulkTagModal] = useState(false);

  // Action menus & modals
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssetRecord | null>(null);
  const [inUseWarning, setInUseWarning] = useState<{
    affectedProjects: Array<{ _id: string; title: string; status: string }>;
    confirmedOutputs: Array<{ projectId: string; outputId: string; projectTitle?: string; outputTitle?: string }>;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 250);

  useEffect(() => {
    fetch('/api/workspaces')
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((json) => setWorkspaces(json.data || []))
      .catch(() => {});
  }, []);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (activeWorkspaceId && activeWorkspaceId !== 'all') {
        params.set('workspaceId', activeWorkspaceId);
      }
      if (viewMode === 'trash') {
        params.set('trash', 'true');
      } else {
        params.set('collection', collection);
      }
      if (selectedType !== 'all') params.set('assetType', selectedType);
      if (selectedPurpose !== 'all') params.set('purpose', selectedPurpose);
      if (selectedUsageStatus !== 'all') params.set('usageStatus', selectedUsageStatus);
      if (selectedRights !== 'all') params.set('usageRights', selectedRights);
      if (selectedFolder !== 'all') params.set('folder', selectedFolder);
      if (sortBy) params.set('sort', sortBy);
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());

      const res = await fetch(`/api/assets?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load assets');
      }
      setAssets(json.data || []);
      if (json.stats) setStats(json.stats);
      if (json.storage) setStorage(json.storage);
      setSelectedIds([]);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load Asset Library');
      setAssets([]);
    } finally {
      setLoading(false);
    }
  }, [
    activeWorkspaceId,
    viewMode,
    collection,
    selectedType,
    selectedPurpose,
    selectedUsageStatus,
    selectedRights,
    selectedFolder,
    sortBy,
    debouncedSearch,
  ]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadAssets();
    });
    return () => {
      cancelled = true;
    };
  }, [loadAssets]);

  const workspaceMap = useMemo(() => {
    const map = new Map<string, WorkspaceOption>();
    for (const w of workspaces) map.set(w._id, w);
    return map;
  }, [workspaces]);

  const storageLabel = useMemo(() => {
    const used = formatBytes(storage.usedBytes);
    if (storage.quotaBytes) {
      return `${used} / ${formatBytes(storage.quotaBytes)}`;
    }
    return `${used} used`;
  }, [storage]);

  const [nowMs] = useState(() => Date.now());
  const getDaysRemaining = (expireAt?: string | null) => {
    if (!expireAt) return 7;
    const diffMs = new Date(expireAt).getTime() - nowMs;
    return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === assets.length) setSelectedIds([]);
    else setSelectedIds(assets.map((a) => a._id));
  };

  const handleToggleFavorite = async (asset: AssetRecord) => {
    try {
      const res = await fetch(`/api/assets/${asset._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_favorite' }),
      });
      if (res.ok) {
        const json = await res.json();
        setAssets((prev) => prev.map((a) => (a._id === asset._id ? json.data : a)));
      }
    } catch {
      // ignore
    }
  };

  const handleArchiveAsset = async (asset: AssetRecord) => {
    setOpenMenuId(null);
    const action = asset.archivedAt ? 'unarchive' : 'archive';
    const res = await fetch(`/api/assets/${asset._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      loadAssets();
    }
  };

  const handleCopyLink = (asset: AssetRecord) => {
    setOpenMenuId(null);
    const url = asset.externalUrl || `${window.location.origin}/assets/${asset._id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(asset._id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDeleteRequest = (asset: AssetRecord) => {
    setOpenMenuId(null);
    setInUseWarning(null);
    setDeleteTarget(asset);
  };

  const confirmDelete = async (force = false) => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const params = new URLSearchParams();
      if (viewMode === 'trash') params.set('permanent', 'true');
      if (force) params.set('force', 'true');
      const res = await fetch(`/api/assets/${deleteTarget._id}?${params.toString()}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (res.status === 409 && json.inUse) {
        setInUseWarning({
          affectedProjects: json.affectedProjects || [],
          confirmedOutputs: json.confirmedOutputs || [],
        });
        return;
      }
      if (!res.ok) {
        throw new Error(json.error || 'Delete failed');
      }
      setDeleteTarget(null);
      setInUseWarning(null);
      loadAssets();
    } catch (err: any) {
      setBulkNotice(err?.message || 'Could not delete asset');
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async (asset: AssetRecord) => {
    setRestoringId(asset._id);
    try {
      const res = await fetch(`/api/assets/${asset._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore' }),
      });
      if (res.ok) loadAssets();
    } finally {
      setRestoringId(null);
    }
  };

  const runBulkAction = async (
    action: 'tag' | 'move_folder' | 'archive' | 'trash' | 'restore' | 'permanent_delete',
    extra?: { tags?: string[]; folder?: string }
  ) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    setBulkNotice(null);
    try {
      const res = await fetch('/api/assets', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, assetIds: selectedIds, ...extra }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Bulk action failed');
      }
      setShowBulkFolderModal(false);
      setShowBulkTagModal(false);
      setBulkFolderInput('');
      setBulkTagInput('');
      loadAssets();
    } catch (err: any) {
      setBulkNotice(err?.message || 'Bulk action failed');
    } finally {
      setBulkBusy(false);
    }
  };

  const getTypeIcon = (asset: AssetRecord, sizeClass = 'w-5 h-5') => {
    const t = asset.assetType || asset.category;
    switch (t) {
      case 'video':
        return <Film className={`${sizeClass} text-[#818cf8]`} />;
      case 'audio':
        return <Music className={`${sizeClass} text-emerald-400`} />;
      case 'image':
        return <ImageIcon className={`${sizeClass} text-amber-400`} />;
      case 'external_link':
        return <Link2 className={`${sizeClass} text-sky-400`} />;
      case 'subtitle':
        return <Subtitles className={`${sizeClass} text-cyan-400`} />;
      case 'brand':
        return <Palette className={`${sizeClass} text-pink-400`} />;
      case 'motion':
        return <Wand2 className={`${sizeClass} text-violet-400`} />;
      case 'template':
        return <Layers className={`${sizeClass} text-indigo-400`} />;
      case 'text':
        return <FileText className={`${sizeClass} text-zinc-200`} />;
      case 'document':
        return <FileText className={`${sizeClass} text-orange-400`} />;
      default:
        return <Package className={`${sizeClass} text-zinc-400`} />;
    }
  };

  const getThumbnailPreview = (asset: AssetRecord) => {
    const t = asset.assetType || asset.category;
    if (asset.kind === 'upload' && t === 'image' && asset.objectKey) {
      return (
        <img
          src={`/api/assets/${asset._id}/media`}
          alt={asset.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      );
    }
    if (asset.technicalMetadata?.thumbnailUrl) {
      return (
        <img
          src={asset.technicalMetadata.thumbnailUrl}
          alt={asset.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      );
    }
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#0c0e13]/90 gap-1.5">
        {getTypeIcon(asset, 'w-7 h-7')}
        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
          {asset.technicalMetadata?.fileFormat || (asset.assetType || asset.category).replace('_', ' ')}
        </span>
      </div>
    );
  };

  const addAssetHref =
    activeWorkspaceId && activeWorkspaceId !== 'all'
      ? `/assets/upload?workspaceId=${encodeURIComponent(activeWorkspaceId)}`
      : '/assets/upload';

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 space-y-5">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-headline">
              Asset Library
            </h1>
            <p className="text-xs text-[#a1a1aa] mt-1">
              Manage, organize and reuse your creative resources across workspaces and productions.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Active Library vs Trash (7d) */}
            <div className="inline-flex p-1 rounded-lg bg-[#121215] border border-white/[0.08]">
              <button
                onClick={() => setViewMode('vault')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  viewMode === 'vault' ? 'bg-white/[0.1] text-white' : 'text-[#71717a] hover:text-white'
                }`}
              >
                Active Library
              </button>
              <button
                onClick={() => setViewMode('trash')}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  viewMode === 'trash'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'text-[#71717a] hover:text-red-400'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Trash ({stats.trashCount})</span>
              </button>
            </div>

            {/* Real Storage Usage Indicator */}
            <div
              title={
                storage.diskFreeBytes !== null
                  ? `Local disk free: ${formatBytes(storage.diskFreeBytes)} | Max upload: ${formatBytes(storage.maxUploadBytes)}`
                  : `Max upload: ${formatBytes(storage.maxUploadBytes)}`
              }
              className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-[#121215] border border-white/[0.08]"
            >
              <HardDrive className="w-3.5 h-3.5 text-[#8b5cf6]" />
              <span className="font-semibold text-white font-mono">{storageLabel}</span>
            </div>

            <Link
              href={addAssetHref}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Asset</span>
            </Link>
          </div>
        </div>

        {/* Overview KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => {
              setViewMode('vault');
              setCollection('all');
              setSelectedUsageStatus('all');
            }}
            className="text-left p-4 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50 transition-colors"
          >
            <div className="text-[11px] font-medium text-[#71717a] uppercase tracking-wider">Total Assets</div>
            <div className="text-2xl font-bold text-white mt-1 font-mono">{stats.totalAssets}</div>
            <div className="text-[11px] text-[#a1a1aa] mt-0.5">Active vault resources</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setViewMode('vault');
              setCollection('uploads');
            }}
            className="text-left p-4 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50 transition-colors"
          >
            <div className="text-[11px] font-medium text-[#71717a] uppercase tracking-wider">Storage Used</div>
            <div className="text-2xl font-bold text-white mt-1 font-mono">{formatBytes(storage.usedBytes)}</div>
            <div className="text-[11px] text-[#a1a1aa] mt-0.5">
              {storage.quotaBytes ? `Quota ${formatBytes(storage.quotaBytes)}` : 'Uploaded local files only'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setViewMode('vault');
              setCollection('project_assets');
            }}
            className="text-left p-4 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50 transition-colors"
          >
            <div className="text-[11px] font-medium text-[#71717a] uppercase tracking-wider">Project-Linked</div>
            <div className="text-2xl font-bold text-[#d0bcff] mt-1 font-mono">{stats.projectLinkedAssets}</div>
            <div className="text-[11px] text-[#a1a1aa] mt-0.5">Attached to productions</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setViewMode('vault');
              setCollection('unused');
            }}
            className="text-left p-4 rounded-xl bg-[#121215] border border-white/[0.08] hover:border-[#8b5cf6]/50 transition-colors"
          >
            <div className="text-[11px] font-medium text-[#71717a] uppercase tracking-wider">Unused Assets</div>
            <div className="text-2xl font-bold text-amber-300 mt-1 font-mono">{stats.unusedAssets}</div>
            <div className="text-[11px] text-[#a1a1aa] mt-0.5">Ready for reuse</div>
          </button>
        </div>

        {/* Collections Strip */}
        {viewMode === 'vault' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {COLLECTION_TABS.map((tab) => {
              const active = collection === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setCollection(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#8b5cf6]/20 text-[#d0bcff] border border-[#8b5cf6]/40'
                      : 'bg-[#121215] text-[#a1a1aa] border border-white/[0.06] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Search, Filters & View Controls */}
        <div className="p-3 rounded-xl bg-[#121215] border border-white/[0.08] space-y-3">
          <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#71717a] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, filename, description, tags, URL, or project..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white placeholder-[#71717a] focus:outline-none focus:border-[#8b5cf6]"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={activeWorkspaceId}
                onChange={(e) => {
                  const next = e.target.value;
                  setActiveWorkspaceId(next);
                  if (typeof window !== 'undefined' && next !== 'all') {
                    localStorage.setItem('clipflow_active_workspace_id', next);
                  }
                }}
                className="px-2.5 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#8b5cf6]"
              >
                <option value="all">All Workspaces</option>
                {workspaces.map((ws) => (
                  <option key={ws._id} value={ws._id}>
                    {ws.name}
                  </option>
                ))}
              </select>

              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#8b5cf6]"
              >
                <option value="all">All Types</option>
                {ASSET_TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>

              <select
                value={selectedPurpose}
                onChange={(e) => setSelectedPurpose(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#8b5cf6]"
              >
                <option value="all">All Purposes</option>
                {ASSET_PURPOSE_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <select
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#8b5cf6]"
              >
                <option value="all">All Folders</option>
                {stats.folders.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              <select
                value={selectedUsageStatus}
                onChange={(e) => setSelectedUsageStatus(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#8b5cf6]"
              >
                <option value="all">Any Usage</option>
                <option value="used">Confirmed Used</option>
                <option value="linked">Linked to Project</option>
                <option value="unused">Unused</option>
              </select>

              <select
                value={selectedRights}
                onChange={(e) => setSelectedRights(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#8b5cf6]"
              >
                <option value="all">All Rights</option>
                {USAGE_RIGHTS_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-[#8b5cf6]"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="name_asc">Name A–Z</option>
                <option value="size_desc">Largest Size</option>
                <option value="most_used">Most Used</option>
              </select>

              <div className="inline-flex p-0.5 rounded-lg bg-[#0c0e13] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setLayoutMode('grid')}
                  className={`p-1.5 rounded-md ${layoutMode === 'grid' ? 'bg-white/[0.1] text-white' : 'text-[#71717a]'}`}
                  title="Grid View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode('list')}
                  className={`p-1.5 rounded-md ${layoutMode === 'list' ? 'bg-white/[0.1] text-white' : 'text-[#71717a]'}`}
                  title="List View"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Bulk Selection Toolbar */}
          {assets.length > 0 && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-xs">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="inline-flex items-center gap-1.5 text-[#a1a1aa] hover:text-white"
              >
                {selectedIds.length === assets.length && assets.length > 0 ? (
                  <CheckSquare className="w-3.5 h-3.5 text-[#8b5cf6]" />
                ) : (
                  <Square className="w-3.5 h-3.5" />
                )}
                <span>
                  {selectedIds.length > 0 ? `${selectedIds.length} selected` : `Select all (${assets.length})`}
                </span>
              </button>

              {selectedIds.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  {viewMode === 'vault' ? (
                    <>
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => setShowBulkTagModal(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.1] text-white"
                      >
                        <Tag className="w-3 h-3" /> Add Tags
                      </button>
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => setShowBulkFolderModal(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.1] text-white"
                      >
                        <Folder className="w-3 h-3" /> Move Folder
                      </button>
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => runBulkAction('archive')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.1] text-white"
                      >
                        <Archive className="w-3 h-3" /> Archive
                      </button>
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => runBulkAction('trash')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/15 hover:bg-red-500/25 text-red-300"
                      >
                        <Trash2 className="w-3 h-3" /> Move to Trash
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => runBulkAction('restore')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300"
                      >
                        <RotateCcw className="w-3 h-3" /> Restore Selected
                      </button>
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => runBulkAction('permanent_delete')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/20 hover:bg-red-500/30 text-red-300"
                      >
                        <Trash2 className="w-3 h-3" /> Delete Permanently
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {bulkNotice && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-center justify-between">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {bulkNotice}
            </span>
            <button onClick={() => setBulkNotice(null)} className="text-amber-300 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Loading / Error / Empty / Assets */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-64 rounded-xl bg-[#121215] border border-white/[0.06] animate-pulse" />
            ))}
          </div>
        ) : loadError ? (
          <div className="p-8 rounded-xl bg-[#121215] border border-red-500/30 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-red-400 mx-auto" />
            <p className="text-sm text-white font-semibold">{loadError}</p>
            <button
              onClick={loadAssets}
              className="px-4 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.12] text-xs text-white font-medium"
            >
              Retry
            </button>
          </div>
        ) : assets.length === 0 ? (
          <div className="p-10 rounded-xl bg-[#121215] border border-white/[0.08] text-center space-y-3">
            <CloudUpload className="w-9 h-9 text-[#8b5cf6] mx-auto" />
            <h2 className="text-base font-bold text-white">
              {viewMode === 'trash' ? 'Trash is empty' : 'No matching assets found'}
            </h2>
            <p className="text-xs text-[#a1a1aa] max-w-md mx-auto">
              {viewMode === 'trash'
                ? 'Deleted assets stay in Trash for 7 days before automatic expiration.'
                : 'Upload files, save external URLs, create reusable text scripts, or import AI/project outputs.'}
            </p>
            {viewMode === 'vault' && (
              <Link
                href={addAssetHref}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add First Asset
              </Link>
            )}
          </div>
        ) : layoutMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {assets.map((asset) => {
              const selected = selectedIds.includes(asset._id);
              const wsName = asset.workspaceId ? workspaceMap.get(asset.workspaceId)?.name : null;
              const linkedCount = asset.attachedProjectIds?.length || 0;
              const usedCount = asset.usageCount || 0;
              const durationStr = formatDurationMs(asset.durationMs);
              const rightsRestricted =
                asset.usageRights?.status === 'reference_only' || asset.usageRights?.status === 'unknown';

              return (
                <div
                  key={asset._id}
                  className={`group rounded-xl bg-[#121215] border transition-colors flex flex-col overflow-hidden ${
                    selected ? 'border-[#8b5cf6]' : 'border-white/[0.08] hover:border-white/[0.18]'
                  }`}
                >
                  {/* Preview Box */}
                  <div className="relative h-36 bg-[#0c0e13] border-b border-white/[0.06] overflow-hidden">
                    <Link href={`/assets/${asset._id}`} className="block w-full h-full">
                      {getThumbnailPreview(asset)}
                    </Link>

                    {/* Checkbox */}
                    <button
                      type="button"
                      onClick={() => toggleSelect(asset._id)}
                      className="absolute top-2 left-2 p-1 rounded-md bg-black/60 text-white hover:bg-black/80"
                    >
                      {selected ? (
                        <CheckSquare className="w-3.5 h-3.5 text-[#d0bcff]" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-zinc-300" />
                      )}
                    </button>

                    {/* Favorite & Rights Warning */}
                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      {rightsRestricted && (
                        <span
                          title={`Usage rights: ${asset.usageRights?.status}`}
                          className="p-1 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300"
                        >
                          <ShieldAlert className="w-3 h-3" />
                        </span>
                      )}
                      {viewMode === 'vault' && (
                        <button
                          type="button"
                          onClick={() => handleToggleFavorite(asset)}
                          className="p-1 rounded-md bg-black/60 hover:bg-black/80"
                          title="Toggle Favorite"
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              asset.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-zinc-300'
                            }`}
                          />
                        </button>
                      )}
                    </div>

                    {/* Bottom-right duration / resolution pill */}
                    {(durationStr || asset.technicalMetadata?.resolution) && (
                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono text-white">
                        {durationStr || asset.technicalMetadata?.resolution}
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/assets/${asset._id}`}
                          className="text-sm font-semibold text-white hover:text-[#d0bcff] line-clamp-1"
                        >
                          {asset.name}
                        </Link>

                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setOpenMenuId(openMenuId === asset._id ? null : asset._id)}
                            className="p-1 rounded-md text-[#71717a] hover:text-white hover:bg-white/[0.06]"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {openMenuId === asset._id && (
                            <div className="absolute right-0 mt-1 w-48 rounded-lg bg-[#1a1b21] border border-white/[0.12] shadow-xl py-1 z-30 text-xs">
                              <Link
                                href={`/assets/${asset._id}`}
                                className="block px-3 py-1.5 text-white hover:bg-white/[0.06]"
                              >
                                Open Detail View
                              </Link>
                              <button
                                type="button"
                                onClick={() => router.push(`/projects/new?assetId=${asset._id}`)}
                                className="w-full text-left px-3 py-1.5 text-white hover:bg-white/[0.06]"
                              >
                                Create Project from Asset
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyLink(asset)}
                                className="w-full text-left px-3 py-1.5 text-white hover:bg-white/[0.06] flex items-center gap-1.5"
                              >
                                <Copy className="w-3 h-3" />
                                {copiedId === asset._id ? 'Copied!' : 'Copy Link'}
                              </button>
                              {viewMode === 'vault' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleArchiveAsset(asset)}
                                    className="w-full text-left px-3 py-1.5 text-white hover:bg-white/[0.06]"
                                  >
                                    {asset.archivedAt ? 'Unarchive' : 'Archive'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRequest(asset)}
                                    className="w-full text-left px-3 py-1.5 text-red-400 hover:bg-red-500/10"
                                  >
                                    Move to Trash
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleRestore(asset)}
                                    className="w-full text-left px-3 py-1.5 text-emerald-400 hover:bg-emerald-500/10"
                                  >
                                    Restore Asset
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRequest(asset)}
                                    className="w-full text-left px-3 py-1.5 text-red-400 hover:bg-red-500/10"
                                  >
                                    Delete Permanently
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Type & Purpose */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-white/[0.06] text-[10px] font-medium text-zinc-200 capitalize">
                          {(asset.assetType || asset.category).replace('_', ' ')}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#8b5cf6]/15 text-[10px] font-medium text-[#d0bcff]">
                          {asset.purpose || 'Reusable Resource'}
                        </span>
                      </div>
                    </div>

                    {/* Compact Footer Meta */}
                    <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#71717a]">
                      <span className="font-mono">
                        {asset.kind === 'link' ? 'External URL' : formatBytes(asset.sizeBytes)}
                      </span>
                      <div className="flex items-center gap-2">
                        {wsName && <span className="truncate max-w-[90px] text-zinc-400">{wsName}</span>}
                        <span title="Linked projects / Confirmed output uses" className="font-mono text-zinc-300">
                          {linkedCount}P · {usedCount}U
                        </span>
                      </div>
                    </div>

                    {viewMode === 'trash' && (
                      <div className="flex items-center justify-between pt-1 text-[11px] text-red-400">
                        <span>Expires in {getDaysRemaining(asset.expireAt)}d</span>
                        <button
                          type="button"
                          disabled={restoringId === asset._id}
                          onClick={() => handleRestore(asset)}
                          className="text-emerald-400 hover:underline font-medium"
                        >
                          {restoringId === asset._id ? 'Restoring...' : 'Restore'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* List View */
          <div className="rounded-xl bg-[#121215] border border-white/[0.08] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] text-[#71717a] uppercase text-[10px]">
                <tr>
                  <th className="p-3 w-8" />
                  <th className="p-3">Asset</th>
                  <th className="p-3">Type / Purpose</th>
                  <th className="p-3">Source</th>
                  <th className="p-3">Workspace</th>
                  <th className="p-3">Size</th>
                  <th className="p-3">Links / Used</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {assets.map((asset) => {
                  const selected = selectedIds.includes(asset._id);
                  const wsName = asset.workspaceId ? workspaceMap.get(asset.workspaceId)?.name : 'Global';
                  return (
                    <tr key={asset._id} className="hover:bg-white/[0.02]">
                      <td className="p-3">
                        <button type="button" onClick={() => toggleSelect(asset._id)}>
                          {selected ? (
                            <CheckSquare className="w-4 h-4 text-[#8b5cf6]" />
                          ) : (
                            <Square className="w-4 h-4 text-[#71717a]" />
                          )}
                        </button>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          {getTypeIcon(asset, 'w-4 h-4')}
                          <Link href={`/assets/${asset._id}`} className="font-semibold text-white hover:text-[#d0bcff]">
                            {asset.name}
                          </Link>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className="capitalize text-zinc-300">
                          {(asset.assetType || asset.category).replace('_', ' ')}
                        </span>
                        <span className="text-[#71717a]"> · {asset.purpose || 'Reusable Resource'}</span>
                      </td>
                      <td className="p-3 text-zinc-400">
                        {asset.sourceType ? SOURCE_TYPE_LABELS[asset.sourceType] : asset.kind}
                      </td>
                      <td className="p-3 text-zinc-400">{wsName}</td>
                      <td className="p-3 font-mono text-zinc-300">
                        {asset.kind === 'link' ? 'Link' : formatBytes(asset.sizeBytes)}
                      </td>
                      <td className="p-3 font-mono text-zinc-300">
                        {asset.attachedProjectIds?.length || 0}P · {asset.usageCount || 0}U
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link href={`/assets/${asset._id}`} className="text-[#d0bcff] hover:underline">
                            Open
                          </Link>
                          {viewMode === 'trash' ? (
                            <button
                              type="button"
                              onClick={() => handleRestore(asset)}
                              className="text-emerald-400 hover:underline"
                            >
                              Restore
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleDeleteRequest(asset)}
                              className="text-red-400 hover:underline"
                            >
                              Trash
                            </button>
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
      </main>

      {/* Delete / In-Use Warning Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-[#1a1b21] border border-white/[0.12] p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 text-red-400">
                <AlertCircle className="w-5 h-5" />
                <h3 className="text-base font-bold text-white">
                  {viewMode === 'trash' ? 'Permanently Delete Asset?' : 'Move Asset to Trash?'}
                </h3>
              </div>
              <button onClick={() => setDeleteTarget(null)} className="text-[#71717a] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#a1a1aa]">
              Asset: <strong className="text-white">{deleteTarget.name}</strong>
              {viewMode === 'trash'
                ? ' — This permanently removes the database record and physical file (if unreferenced elsewhere).'
                : ' — Soft-deleted assets remain recoverable in Trash for 7 days.'}
            </p>

            {inUseWarning && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-2 text-xs">
                <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Asset is actively linked in production!
                </div>
                {inUseWarning.affectedProjects.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-zinc-400">Linked Projects:</div>
                    {inUseWarning.affectedProjects.map((p) => (
                      <Link
                        key={p._id}
                        href={`/projects/${p._id}`}
                        className="flex items-center justify-between text-[#d0bcff] hover:underline"
                      >
                        <span>{p.title}</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                )}
                {inUseWarning.confirmedOutputs.length > 0 && (
                  <div className="text-zinc-300">
                    Confirmed in {inUseWarning.confirmedOutputs.length} output(s).
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-xs text-white"
              >
                Cancel
              </button>
              {inUseWarning ? (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => confirmDelete(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs text-white font-semibold"
                >
                  {deleting ? 'Deleting...' : 'Force Delete Anyway'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => confirmDelete(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs text-white font-semibold"
                >
                  {deleting ? 'Processing...' : viewMode === 'trash' ? 'Delete Permanently' : 'Move to Trash'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Move Folder Modal */}
      {showBulkFolderModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-[#1a1b21] border border-white/[0.12] p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Move {selectedIds.length} Asset(s) to Folder</h3>
            <input
              type="text"
              value={bulkFolderInput}
              onChange={(e) => setBulkFolderInput(e.target.value)}
              placeholder="e.g. Brand Kit, Raw Gameplay, Hooks"
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkFolderModal(false)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!bulkFolderInput.trim() || bulkBusy}
                onClick={() => runBulkAction('move_folder', { folder: bulkFolderInput.trim() })}
                className="px-3 py-1.5 rounded-lg bg-[#6366f1] text-xs text-white font-semibold"
              >
                Move
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Tag Modal */}
      {showBulkTagModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-[#1a1b21] border border-white/[0.12] p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Add Tags to {selectedIds.length} Asset(s)</h3>
            <input
              type="text"
              value={bulkTagInput}
              onChange={(e) => setBulkTagInput(e.target.value)}
              placeholder="Comma-separated tags (e.g. 9:16, UGC, Hook)"
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkTagModal(false)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-xs text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!bulkTagInput.trim() || bulkBusy}
                onClick={() =>
                  runBulkAction('tag', {
                    tags: bulkTagInput
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean),
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-[#6366f1] text-xs text-white font-semibold"
              >
                {bulkBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Apply Tags'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
