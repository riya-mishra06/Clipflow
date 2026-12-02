'use client';

import React, { Suspense, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  CloudUpload,
  Link2,
  Cloud,
  Sparkles,
  FileText,
  FolderKanban,
  X,
  AlertCircle,
  Loader2,
  CheckCircle2,
  RotateCcw,
  Ban,
} from 'lucide-react';
import {
  ASSET_PURPOSE_OPTIONS,
  ASSET_TYPE_OPTIONS,
  USAGE_RIGHTS_OPTIONS,
  AssetTypeValue,
  UsageRightsValue,
  formatBytes,
} from '../assetConstants';

type InputMethod = 'upload' | 'link' | 'cloud' | 'ai' | 'text' | 'project_output';

interface QueuedFile {
  id: string;
  file: File;
  status: 'queued' | 'uploading' | 'ready' | 'failed' | 'cancelled' | 'duplicate';
  progress: number;
  error?: string;
  duplicateAssetId?: string;
  assetId?: string;
  xhr?: XMLHttpRequest;
}

interface SourcesData {
  workspaces: Array<{ _id: string; name: string; type: string }>;
  projects: Array<{
    _id: string;
    title: string;
    outputs?: Array<{ id: string; title: string; aspectRatio?: string }>;
  }>;
  campaigns: Array<{ _id: string; title: string; brand: string }>;
  products: Array<{ _id: string; title: string; productInfo?: { name?: string } }>;
  jobs: Array<{ _id: string; type: string; createdAt: string; result?: any }>;
}

function AddAssetContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialWorkspace =
    searchParams.get('workspaceId') ||
    (typeof window !== 'undefined' ? localStorage.getItem('clipflow_active_workspace_id') || '' : '');
  const initialProject = searchParams.get('projectId') || '';

  const [method, setMethod] = useState<InputMethod>('upload');
  const [sources, setSources] = useState<SourcesData>({
    workspaces: [],
    projects: [],
    campaigns: [],
    products: [],
    jobs: [],
  });

  // Shared Metadata
  const [name, setName] = useState('');
  const [assetType, setAssetType] = useState<AssetTypeValue>('video');
  const [purpose, setPurpose] = useState('Raw Footage');
  const [description, setDescription] = useState('');
  const [folder, setFolder] = useState('General');
  const [tagsInput, setTagsInput] = useState('');
  const [workspaceId, setWorkspaceId] = useState(initialWorkspace);
  const [selectedProjectId, setSelectedProjectId] = useState(initialProject);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [usageRightsStatus, setUsageRightsStatus] = useState<UsageRightsValue>('self_owned');
  const [originalCreator, setOriginalCreator] = useState('');

  // Method 1: Multi-file upload queue
  const [fileQueue, setFileQueue] = useState<QueuedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);

  // Method 2: External Link
  const [externalUrl, setExternalUrl] = useState('');
  const [detectedPlatform, setDetectedPlatform] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [inspectingUrl, setInspectingUrl] = useState(false);
  const [urlWarning, setUrlWarning] = useState<string | null>(null);

  // Method 4: AI Job
  const [selectedJobId, setSelectedJobId] = useState('');

  // Method 5: Text Asset
  const [textContent, setTextContent] = useState('');

  // Method 6: Project Output
  const [sourceProjectId, setSourceProjectId] = useState('');
  const [sourceOutputId, setSourceOutputId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = workspaceId ? `?workspaceId=${encodeURIComponent(workspaceId)}` : '';
    fetch(`/api/assets/sources${q}`)
      .then((r) => (r.ok ? r.json() : { data: null }))
      .then((json) => {
        if (json.data) setSources(json.data);
      })
      .catch(() => {});
  }, [workspaceId]);

  const inferTypeFromFile = (file: File): AssetTypeValue => {
    const ext = file.name.toLowerCase().split('.').pop() || '';
    if (['srt', 'vtt', 'ass', 'ssa'].includes(ext)) return 'subtitle';
    if (ext === 'gif' || ext === 'lottie') return 'motion';
    if (file.type.startsWith('video/')) return 'video';
    if (file.type.startsWith('audio/')) return 'audio';
    if (file.type.startsWith('image/')) return 'image';
    if (['pdf', 'docx', 'csv'].includes(ext)) return 'document';
    if (['txt', 'md'].includes(ext)) return 'text';
    return 'other';
  };

  const enqueueFiles = (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;

    const newItems: QueuedFile[] = list.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      status: 'queued',
      progress: 0,
    }));

    setFileQueue((prev) => [...prev, ...newItems]);
    if (!name && list[0]) {
      setName(list[0].name);
      setAssetType(inferTypeFromFile(list[0]));
    }
    setError(null);
  };

  const extractClientMediaDims = (file: File): Promise<{ width?: number; height?: number; durationMs?: number }> => {
    return new Promise((resolve) => {
      if (file.type.startsWith('image/')) {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve({ width: img.naturalWidth, height: img.naturalHeight });
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve({});
        };
        img.src = url;
        return;
      }
      if (file.type.startsWith('video/')) {
        const video = document.createElement('video');
        const url = URL.createObjectURL(file);
        video.preload = 'metadata';
        video.onloadedmetadata = () => {
          URL.revokeObjectURL(url);
          resolve({
            width: video.videoWidth || undefined,
            height: video.videoHeight || undefined,
            durationMs: Number.isFinite(video.duration) ? Math.round(video.duration * 1000) : undefined,
          });
        };
        video.onerror = () => {
          URL.revokeObjectURL(url);
          resolve({});
        };
        video.src = url;
        return;
      }
      if (file.type.startsWith('audio/')) {
        const audio = document.createElement('audio');
        const url = URL.createObjectURL(file);
        audio.preload = 'metadata';
        audio.onloadedmetadata = () => {
          URL.revokeObjectURL(url);
          resolve({
            durationMs: Number.isFinite(audio.duration) ? Math.round(audio.duration * 1000) : undefined,
          });
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          resolve({});
        };
        audio.src = url;
        return;
      }
      resolve({});
    });
  };

  const uploadSingleQueuedFile = async (item: QueuedFile, allowDuplicate = false) => {
    const dims = await extractClientMediaDims(item.file);
    const formData = new FormData();
    formData.append('file', item.file);
    formData.append('name', fileQueue.length === 1 && name.trim() ? name.trim() : item.file.name);
    formData.append('assetType', fileQueue.length === 1 ? assetType : inferTypeFromFile(item.file));
    formData.append('purpose', purpose);
    formData.append('description', description);
    formData.append('folder', folder || 'General');
    if (workspaceId && workspaceId !== 'all') formData.append('workspaceId', workspaceId);
    if (selectedProjectId) formData.append('projectId', selectedProjectId);
    formData.append('usageRightsStatus', usageRightsStatus);
    if (allowDuplicate) formData.append('allowDuplicate', 'true');
    if (dims.width) formData.append('width', String(dims.width));
    if (dims.height) formData.append('height', String(dims.height));
    if (dims.durationMs) formData.append('durationMs', String(dims.durationMs));
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    formData.append('tags', JSON.stringify(parsedTags));

    return new Promise<string | null>((resolve) => {
      const xhr = new XMLHttpRequest();
      setFileQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'uploading', progress: 0, xhr, error: undefined } : q))
      );

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          const pct = Math.round((ev.loaded / ev.total) * 100);
          setFileQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, progress: pct } : q)));
        }
      };

      xhr.onload = () => {
        let json: any = {};
        try {
          json = JSON.parse(xhr.responseText);
        } catch {
          // ignore
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          setFileQueue((prev) =>
            prev.map((q) =>
              q.id === item.id ? { ...q, status: 'ready', progress: 100, assetId: json.data?._id } : q
            )
          );
          resolve(json.data?._id || null);
        } else if (xhr.status === 409 && json.duplicateAssetId) {
          setFileQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: 'duplicate',
                    error: json.error,
                    duplicateAssetId: json.duplicateAssetId,
                  }
                : q
            )
          );
          resolve(null);
        } else {
          setFileQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? { ...q, status: 'failed', error: json.error || `Upload failed (${xhr.status})` }
                : q
            )
          );
          resolve(null);
        }
      };

      xhr.onerror = () => {
        setFileQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'failed', error: 'Network error during upload' } : q))
        );
        resolve(null);
      };

      xhr.onabort = () => {
        setFileQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'cancelled', error: 'Upload cancelled' } : q))
        );
        resolve(null);
      };

      xhr.open('POST', '/api/assets/upload');
      xhr.send(formData);
    });
  };

  const handleUploadAll = async () => {
    const pending = fileQueue.filter((q) => q.status === 'queued' || q.status === 'failed');
    if (pending.length === 0) {
      setError('Please select at least one file to upload.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const createdIds: string[] = [];
    for (const item of pending) {
      const id = await uploadSingleQueuedFile(item);
      if (id) createdIds.push(id);
    }
    setSubmitting(false);
    if (createdIds.length === 1 && fileQueue.length === 1) {
      router.push(`/assets/${createdIds[0]}`);
    } else if (createdIds.length > 0 && pending.length === createdIds.length) {
      router.push('/assets');
    }
  };

  const handleInspectUrl = async () => {
    if (!externalUrl.trim()) return;
    setInspectingUrl(true);
    setUrlWarning(null);
    setError(null);
    try {
      const res = await fetch('/api/assets/inspect-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: externalUrl.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to inspect URL');
      const meta = json.data;
      if (meta.title && !name.trim()) setName(meta.title);
      if (meta.description && !description.trim()) setDescription(meta.description);
      if (meta.platform) setDetectedPlatform(meta.platform);
      if (meta.thumbnailUrl) setThumbnailUrl(meta.thumbnailUrl);
      if (meta.fetchWarning) setUrlWarning(meta.fetchWarning);
    } catch (err: any) {
      setUrlWarning(err?.message || 'Could not inspect URL automatically. Enter metadata manually.');
    } finally {
      setInspectingUrl(false);
    }
  };

  const handleSaveNonFileAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || name.trim().length < 2) {
      setError('Asset name must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload: Record<string, any> = {
        name: name.trim(),
        purpose,
        description: description.trim(),
        folder: folder.trim() || 'General',
        tags,
        workspaceId: workspaceId && workspaceId !== 'all' ? workspaceId : undefined,
        attachedProjectIds: selectedProjectId ? [selectedProjectId] : [],
        linkedCampaignIds: selectedCampaignId ? [selectedCampaignId] : [],
        linkedProductIds: selectedProductId ? [selectedProductId] : [],
        usageRights: {
          status: usageRightsStatus,
          originalCreator: originalCreator.trim() || undefined,
          sourceUrl: externalUrl.trim() || undefined,
        },
      };

      if (method === 'link') {
        payload.kind = 'link';
        payload.assetType = 'external_link';
        payload.sourceType = 'external_url';
        payload.externalUrl = externalUrl.trim();
        payload.technicalMetadata = {
          platform: detectedPlatform || undefined,
          thumbnailUrl: thumbnailUrl || undefined,
        };
      } else if (method === 'text') {
        payload.kind = 'text';
        payload.assetType = 'text';
        payload.sourceType = 'manual_upload';
        payload.textContent = textContent;
      } else if (method === 'ai') {
        if (!selectedJobId) throw new Error('Select a completed AI generation job first.');
        payload.kind = 'generated';
        payload.assetType = assetType;
        payload.sourceType = 'ai_generation';
        payload.sourceJobId = selectedJobId;
      } else if (method === 'project_output') {
        if (!sourceProjectId || !sourceOutputId) {
          throw new Error('Select both a source project and output.');
        }
        payload.kind = 'project_output';
        payload.assetType = assetType;
        payload.sourceType = 'project_output';
        payload.sourceProjectId = sourceProjectId;
        payload.sourceOutputId = sourceOutputId;
      }

      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save asset');
      router.push(`/assets/${json.data._id}`);
    } catch (err: any) {
      setError(err?.message || 'Could not save asset');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSourceProject = sources.projects.find((p) => p._id === sourceProjectId);

  const methodTabs: Array<{ id: InputMethod; label: string; icon: React.ReactNode }> = [
    { id: 'upload', label: 'Upload Files', icon: <CloudUpload className="w-4 h-4" /> },
    { id: 'link', label: 'External Link', icon: <Link2 className="w-4 h-4" /> },
    { id: 'cloud', label: 'Cloud Import', icon: <Cloud className="w-4 h-4" /> },
    { id: 'ai', label: 'AI Generated', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'text', label: 'Create Text', icon: <FileText className="w-4 h-4" /> },
    { id: 'project_output', label: 'From Project', icon: <FolderKanban className="w-4 h-4" /> },
  ];

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/assets"
              className="p-2 rounded-lg bg-[#121215] border border-white/[0.08] text-[#a1a1aa] hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white font-headline">Add Asset</h1>
              <p className="text-xs text-[#a1a1aa]">
                Upload media, save external URLs without downloading, create text scripts, or import studio outputs.
              </p>
            </div>
          </div>
        </div>

        {/* 6 Input Method Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {methodTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMethod(tab.id);
                setError(null);
                if (tab.id === 'link') setAssetType('external_link');
                else if (tab.id === 'text') {
                  setAssetType('text');
                  setPurpose('Script');
                }
              }}
              className={`p-3 rounded-xl border text-left transition-colors flex flex-col gap-1.5 ${
                method === tab.id
                  ? 'bg-[#8b5cf6]/15 border-[#8b5cf6] text-white'
                  : 'bg-[#121215] border-white/[0.08] text-[#a1a1aa] hover:text-white'
              }`}
            >
              <span className={method === tab.id ? 'text-[#d0bcff]' : 'text-[#71717a]'}>{tab.icon}</span>
              <span className="text-xs font-semibold">{tab.label}</span>
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Method-Specific Input Area */}
        <div className="rounded-xl bg-[#121215] border border-white/[0.08] p-5 space-y-5">
          {method === 'upload' && (
            <div className="space-y-4">
              <div
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (e.dataTransfer.files) enqueueFiles(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                  dragActive
                    ? 'border-[#8b5cf6] bg-[#8b5cf6]/10'
                    : 'border-white/[0.12] hover:border-[#8b5cf6]/60 bg-[#0c0e13]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => e.target.files && enqueueFiles(e.target.files)}
                />
                <CloudUpload className="w-8 h-8 text-[#8b5cf6] mx-auto mb-2" />
                <p className="text-sm font-semibold text-white">Drop files here or click to browse</p>
                <p className="text-xs text-[#71717a] mt-1">
                  Supports video, audio, image, PDF, DOCX, CSV, TXT, SRT/VTT/ASS, JSON, ZIP (max 250 MB per file).
                </p>
              </div>

              {fileQueue.length > 0 && (
                <div className="space-y-2">
                  {fileQueue.map((q) => (
                    <div
                      key={q.id}
                      className="p-3 rounded-lg bg-[#0c0e13] border border-white/[0.08] flex flex-col gap-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{q.file.name}</div>
                          <div className="text-[11px] text-[#71717a] font-mono">
                            {formatBytes(q.file.size)} · {q.status.toUpperCase()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {q.status === 'uploading' && (
                            <button
                              type="button"
                              onClick={() => q.xhr?.abort()}
                              className="px-2 py-1 rounded bg-red-500/15 text-red-300 hover:bg-red-500/25 flex items-center gap-1"
                            >
                              <Ban className="w-3 h-3" /> Cancel
                            </button>
                          )}
                          {(q.status === 'failed' || q.status === 'cancelled') && (
                            <button
                              type="button"
                              onClick={() => uploadSingleQueuedFile(q)}
                              className="px-2 py-1 rounded bg-[#6366f1] text-white flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" /> Retry
                            </button>
                          )}
                          {q.status === 'duplicate' && (
                            <div className="flex items-center gap-2">
                              {q.duplicateAssetId && (
                                <Link
                                  href={`/assets/${q.duplicateAssetId}`}
                                  className="text-[#d0bcff] hover:underline"
                                >
                                  View Existing
                                </Link>
                              )}
                              <button
                                type="button"
                                onClick={() => uploadSingleQueuedFile(q, true)}
                                className="px-2 py-1 rounded bg-amber-500/20 text-amber-300"
                              >
                                Upload Anyway
                              </button>
                            </div>
                          )}
                          {q.status === 'ready' && q.assetId && (
                            <Link href={`/assets/${q.assetId}`} className="text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Open
                            </Link>
                          )}
                          {q.status === 'queued' && (
                            <button
                              type="button"
                              onClick={() => setFileQueue((prev) => prev.filter((x) => x.id !== q.id))}
                              className="text-[#71717a] hover:text-white"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                      {q.status === 'uploading' && (
                        <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                          <div
                            className="h-full bg-[#8b5cf6] transition-all"
                            style={{ width: `${q.progress}%` }}
                          />
                        </div>
                      )}
                      {q.error && <div className="text-[11px] text-amber-300">{q.error}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {method === 'link' && (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-white">External Source URL</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or Google Drive / Product / Reference URL"
                  className="flex-1 px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                />
                <button
                  type="button"
                  disabled={inspectingUrl || !externalUrl.trim()}
                  onClick={handleInspectUrl}
                  className="px-3.5 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.12] text-xs text-white font-semibold"
                >
                  {inspectingUrl ? 'Inspecting...' : 'Fetch Metadata'}
                </button>
              </div>
              <p className="text-[11px] text-[#71717a]">
                Saving an external URL stores only the link & permitted metadata — it does not download media files.
              </p>
              {urlWarning && (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                  {urlWarning}
                </div>
              )}
              {(detectedPlatform || thumbnailUrl) && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0c0e13] border border-white/[0.08]">
                  {thumbnailUrl && (
                    <img src={thumbnailUrl} alt="Preview" className="w-16 h-10 object-cover rounded" />
                  )}
                  <div className="text-xs">
                    <div className="text-white font-semibold">Detected platform: {detectedPlatform || 'website'}</div>
                    <div className="text-[#71717a] truncate max-w-md">{externalUrl}</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {method === 'cloud' && (
            <div className="p-5 rounded-xl bg-[#0c0e13] border border-amber-500/30 space-y-2 text-xs">
              <div className="font-bold text-amber-300 flex items-center gap-2">
                <Cloud className="w-4 h-4" />
                Cloud Storage OAuth Integration Not Configured
              </div>
              <p className="text-[#a1a1aa]">
                Direct authorized imports from Google Drive, Dropbox, or S3 require OAuth provider credentials
                (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, or S3 credentials) which are not configured in this
                environment.
              </p>
              <p className="text-zinc-300">
                To reference a Google Drive or cloud file right now without duplicating storage, use{' '}
                <button
                  type="button"
                  onClick={() => setMethod('link')}
                  className="text-[#d0bcff] underline font-semibold"
                >
                  Method 2 — External Link
                </button>
                .
              </p>
            </div>
          )}

          {method === 'ai' && (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-white">Completed Background / AI Jobs</label>
              {sources.jobs.length === 0 ? (
                <div className="p-4 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-xs text-[#a1a1aa]">
                  No completed AI or media generation jobs found for your account yet.
                </div>
              ) : (
                <select
                  value={selectedJobId}
                  onChange={(e) => {
                    setSelectedJobId(e.target.value);
                    const j = sources.jobs.find((x) => x._id === e.target.value);
                    if (j && !name) setName(`${j.type} Output`);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                >
                  <option value="">Select a completed job...</option>
                  {sources.jobs.map((j) => (
                    <option key={j._id} value={j._id}>
                      {j.type} — {new Date(j.createdAt).toLocaleDateString()} ({j._id.slice(-6)})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {method === 'text' && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-white">
                Text Content (Script, Prompt, Hook, Caption, Hashtags, or Storyboard)
              </label>
              <textarea
                rows={7}
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                placeholder="Write your reusable script, hook, prompt, or caption here..."
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white font-mono"
              />
            </div>
          )}

          {method === 'project_output' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-white mb-1">Source Project</label>
                <select
                  value={sourceProjectId}
                  onChange={(e) => {
                    setSourceProjectId(e.target.value);
                    setSourceOutputId('');
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                >
                  <option value="">Select project...</option>
                  {sources.projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-white mb-1">Project Output</label>
                <select
                  value={sourceOutputId}
                  onChange={(e) => {
                    setSourceOutputId(e.target.value);
                    const out = selectedSourceProject?.outputs?.find((o) => o.id === e.target.value);
                    if (out && !name) setName(out.title);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                >
                  <option value="">Select output...</option>
                  {(selectedSourceProject?.outputs || []).map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title} ({o.aspectRatio || '9:16'})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Metadata, Purpose, Associations & Usage Rights */}
          {method !== 'cloud' && (
            <form onSubmit={method === 'upload' ? (e) => { e.preventDefault(); handleUploadAll(); } : handleSaveNonFileAsset} className="space-y-4 pt-4 border-t border-white/[0.08]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-white mb-1">Asset Name *</label>
                  <input
                    type="text"
                    required={method !== 'upload' || fileQueue.length <= 1}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. GTA Gameplay Raw 4K"
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Asset Type *</label>
                  <select
                    value={assetType}
                    onChange={(e) => setAssetType(e.target.value as AssetTypeValue)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                  >
                    {ASSET_TYPE_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Asset Purpose *</label>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                  >
                    {ASSET_PURPOSE_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Workspace</label>
                  <select
                    value={workspaceId}
                    onChange={(e) => setWorkspaceId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                  >
                    <option value="">Personal / Global</option>
                    {sources.workspaces.map((w) => (
                      <option key={w._id} value={w._id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Link to Project (Optional)</label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                  >
                    <option value="">None (Reusable Future Asset)</option>
                    {sources.projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Folder</label>
                  <input
                    type="text"
                    value={folder}
                    onChange={(e) => setFolder(e.target.value)}
                    placeholder="General"
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Usage Rights</label>
                  <select
                    value={usageRightsStatus}
                    onChange={(e) => setUsageRightsStatus(e.target.value as UsageRightsValue)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                  >
                    {USAGE_RIGHTS_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Campaign (Optional)</label>
                  <select
                    value={selectedCampaignId}
                    onChange={(e) => setSelectedCampaignId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                  >
                    <option value="">None</option>
                    {sources.campaigns.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.title} ({c.brand})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Product / UGC (Optional)</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                  >
                    <option value="">None</option>
                    {sources.products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.productInfo?.name || p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="B-Roll, 9:16, Gaming"
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Original Creator / License Info</label>
                  <input
                    type="text"
                    value={originalCreator}
                    onChange={(e) => setOriginalCreator(e.target.value)}
                    placeholder="Creator handle or license note"
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1">Description / Production Notes</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Why was this asset added and how should it be used?"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-xs text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Link
                  href="/assets"
                  className="px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-xs text-white"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-xs font-semibold text-white disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{method === 'upload' ? 'Upload & Save Asset(s)' : 'Save Asset'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default function AssetUploadPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-6 h-6 text-[#8b5cf6] animate-spin" />
        </div>
      }
    >
      <AddAssetContent />
    </Suspense>
  );
}
