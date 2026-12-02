'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Music,
  FileText,
  ExternalLink,
  Loader2,
  AlertCircle,
  Check,
  Link2,
  Download,
  Star,
  Trash2,
  Archive,
  Save,
  Plus,
  ShieldAlert,
  Share2,
  FolderKanban,
  Wand2,
  Layers,
  X,
} from 'lucide-react';
import {
  ASSET_PURPOSE_OPTIONS,
  ASSET_TYPE_OPTIONS,
  SOURCE_TYPE_LABELS,
  USAGE_RIGHTS_OPTIONS,
  AssetSourceTypeValue,
  AssetTypeValue,
  UsageRightsValue,
  formatBytes,
  formatDurationMs,
} from '../assetConstants';

interface AssetDetail {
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
  sha256?: string;
  textContent?: string;
  tags: string[];
  attachedProjectIds?: string[];
  linkedCampaignIds?: string[];
  linkedProductIds?: string[];
  linkedReferenceIds?: string[];
  confirmedOutputRefs?: Array<{
    projectId: string;
    outputId: string;
    projectTitle?: string;
    outputTitle?: string;
    confirmedAt?: string;
  }>;
  usageCount?: number;
  lastUsedAt?: string | null;
  technicalMetadata?: {
    originalFilename?: string;
    fileFormat?: string;
    width?: number;
    height?: number;
    resolution?: string;
    aspectRatio?: string;
    frameRate?: number;
    audioFormat?: string;
    sampleRate?: number;
    platform?: string;
    thumbnailUrl?: string;
  };
  usageRights?: {
    status: UsageRightsValue;
    originalCreator?: string;
    sourceUrl?: string;
    licenseInfo?: string;
    attributionRequired?: boolean;
    restrictions?: string;
    expiresAt?: string | null;
  };
  status: string;
  archivedAt?: string | null;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Associations {
  workspace: { _id: string; name: string; type: string } | null;
  sharedWorkspaces: Array<{ _id: string; name: string; type: string }>;
  projects: Array<{
    _id: string;
    title: string;
    status: string;
    outputs?: Array<{ id: string; title: string }>;
  }>;
  campaigns: Array<{ _id: string; title: string; brand: string }>;
  products: Array<{ _id: string; title: string; productInfo?: { name?: string } }>;
  sourceJob: { _id: string; type: string; status: string } | null;
  sourceProject: { _id: string; title: string } | null;
}

interface StudioSources {
  workspaces: Array<{ _id: string; name: string }>;
  projects: Array<{
    _id: string;
    title: string;
    outputs?: Array<{ id: string; title: string }>;
  }>;
}

export default function AssetDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const assetId = params?.id as string;

  const [asset, setAsset] = useState<AssetDetail | null>(null);
  const [associations, setAssociations] = useState<Associations | null>(null);
  const [studioSources, setStudioSources] = useState<StudioSources>({ workspaces: [], projects: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Edit Metadata State
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<AssetTypeValue>('video');
  const [editPurpose, setEditPurpose] = useState('Reusable Resource');
  const [editFolder, setEditFolder] = useState('General');
  const [editDescription, setEditDescription] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editTextContent, setEditTextContent] = useState('');
  const [editRights, setEditRights] = useState<UsageRightsValue>('unknown');
  const [editCreator, setEditCreator] = useState('');
  const [editLicense, setEditLicense] = useState('');
  const [saving, setSaving] = useState(false);

  // Use in Project Modal
  const [showUseModal, setShowUseModal] = useState(false);
  const [targetProjectId, setTargetProjectId] = useState('');
  const [targetOutputId, setTargetOutputId] = useState('');
  const [markConfirmedUsage, setMarkConfirmedUsage] = useState(false);
  const [linkingProject, setLinkingProject] = useState(false);

  // Share Workspace Modal
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedSharedWs, setSelectedSharedWs] = useState<string[]>([]);

  // Delete Warning
  const [deleteWarning, setDeleteWarning] = useState<string | null>(null);

