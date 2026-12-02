'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X, Plus, Trash2, ArrowUp, ArrowDown, Save, Loader2, AlertCircle, Play } from 'lucide-react';
import {
  STARTER_STRUCTURES,
  StudioAssetItem,
  StudioProjectItem,
  TEMPLATE_CATEGORIES,
  TemplatePlaceholder,
  TemplateRecord,
  TemplateScene,
} from './templateConstants';

interface TemplateEditorModalProps {
  mode: 'create' | 'edit' | 'apply';
  initialTemplate?: TemplateRecord | null;
  activeWorkspaceId: string;
  projects: StudioProjectItem[];
  assets: StudioAssetItem[];
  onClose: () => void;
  onSaved: () => void;
}

export default function TemplateEditorModal({
  mode,
  initialTemplate,
  activeWorkspaceId,
  projects,
  assets,
  onClose,
  onSaved,
}: TemplateEditorModalProps) {
  const router = useRouter();

  const [name, setName] = useState(initialTemplate?.name || '');
  const [category, setCategory] = useState(initialTemplate?.category || 'Video Templates');
  const [purpose, setPurpose] = useState(initialTemplate?.purpose || 'Short-Form Production');
  const [description, setDescription] = useState(initialTemplate?.description || '');
  const [targetPlatform, setTargetPlatform] = useState(initialTemplate?.targetPlatform || 'Instagram Reels');
  const [aspectRatio, setAspectRatio] = useState(initialTemplate?.aspectRatio || '9:16');
  const [sourceProjectId, setSourceProjectId] = useState('');
  const [scenes, setScenes] = useState<TemplateScene[]>(
    initialTemplate?.scenes?.length
      ? initialTemplate.scenes
      : [
          { id: 's-1', title: 'Opening Hook', role: 'Opening Hook', durationSec: 3, promptOrScript: '' },
          { id: 's-2', title: 'Main Content', role: 'Main Content', durationSec: 20, promptOrScript: '' },
          { id: 's-3', title: 'Call to Action', role: 'Call to Action', durationSec: 5, promptOrScript: '' },
        ]
  );
  const [placeholders, setPlaceholders] = useState<TemplatePlaceholder[]>(
    initialTemplate?.placeholders || [
      { id: 'p-1', name: 'Primary Footage', expectedAssetType: 'video', required: true },
    ]
  );

  // Apply to Project state
  const [applyTarget, setApplyTarget] = useState<'new_project' | 'existing_project'>('new_project');
  const [newProjectTitle, setNewProjectTitle] = useState(
    initialTemplate ? `${initialTemplate.name} — Project` : ''
  );
  const [targetProjectId, setTargetProjectId] = useState('');
  const [replacementAssetIds, setReplacementAssetIds] = useState<string[]>([]);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalDur = scenes.reduce((sum, s) => sum + (Number(s.durationSec) || 0), 0);

  const loadStarter = (cat: string) => {
    const starter = STARTER_STRUCTURES[cat];
    if (!starter) return;
    setScenes(
      starter.map((s, i) => ({
        id: `s-${Date.now()}-${i}`,
        title: s.title,
        role: s.role,
        durationSec: s.durationSec,
        promptOrScript: '',
      }))
    );
  };

  const moveScene = (idx: number, dir: -1 | 1) => {
    const next = [...scenes];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setScenes(next);
  };

  const handleSaveTemplate = async (isDraft: boolean) => {
    if (!name.trim() || name.trim().length < 2) {
      setError('Template name must be at least 2 characters.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        category,
        purpose: purpose.trim(),
        description: description.trim(),
        targetPlatform,
        aspectRatio,
        defaultDurationSec: Math.max(1, Math.round(totalDur)),
        scenes,
        placeholders,
        isDraft,
        workspaceId: activeWorkspaceId !== 'all' ? activeWorkspaceId : undefined,
        sourceProjectId: sourceProjectId || undefined,
      };

      const url = mode === 'edit' && initialTemplate ? `/api/templates/${initialTemplate._id}` : '/api/templates';
      const method = mode === 'edit' && initialTemplate ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save template');
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initialTemplate) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/templates/${initialTemplate._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'apply',
          applyTarget,
          newProjectTitle: newProjectTitle.trim(),
          projectId: targetProjectId || undefined,
          workspaceId: activeWorkspaceId !== 'all' ? activeWorkspaceId : undefined,
          replacementAssetIds,
          confirmOverwrite,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to apply template');
      onSaved();
      const createdProjId = json.data?.project?._id;
      if (createdProjId) {
        router.push(`/projects/${createdProjId}`);
      } else {
        onClose();
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to apply template');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#1a1b21] border border-white/[0.12] p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <h2 className="text-base font-bold text-white">
            {mode === 'apply'
              ? `Apply Template: ${initialTemplate?.name}`
              : mode === 'edit'
              ? `Edit Template (v${initialTemplate?.version || 1})`
              : 'Create Reusable Template'}
          </h2>
          <button type="button" onClick={onClose} className="text-[#71717a] hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'apply' && initialTemplate ? (
          <form onSubmit={handleApplyTemplate} className="space-y-4">
            <div className="p-3 rounded-lg bg-[#0c0e13] border border-white/[0.08] text-[#a1a1aa]">
              Applying creates an independent project configuration preserving Template ID &amp; Version (v
              {initialTemplate.version}). The original template will not be modified.
            </div>

            <div className="flex gap-3">
              <label className="inline-flex items-center gap-1.5 text-white">
                <input
                  type="radio"
                  checked={applyTarget === 'new_project'}
                  onChange={() => setApplyTarget('new_project')}
                />
                Create New Project
              </label>
              <label className="inline-flex items-center gap-1.5 text-white">
                <input
                  type="radio"
                  checked={applyTarget === 'existing_project'}
                  onChange={() => setApplyTarget('existing_project')}
                />
                Apply to Existing Project
              </label>
            </div>

            {applyTarget === 'new_project' ? (
              <div>
                <label className="block text-[#a1a1aa] mb-1">New Project Title *</label>
                <input
                  type="text"
                  required
                  value={newProjectTitle}
                  onChange={(e) => setNewProjectTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                />
              </div>
            ) : (
              <div>
                <label className="block text-[#a1a1aa] mb-1">Target Project *</label>
                <select
                  required
                  value={targetProjectId}
                  onChange={(e) => setTargetProjectId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                >
                  <option value="">Choose a project...</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[#a1a1aa] mb-1">
                Select Assets for Placeholders ({initialTemplate.placeholders?.length || 0} defined)
              </label>
              <div className="max-h-36 overflow-y-auto p-2 rounded-lg bg-[#0c0e13] border border-white/[0.08] space-y-1.5">
                {assets.slice(0, 30).map((a) => (
                  <label key={a._id} className="flex items-center gap-2 text-zinc-200">
                    <input
                      type="checkbox"
                      checked={replacementAssetIds.includes(a._id)}
                      onChange={(e) => {
                        if (e.target.checked) setReplacementAssetIds((p) => [...p, a._id]);
                        else setReplacementAssetIds((p) => p.filter((x) => x !== a._id));
                      }}
                    />
                    <span>{a.name}</span>
                    <span className="text-[#71717a] capitalize">({a.assetType || a.category})</span>
                  </label>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-amber-200">
              <input
                type="checkbox"
                checked={confirmOverwrite}
                onChange={(e) => setConfirmOverwrite(e.target.checked)}
              />
              <span>Proceed even if optional/placeholder assets are unmapped or target script is overwritten</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-white/[0.06] text-white">
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] text-white font-semibold"
              >
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                <span>Apply &amp; Open Project</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[#a1a1aa] mb-1">Template Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Viral Gaming Hook 9:16"
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                />
              </div>
              <div>
                <label className="block text-[#a1a1aa] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    if (mode === 'create' && STARTER_STRUCTURES[e.target.value]) {
                      loadStarter(e.target.value);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                >
                  {TEMPLATE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#a1a1aa] mb-1">Purpose *</label>
                <input
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[#a1a1aa] mb-1">Target Platform</label>
                <input
                  type="text"
                  value={targetPlatform}
                  onChange={(e) => setTargetPlatform(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                />
              </div>
              <div>
                <label className="block text-[#a1a1aa] mb-1">Aspect Ratio</label>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                >
                  <option value="9:16">9:16 (Vertical)</option>
                  <option value="16:9">16:9 (Landscape)</option>
                  <option value="1:1">1:1 (Square)</option>
                  <option value="4:5">4:5 (Portrait)</option>
                </select>
              </div>
              {mode === 'create' && (
                <div>
                  <label className="block text-[#a1a1aa] mb-1">Save From Project (Optional)</label>
                  <select
                    value={sourceProjectId}
                    onChange={(e) => setSourceProjectId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
                  >
                    <option value="">Create from scratch / starter</option>
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[#a1a1aa] mb-1">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0c0e13] border border-white/[0.1] text-white"
              />
            </div>

            {/* Scene Structure */}
            <div className="space-y-2 pt-2 border-t border-white/[0.08]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">
                  Scene Structure ({scenes.length} scenes · {totalDur}s total)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setScenes((s) => [
                      ...s,
                      { id: `s-${Date.now()}`, title: `Scene ${s.length + 1}`, role: 'Supporting Scene', durationSec: 5, promptOrScript: '' },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/[0.08] text-white"
                >
                  <Plus className="w-3 h-3" /> Add Scene
                </button>
              </div>
              {scenes.map((sc, idx) => (
                <div
                  key={sc.id}
                  className="p-2.5 rounded-lg bg-[#0c0e13] border border-white/[0.08] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={sc.title}
                    onChange={(e) =>
                      setScenes((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                    }
                    className="sm:col-span-4 px-2 py-1 rounded bg-[#121215] border border-white/[0.1] text-white"
                    placeholder="Scene title"
                  />
                  <input
                    type="text"
                    value={sc.promptOrScript || ''}
                    onChange={(e) =>
                      setScenes((p) =>
                        p.map((x, i) => (i === idx ? { ...x, promptOrScript: e.target.value } : x))
                      )
                    }
                    className="sm:col-span-5 px-2 py-1 rounded bg-[#121215] border border-white/[0.1] text-white"
                    placeholder="Hook / script guidance"
                  />
                  <input
                    type="number"
                    min="1"
                    value={sc.durationSec}
                    onChange={(e) =>
                      setScenes((p) =>
                        p.map((x, i) => (i === idx ? { ...x, durationSec: Number(e.target.value) } : x))
                      )
                    }
                    className="sm:col-span-1 px-2 py-1 rounded bg-[#121215] border border-white/[0.1] text-white font-mono"
                  />
                  <div className="sm:col-span-2 flex items-center justify-end gap-1">
                    <button type="button" onClick={() => moveScene(idx, -1)} className="p-1 text-zinc-400 hover:text-white">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => moveScene(idx, 1)} className="p-1 text-zinc-400 hover:text-white">
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setScenes((p) => p.filter((_, i) => i !== idx))}
                      className="p-1 text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Media Placeholders */}
            <div className="space-y-2 pt-2 border-t border-white/[0.08]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">Media Placeholders</span>
                <button
                  type="button"
                  onClick={() =>
                    setPlaceholders((p) => [
                      ...p,
                      { id: `p-${Date.now()}`, name: 'Overlay / Audio', expectedAssetType: 'audio', required: false },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/[0.08] text-white"
                >
                  <Plus className="w-3 h-3" /> Add Placeholder
                </button>
              </div>
              {placeholders.map((ph, idx) => (
                <div key={ph.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                  <input
                    type="text"
                    value={ph.name}
                    onChange={(e) =>
                      setPlaceholders((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                    }
                    className="px-2 py-1.5 rounded bg-[#0c0e13] border border-white/[0.1] text-white"
                  />
                  <select
                    value={ph.expectedAssetType}
                    onChange={(e) =>
                      setPlaceholders((p) =>
                        p.map((x, i) => (i === idx ? { ...x, expectedAssetType: e.target.value } : x))
                      )
                    }
                    className="px-2 py-1.5 rounded bg-[#0c0e13] border border-white/[0.1] text-white"
                  >
                    <option value="video">Video</option>
                    <option value="audio">Audio</option>
                    <option value="image">Image</option>
                    <option value="motion">Motion</option>
                    <option value="subtitle">Subtitle</option>
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-zinc-200">
                    <input
                      type="checkbox"
                      checked={ph.required}
                      onChange={(e) =>
                        setPlaceholders((p) =>
                          p.map((x, i) => (i === idx ? { ...x, required: e.target.checked } : x))
                        )
                      }
                    />
                    Required
                  </label>
                  <button
                    type="button"
                    onClick={() => setPlaceholders((p) => p.filter((_, i) => i !== idx))}
                    className="text-red-400 hover:underline justify-self-end"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-white/[0.06] text-white">
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSaveTemplate(true)}
                className="px-4 py-2 rounded-lg bg-white/[0.08] text-white"
              >
                Save Draft
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSaveTemplate(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-white font-semibold"
              >
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save Template</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
