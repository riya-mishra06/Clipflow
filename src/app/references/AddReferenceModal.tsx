'use client';

import React, { useState } from 'react';
import { X, Link2, CloudUpload, FileText, Loader2, AlertCircle, Sparkles } from 'lucide-react';
import { CollectionItem, REFERENCE_CATEGORIES, REFERENCE_PURPOSES } from './referenceConstants';

interface AddReferenceModalProps {
  activeWorkspaceId: string;
  collections: CollectionItem[];
  assets: Array<{ _id: string; name: string; assetType?: string; category: string }>;
  projects: Array<{ _id: string; title: string }>;
  onClose: () => void;
  onCreated: (refId: string, shouldAnalyze: boolean) => void;
}

export default function AddReferenceModal({
  activeWorkspaceId,
  collections,
  assets,
  projects,
  onClose,
  onCreated,
}: AddReferenceModalProps) {
  const [sourceTab, setSourceTab] = useState<'external_url' | 'upload' | 'text'>('external_url');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('Video Editing');
  const [selectedPurposes, setSelectedPurposes] = useState<string[]>(['Opening hook inspiration']);
  const [description, setDescription] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourcePlatform, setSourcePlatform] = useState('manual');
  const [creatorName, setCreatorName] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [durationSec, setDurationSec] = useState<number | undefined>(undefined);
  const [verifiedMetrics, setVerifiedMetrics] = useState<any>(undefined);
  const [urlNotice, setUrlNotice] = useState<string | null>(null);
  const [dupWarning, setDupWarning] = useState<{ _id: string; title: string } | null>(null);

  const [sourceAssetId, setSourceAssetId] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [textContent, setTextContent] = useState('');
  const [personalNotes, setPersonalNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const [inspecting, setInspecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInspectUrl = async () => {
    if (!sourceUrl.trim()) return;
    setInspecting(true);
    setError(null);
    setUrlNotice(null);
    setDupWarning(null);
    try {
      const res = await fetch('/api/references/inspect-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: sourceUrl.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to inspect URL');
      const d = json.data;
      if (d.title && !title) setTitle(d.title);
      if (d.description && !description) setDescription(d.description);
      if (d.creatorName && !creatorName) setCreatorName(d.creatorName);
      if (d.platform) setSourcePlatform(d.platform);
      if (d.thumbnailUrl) setThumbnailUrl(d.thumbnailUrl);
      if (d.durationSec) setDurationSec(d.durationSec);
      if (d.verifiedMetrics) setVerifiedMetrics(d.verifiedMetrics);
      if (d.notice) setUrlNotice(d.notice);
      if (json.duplicateReference) setDupWarning(json.duplicateReference);
    } catch (err: any) {
      setError(err?.message || 'URL inspection failed');
    } finally {
      setInspecting(false);
    }
  };

  const togglePurpose = (p: string) => {
    setSelectedPurposes((prev) =>
      prev.includes(p) ? (prev.length > 1 ? prev.filter((x) => x !== p) : prev) : [...prev, p]
    );
  };

  const handleSave = async (shouldAnalyze: boolean) => {
    if (!title.trim() || title.trim().length < 2) {
      setError('Reference title is required.');
      return;
    }
    if (selectedPurposes.length === 0) {
      setError('Select at least one purpose explaining why this reference was saved.');
      return;
    }
    setSaving(true);
    setError(null);

    try {
      let resolvedAssetId = sourceAssetId;

      if (sourceTab === 'upload' && uploadFile && !resolvedAssetId) {
        const fd = new FormData();
        fd.append('file', uploadFile);
        fd.append('name', title.trim());
        fd.append('purpose', 'Reference Content');
        fd.append('folder', 'Reference Media');
        fd.append('usageRightsStatus', 'reference_only');
        if (activeWorkspaceId !== 'all') fd.append('workspaceId', activeWorkspaceId);

        const upRes = await fetch('/api/assets/upload', { method: 'POST', body: fd });
        const upJson = await upRes.json();
        if (upRes.status === 409 && upJson.duplicateAssetId) {
          resolvedAssetId = upJson.duplicateAssetId;
        } else if (!upRes.ok) {
          throw new Error(upJson.error || 'File upload failed');
        } else {
          resolvedAssetId = upJson.data._id;
        }
      }

      const res = await fetch('/api/references', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          referenceType: sourceTab,
          category,
          purposes: selectedPurposes,
          description: description.trim(),
          sourcePlatform: sourceTab === 'external_url' ? sourcePlatform : sourceTab,
          sourceUrl: sourceTab === 'external_url' ? sourceUrl.trim() : undefined,
          creatorName: creatorName.trim() || undefined,
          sourceAssetId: resolvedAssetId || undefined,
          thumbnailUrl: thumbnailUrl || undefined,
          durationSec,
          textContent: sourceTab === 'text' ? textContent : undefined,
          personalNotes: personalNotes.trim(),
          tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
          workspaceId: activeWorkspaceId !== 'all' ? activeWorkspaceId : undefined,
          collectionIds: selectedCollectionIds,
          linkedProjectIds: selectedProjectId ? [selectedProjectId] : [],
          verifiedMetrics,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save reference');
      onCreated(json.data._id, shouldAnalyze);
    } catch (err: any) {
      setError(err?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#1a1b21] border border-white/[0.12] p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <h2 className="text-base font-bold text-white">Add Reference</h2>
          <button type="button" onClick={onClose} className="text-[#71717a] hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Primary Source Tabs */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'external_url', label: 'Add URL', icon: <Link2 className="w-3.5 h-3.5" /> },
            { id: 'upload', label: 'Upload / Asset', icon: <CloudUpload className="w-3.5 h-3.5" /> },
            { id: 'text', label: 'Text / Prompt', icon: <FileText className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSourceTab(t.id as any)}
              className={`p-2.5 rounded-lg border flex items-center justify-center gap-2 font-semibold ${
                sourceTab === t.id
                  ? 'bg-[#8b5cf6]/20 border-[#8b5cf6] text-white'
                  : 'bg-[#0c0e13] border-white/[0.08] text-[#a1a1aa]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {sourceTab === 'external_url' && (
          <div className="space-y-2">
            <label className="block text-[#a1a1aa]">External URL (YouTube, Instagram, TikTok, Website, etc.)</label>
            <div className="flex gap-2">
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="flex-1 px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              />
              <button
                type="button"
                disabled={inspecting || !sourceUrl.trim()}
                onClick={handleInspectUrl}
                className="px-3.5 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.12] text-white font-semibold"
              >
                {inspecting ? 'Inspecting...' : 'Fetch Metadata'}
              </button>
            </div>
            {urlNotice && <div className="p-2 rounded bg-amber-500/10 border border-amber-500/30 text-amber-200">{urlNotice}</div>}
            {dupWarning && (
              <div className="p-2 rounded bg-sky-500/10 border border-sky-500/30 text-sky-200">
                Similar reference already exists: <strong>{dupWarning.title}</strong>
              </div>
            )}
          </div>
        )}

        {sourceTab === 'upload' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#a1a1aa] mb-1">Upload New File</label>
              <input
                type="file"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setUploadFile(f);
                  if (f && !title) setTitle(f.name);
                }}
                className="w-full px-3 py-1.5 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              />
            </div>
            <div>
              <label className="block text-[#a1a1aa] mb-1">Or Reuse Existing Asset Library File</label>
              <select
                value={sourceAssetId}
                onChange={(e) => {
                  setSourceAssetId(e.target.value);
                  const a = assets.find((x) => x._id === e.target.value);
                  if (a && !title) setTitle(a.name);
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              >
                <option value="">None (use new upload)</option>
                {assets.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name} ({a.assetType || a.category})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {sourceTab === 'text' && (
          <div>
            <label className="block text-[#a1a1aa] mb-1">Text, Script, Hook, or AI Prompt *</label>
            <textarea
              rows={4}
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="Paste script, hook structure, or AI prompt..."
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white font-mono"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[#a1a1aa] mb-1">Reference Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fast Zoom Gaming Hook"
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            />
          </div>
          <div>
            <label className="block text-[#a1a1aa] mb-1">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            >
              {REFERENCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[#a1a1aa] mb-1">Creator / Source Name</label>
            <input
              type="text"
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              placeholder="@creator"
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            />
          </div>
        </div>

        {/* Mandatory Purpose Selection */}
        <div className="space-y-1.5">
          <label className="block text-white font-semibold">Why was this reference saved? (Purpose *) </label>
          <div className="flex flex-wrap gap-1.5">
            {REFERENCE_PURPOSES.map((p) => {
              const active = selectedPurposes.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePurpose(p)}
                  className={`px-2.5 py-1 rounded-full text-[11px] border ${
                    active
                      ? 'bg-[#8b5cf6]/25 border-[#8b5cf6] text-[#d0bcff]'
                      : 'bg-[#0c0e13] border-white/[0.08] text-zinc-400'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[#a1a1aa] mb-1">Link to Project (Optional)</label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            >
              <option value="">None</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[#a1a1aa] mb-1">Tags (comma-separated)</label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="hook, fast-cut, 9:16"
              className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
            />
          </div>
        </div>

        {collections.length > 0 && (
          <div>
            <label className="block text-[#a1a1aa] mb-1">Add to Collections</label>
            <div className="flex flex-wrap gap-2">
              {collections.map((c) => (
                <label key={c._id} className="inline-flex items-center gap-1.5 text-zinc-200">
                  <input
                    type="checkbox"
                    checked={selectedCollectionIds.includes(c._id)}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedCollectionIds((p) => [...p, c._id]);
                      else setSelectedCollectionIds((p) => p.filter((x) => x !== c._id));
                    }}
                  />
                  <span>{c.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-[#a1a1aa] mb-1">Personal Observations / Notes</label>
          <textarea
            rows={2}
            value={personalNotes}
            onChange={(e) => setPersonalNotes(e.target.value)}
            placeholder="What stood out about the pacing, framing, or hook?"
            className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.08]">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-white/[0.06] text-white">
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="px-4 py-2 rounded-lg bg-white/[0.1] text-white font-semibold"
          >
            {saving ? 'Saving...' : 'Save Reference'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>Save &amp; Analyze</span>
          </button>
        </div>
      </div>
    </div>
  );
}