  const loadAsset = useCallback(async () => {
    if (!assetId) return;
    setLoading(true);
    setError(null);
    try {
      const [detailRes, srcRes] = await Promise.all([
        fetch(`/api/assets/${assetId}`, { cache: 'no-store' }),
        fetch('/api/assets/sources', { cache: 'no-store' }),
      ]);
      const detailJson = await detailRes.json();
      if (!detailRes.ok) {
        throw new Error(detailJson.error || 'Asset not found');
      }
      const a: AssetDetail = detailJson.data;
      setAsset(a);
      setAssociations(detailJson.associations || null);
      setEditName(a.name);
      setEditType(a.assetType || (a.category as AssetTypeValue) || 'video');
      setEditPurpose(a.purpose || 'Reusable Resource');
      setEditFolder(a.folder || 'General');
      setEditDescription(a.description || '');
      setEditTags((a.tags || []).join(', '));
      setEditTextContent(a.textContent || '');
      setEditRights(a.usageRights?.status || 'unknown');
      setEditCreator(a.usageRights?.originalCreator || '');
      setEditLicense(a.usageRights?.licenseInfo || '');
      setSelectedSharedWs(a.sharedWorkspaceIds || []);

      if (srcRes.ok) {
        const srcJson = await srcRes.json();
        if (srcJson.data) {
          setStudioSources({
            workspaces: srcJson.data.workspaces || [],
            projects: srcJson.data.projects || [],
          });
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load asset details');
    } finally {
      setLoading(false);
    }
  }, [assetId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadAsset();
    });
    return () => {
      cancelled = true;
    };
  }, [loadAsset]);

  const handleCopy = () => {
    if (typeof window !== 'undefined' && asset) {
      navigator.clipboard.writeText(asset.externalUrl || window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/assets/${asset._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          assetType: editType,
          purpose: editPurpose,
          folder: editFolder.trim() || 'General',
          description: editDescription.trim(),
          tags: editTags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          textContent: asset.kind === 'text' ? editTextContent : undefined,
          usageRights: {
            status: editRights,
            originalCreator: editCreator.trim() || undefined,
            licenseInfo: editLicense.trim() || undefined,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update');
      setEditing(false);
      loadAsset();
    } catch (err: any) {
      setError(err?.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!asset) return;
    const res = await fetch(`/api/assets/${asset._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_favorite' }),
    });
    if (res.ok) loadAsset();
  };

  const handleLinkToProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset || !targetProjectId) return;
    setLinkingProject(true);
    try {
      const proj = studioSources.projects.find((p) => p._id === targetProjectId);
      const out = proj?.outputs?.find((o) => o.id === targetOutputId);
      const res = await fetch(`/api/assets/${asset._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'link_project',
          projectId: targetProjectId,
          outputId: targetOutputId || undefined,
          outputTitle: out?.title,
          confirmedUsage: markConfirmedUsage && Boolean(targetOutputId),
        }),
      });
      if (res.ok) {
        setShowUseModal(false);
        setTargetProjectId('');
        setTargetOutputId('');
        setMarkConfirmedUsage(false);
        loadAsset();
      }
    } finally {
      setLinkingProject(false);
    }
  };

  const handleUnlinkProject = async (projectId: string, outputId?: string) => {
    if (!asset) return;
    await fetch(`/api/assets/${asset._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'unlink_project', projectId, outputId }),
    });
    loadAsset();
  };

  const handleSaveSharing = async () => {
    if (!asset) return;
    await fetch(`/api/assets/${asset._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sharedWorkspaceIds: selectedSharedWs }),
    });
    setShowShareModal(false);
    loadAsset();
  };

  const handleMoveToTrash = async (force = false) => {
    if (!asset) return;
    const res = await fetch(`/api/assets/${asset._id}${force ? '?force=true' : ''}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (res.status === 409 && json.inUse) {
      setDeleteWarning(json.error);
      return;
    }
    if (res.ok) {
      router.push('/assets');
    }
  };

  const renderPreview = () => {
    if (!asset) return null;
    const t = asset.assetType || asset.category;
    const mediaUrl = `/api/assets/${asset._id}/media`;

    if (asset.kind === 'link') {
      return (
        <div className="p-6 flex flex-col items-center justify-center text-center gap-3 min-h-[260px]">
          {asset.technicalMetadata?.thumbnailUrl ? (
            <img
              src={asset.technicalMetadata.thumbnailUrl}
              alt={asset.name}
              className="max-h-60 rounded-lg border border-white/[0.1] object-cover"
            />
          ) : (
            <Link2 className="w-12 h-12 text-sky-400" />
          )}
          <div className="text-xs text-[#a1a1aa] break-all max-w-lg">{asset.externalUrl}</div>
          {asset.externalUrl && (
            <a
              href={asset.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-xs font-semibold text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open Original Source
            </a>
          )}
        </div>
      );
    }

    if (asset.kind === 'text' || t === 'text') {
      return (
        <div className="p-5 bg-[#0c0e13] min-h-[240px] max-h-[420px] overflow-auto">
          <pre className="text-xs text-zinc-200 font-mono whitespace-pre-wrap leading-relaxed">
            {asset.textContent || 'No text content stored.'}
          </pre>
        </div>
      );
    }

    if (asset.objectKey) {
      if (t === 'video') {
        return (
          <video controls className="w-full max-h-[420px] bg-black" src={mediaUrl}>
            Your browser does not support video playback.
          </video>
        );
      }
      if (t === 'image' || t === 'brand') {
        return (
          <div className="p-4 flex items-center justify-center bg-[#0c0e13] min-h-[260px]">
            <img src={mediaUrl} alt={asset.name} className="max-h-[400px] rounded-lg object-contain" />
          </div>
        );
      }
      if (t === 'audio') {
        return (
          <div className="p-8 flex flex-col items-center justify-center gap-4 bg-[#0c0e13] min-h-[220px]">
            <Music className="w-12 h-12 text-emerald-400" />
            <audio controls className="w-full max-w-md" src={mediaUrl}>
              Your browser does not support audio playback.
            </audio>
          </div>
        );
      }
      if (asset.mimeType === 'application/pdf') {
        return <iframe src={mediaUrl} title={asset.name} className="w-full h-[420px] bg-white" />;
      }
    }

    return (
      <div className="p-10 flex flex-col items-center justify-center text-center gap-2 min-h-[240px] bg-[#0c0e13]">
        <FileText className="w-10 h-10 text-zinc-400" />
        <p className="text-xs text-white font-semibold">Inline preview not supported for this file format</p>
        <p className="text-[11px] text-[#71717a]">
          {asset.mimeType || asset.technicalMetadata?.fileFormat || 'Production resource'} — download to inspect locally.
        </p>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-7 h-7 text-[#8b5cf6] animate-spin" />
        <span className="text-xs text-[#71717a] font-mono">Loading Asset Inspector...</span>
      </div>
    );
  }

  if (error || !asset) {
    return (
      <div className="flex-1 max-w-3xl mx-auto w-full px-6 py-12 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
        <h1 className="text-lg font-bold text-white">{error || 'Asset not found'}</h1>
        <Link
          href="/assets"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/[0.08] text-xs text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Asset Library
        </Link>
      </div>
    );
  }

  const rightsRestricted =
    asset.usageRights?.status === 'reference_only' || asset.usageRights?.status === 'unknown';
  const selectedLinkProject = studioSources.projects.find((p) => p._id === targetProjectId);
  const durationLabel = formatDurationMs(asset.durationMs);

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/assets"
              className="p-2 rounded-lg bg-[#121215] border border-white/[0.08] text-[#a1a1aa] hover:text-white shrink-0"
              title="Return to Asset Library"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold text-white truncate">{asset.name}</h1>
                <span className="px-2 py-0.5 rounded bg-white/[0.08] text-[11px] text-zinc-200 capitalize">
                  {(asset.assetType || asset.category).replace('_', ' ')}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#8b5cf6]/20 text-[11px] text-[#d0bcff]">
                  {asset.purpose || 'Reusable Resource'}
                </span>
              </div>
              <p className="text-xs text-[#71717a] mt-0.5">
                Source: {asset.sourceType ? SOURCE_TYPE_LABELS[asset.sourceType] : asset.kind} · Folder:{' '}
                {asset.folder || 'General'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleToggleFavorite}
              className="p-2 rounded-lg bg-[#121215] border border-white/[0.08] hover:border-amber-400/40"
              title="Favorite"
            >
              <Star className={`w-4 h-4 ${asset.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'}`} />
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121215] border border-white/[0.08] text-xs text-white hover:bg-white/[0.06]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Link'}</span>
            </button>
            {asset.objectKey && (
              <a
                href={`/api/assets/${asset._id}/media?download=1`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121215] border border-white/[0.08] text-xs text-white hover:bg-white/[0.06]"
              >
                <Download className="w-3.5 h-3.5" /> Download
              </a>
            )}
            <button
              type="button"
              onClick={() => setShowUseModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Use in Project
            </button>
            <Link
              href={`/projects/new?assetId=${asset._id}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.12] text-xs font-semibold text-white"
            >
              <FolderKanban className="w-3.5 h-3.5" /> Create Project
            </Link>
          </div>
        </div>

        {/* Rights Warning */}
        {rightsRestricted && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Usage Rights Warning:</strong> Status is{' '}
                <span className="uppercase font-mono">{asset.usageRights?.status || 'unknown'}</span>. Verify
                licensing before publishing in monetized outputs.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 shrink-0"
            >
              Update Rights
            </button>
          </div>
        )}

        {deleteWarning && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-3 text-xs text-red-200">
            <span>{deleteWarning}</span>
            <button
              type="button"
              onClick={() => handleMoveToTrash(true)}
              className="px-3 py-1 rounded bg-red-600 text-white font-semibold shrink-0"
            >
              Force Move to Trash
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns: Preview + Metadata Editor + Contextual Tools */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl bg-[#121215] border border-white/[0.08] overflow-hidden">
              {renderPreview()}
            </div>

            {/* Metadata / Edit Panel */}
            <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">Asset Information & Rights</h2>
                <button
                  type="button"
                  onClick={() => setEditing(!editing)}
                  className="text-xs text-[#d0bcff] hover:underline font-medium"
                >
                  {editing ? 'Cancel Editing' : 'Edit Metadata'}
                </button>
              </div>

              {editing ? (
                <form onSubmit={handleSaveMetadata} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[#a1a1aa] mb-1">Name</label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[#a1a1aa] mb-1">Folder</label>
                      <input
                        type="text"
                        value={editFolder}
                        onChange={(e) => setEditFolder(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[#a1a1aa] mb-1">Asset Type</label>
                      <select
                        value={editType}
                        onChange={(e) => setEditType(e.target.value as AssetTypeValue)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                      >
                        {ASSET_TYPE_OPTIONS.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#a1a1aa] mb-1">Purpose</label>
                      <select
                        value={editPurpose}
                        onChange={(e) => setEditPurpose(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                      >
                        {ASSET_PURPOSE_OPTIONS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#a1a1aa] mb-1">Usage Rights</label>
                      <select
                        value={editRights}
                        onChange={(e) => setEditRights(e.target.value as UsageRightsValue)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                      >
                        {USAGE_RIGHTS_OPTIONS.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#a1a1aa] mb-1">Original Creator</label>
                      <input
                        type="text"
                        value={editCreator}
                        onChange={(e) => setEditCreator(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[#a1a1aa] mb-1">Tags (comma-separated)</label>
                    <input
                      type="text"
                      value={editTags}
                      onChange={(e) => setEditTags(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[#a1a1aa] mb-1">Description</label>
                    <textarea
                      rows={2}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                    />
                  </div>
                  {asset.kind === 'text' && (
                    <div>
                      <label className="block text-[#a1a1aa] mb-1">Text Content</label>
                      <textarea
                        rows={5}
                        value={editTextContent}
                        onChange={(e) => setEditTextContent(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white font-mono"
                      />
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] text-white font-semibold"
                  >
                    <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </form>
              ) : (
                <div className="space-y-3 text-xs">
                  {asset.description && <p className="text-zinc-300 leading-relaxed">{asset.description}</p>}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-white/[0.06]">
                    <div>
                      <div className="text-[#71717a]">File Size</div>
                      <div className="text-white font-mono mt-0.5">
                        {asset.kind === 'link' ? 'External URL' : formatBytes(asset.sizeBytes)}
                      </div>
                    </div>
                    {asset.mimeType && (
                      <div>
                        <div className="text-[#71717a]">MIME Type</div>
                        <div className="text-white font-mono mt-0.5 truncate">{asset.mimeType}</div>
                      </div>
                    )}
                    {asset.technicalMetadata?.resolution && (
                      <div>
                        <div className="text-[#71717a]">Resolution</div>
                        <div className="text-white font-mono mt-0.5">{asset.technicalMetadata.resolution}</div>
                      </div>
                    )}
                    {durationLabel && (
                      <div>
                        <div className="text-[#71717a]">Duration</div>
                        <div className="text-white font-mono mt-0.5">{durationLabel}</div>
                      </div>
                    )}
                    <div>
                      <div className="text-[#71717a]">Usage Rights</div>
                      <div className="text-white capitalize mt-0.5">
                        {(asset.usageRights?.status || 'unknown').replace('_', ' ')}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#71717a]">Added</div>
                      <div className="text-white mt-0.5">{new Date(asset.createdAt).toLocaleDateString()}</div>
                    </div>
                  </div>

                  {asset.tags?.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-2">
                      {asset.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded bg-white/[0.06] text-[11px] text-zinc-300"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Associations, Usage Tracking & Studio Actions */}
          <div className="space-y-4">
            {/* Workspace & Sharing */}
            <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">Workspace & Sharing</span>
                <button
                  type="button"
                  onClick={() => setShowShareModal(true)}
                  className="text-[#d0bcff] hover:underline flex items-center gap-1"
                >
                  <Share2 className="w-3 h-3" /> Share
                </button>
              </div>
              {associations?.workspace ? (
                <Link
                  href={`/workspaces/${associations.workspace._id}`}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] hover:border-[#8b5cf6]"
                >
                  <span className="font-semibold text-white">{associations.workspace.name}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#71717a]" />
                </Link>
              ) : (
                <div className="text-[#71717a]">Personal / Global Vault</div>
              )}
              {associations?.sharedWorkspaces && associations.sharedWorkspaces.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] text-[#71717a]">Shared with:</div>
                  {associations.sharedWorkspaces.map((sw) => (
                    <Link
                      key={sw._id}
                      href={`/workspaces/${sw._id}`}
                      className="block text-[#d0bcff] hover:underline"
                    >
                      {sw.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Production Usage Tracking */}
            <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">Production Usage</span>
                <span className="font-mono text-[#d0bcff]">
                  {asset.usageCount || 0} confirmed use(s)
                </span>
              </div>

              {associations?.projects && associations.projects.length > 0 ? (
                <div className="space-y-2">
                  {associations.projects.map((p) => (
                    <div
                      key={p._id}
                      className="p-2.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] flex items-center justify-between gap-2"
                    >
                      <Link href={`/projects/${p._id}`} className="font-semibold text-white hover:text-[#d0bcff] truncate">
                        {p.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleUnlinkProject(p._id)}
                        className="text-[11px] text-red-400 hover:underline shrink-0"
                      >
                        Unlink
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[#71717a]">Not linked to any project yet.</div>
              )}

              {asset.confirmedOutputRefs && asset.confirmedOutputRefs.length > 0 && (
                <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
                  <div className="text-[11px] font-semibold text-emerald-400">Confirmed Outputs:</div>
                  {asset.confirmedOutputRefs.map((ref) => (
                    <div key={`${ref.projectId}-${ref.outputId}`} className="flex items-center justify-between">
                      <Link
                        href={`/projects/${ref.projectId}?stage=production`}
                        className="text-[#d0bcff] hover:underline truncate"
                      >
                        {ref.projectTitle || 'Project'} — {ref.outputTitle || ref.outputId}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleUnlinkProject(ref.projectId, ref.outputId)}
                        className="text-[10px] text-[#71717a] hover:text-red-400"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Campaigns, Products & References */}
            <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-4 space-y-2.5 text-xs">
              <div className="font-bold text-white">Related Studio Entities</div>
              {associations?.campaigns?.map((c) => (
                <Link
                  key={c._id}
                  href={`/campaigns/${c._id}`}
                  className="flex items-center justify-between p-2 rounded bg-[#0c0e13] hover:bg-white/[0.04] text-[#d0bcff]"
                >
                  <span>Campaign: {c.title}</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              ))}
              {associations?.products?.map((pr) => (
                <Link
                  key={pr._id}
                  href={`/ugc/${pr._id}`}
                  className="flex items-center justify-between p-2 rounded bg-[#0c0e13] hover:bg-white/[0.04] text-[#d0bcff]"
                >
                  <span>Product: {pr.productInfo?.name || pr.title}</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              ))}
              {associations?.sourceJob && (
                <div className="p-2 rounded bg-[#0c0e13] text-zinc-300">
                  Origin Job: {associations.sourceJob.type} ({associations.sourceJob.status})
                </div>
              )}
              {(asset.assetType === 'motion' || asset.assetType === 'video') && (
                <Link
                  href="/toolkit"
                  className="flex items-center justify-between p-2 rounded bg-[#0c0e13] hover:bg-white/[0.04] text-white"
                >
                  <span className="flex items-center gap-1.5">
                    <Wand2 className="w-3.5 h-3.5 text-[#8b5cf6]" /> Open Motion & Toolkit
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              )}
              <Link
                href="/references"
                className="flex items-center justify-between p-2 rounded bg-[#0c0e13] hover:bg-white/[0.04] text-zinc-300"
              >
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#71717a]" /> Reference Library
                </span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>

            {/* Danger Zone */}
            <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-4 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/assets/${asset._id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: asset.archivedAt ? 'unarchive' : 'archive' }),
                  });
                  loadAsset();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-white"
              >
                <Archive className="w-3.5 h-3.5" /> {asset.archivedAt ? 'Unarchive' : 'Archive'}
              </button>
              <button
                type="button"
                onClick={() => handleMoveToTrash(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300"
              >
                <Trash2 className="w-3.5 h-3.5" /> Move to Trash
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Use in Project Modal */}
      {showUseModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleLinkToProject}
            className="w-full max-w-md rounded-xl bg-[#1a1b21] border border-white/[0.12] p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Use Asset in Existing Project</h3>
              <button type="button" onClick={() => setShowUseModal(false)} className="text-[#71717a]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Select Project *</label>
              <select
                required
                value={targetProjectId}
                onChange={(e) => {
                  setTargetProjectId(e.target.value);
                  setTargetOutputId('');
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                <option value="">Choose a project...</option>
                {studioSources.projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            {selectedLinkProject?.outputs && selectedLinkProject.outputs.length > 0 && (
              <div>
                <label className="block text-[#a1a1aa] mb-1">Specific Output / Clip (Optional)</label>
                <select
                  value={targetOutputId}
                  onChange={(e) => setTargetOutputId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                >
                  <option value="">Project-level attachment only</option>
                  {selectedLinkProject.outputs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {targetOutputId && (
              <label className="flex items-center gap-2 text-zinc-200">
                <input
                  type="checkbox"
                  checked={markConfirmedUsage}
                  onChange={(e) => setMarkConfirmedUsage(e.target.checked)}
                />
                <span>Record as confirmed production usage in this output</span>
              </label>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowUseModal(false)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={linkingProject}
                className="px-4 py-1.5 rounded-lg bg-[#6366f1] text-white font-semibold"
              >
                {linkingProject ? 'Linking...' : 'Link Asset'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Share Workspace Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-[#1a1b21] border border-white/[0.12] p-5 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-white">Share with Authorized Workspaces</h3>
            <div className="space-y-2 max-h-52 overflow-auto">
              {studioSources.workspaces
                .filter((w) => w._id !== asset.workspaceId)
                .map((w) => (
                  <label key={w._id} className="flex items-center gap-2 text-zinc-200">
                    <input
                      type="checkbox"
                      checked={selectedSharedWs.includes(w._id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedSharedWs((p) => [...p, w._id]);
                        else setSelectedSharedWs((p) => p.filter((x) => x !== w._id));
                      }}
                    />
                    <span>{w.name}</span>
                  </label>
                ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSharing}
                className="px-4 py-1.5 rounded-lg bg-[#6366f1] text-white font-semibold"
              >
                Save Sharing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
