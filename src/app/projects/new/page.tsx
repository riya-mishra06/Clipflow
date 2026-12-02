'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Scissors,
  Sparkles,
  Wand2,
  Handshake,
  Bookmark,
  Layers,
  Loader2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';

type ProjectTypeKey =
  | 'clipping'
  | 'ai_video'
  | 'ugc'
  | 'affiliate'
  | 'reference'
  | 'manual';

const PROJECT_TYPES: {
  key: ProjectTypeKey;
  title: string;
  desc: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: 'clipping',
    title: 'Video Clipping',
    desc: 'Convert long-form source videos into multiple short-form clips with hooks and captions.',
    Icon: Scissors,
  },
  {
    key: 'ai_video',
    title: 'AI Video Generation',
    desc: 'Create original scenes using supported AI text-to-video and image-to-video workflows.',
    Icon: Sparkles,
  },
  {
    key: 'ugc',
    title: 'UGC Video',
    desc: 'Product demonstrations, promotional reels, and brand campaign advertisements.',
    Icon: Wand2,
  },
  {
    key: 'affiliate',
    title: 'Affiliate Content',
    desc: 'Product-focused monetization videos linked to affiliate offers and commissions.',
    Icon: Handshake,
  },
  {
    key: 'reference',
    title: 'Reference-Based Video',
    desc: 'Analyze viral reference structure & pacing to build original remix concepts.',
    Icon: Bookmark,
  },
  {
    key: 'manual',
    title: 'Manual Project',
    desc: 'Flexible production container without a predefined studio workflow.',
    Icon: Layers,
  },
];

function NewProjectFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialCampaignId = searchParams?.get('campaignId') || '';
  const initialCampaignTitle = searchParams?.get('campaignTitle') || '';
  const urlWorkspaceId = searchParams?.get('workspaceId');

  const [workspaceId] = useState<string | null>(() => {
    if (urlWorkspaceId) return urlWorkspaceId;
    if (typeof window !== 'undefined') {
      return localStorage.getItem('clipflow_active_workspace_id');
    }
    return null;
  });

  const [projectType, setProjectType] = useState<ProjectTypeKey>(
    initialCampaignId ? 'ugc' : 'clipping'
  );
  const [title, setTitle] = useState(
    initialCampaignTitle ? `${initialCampaignTitle} — Production` : ''
  );
  const [description, setDescription] = useState('');
  const [campaignTitle, setCampaignTitle] = useState(initialCampaignTitle);
  const [sourceType, setSourceType] = useState('url');
  const [sourceUrl, setSourceUrl] = useState('');
  const [targetPlatform, setTargetPlatform] = useState('YouTube & Instagram');
  const [targetAudience, setTargetAudience] = useState('');
  const [contentLanguage, setContentLanguage] = useState('English');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [targetDuration, setTargetDuration] = useState('45 seconds');
  const [expectedOutputsCount, setExpectedOutputsCount] = useState(1);
  const [deadlineDate, setDeadlineDate] = useState('');
  const [additionalInstructions, setAdditionalInstructions] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setError('Project Name is required (at least 2 characters).');
      return;
    }
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          workspaceId,
          projectType,
          kind: initialCampaignId ? 'campaign' : 'original',
          campaignId: initialCampaignId || undefined,
          campaignTitle: campaignTitle.trim(),
          description: description.trim(),
          sourceType,
          sourceUrl: sourceUrl.trim(),
          targetPlatform,
          targetAudience: targetAudience.trim(),
          contentLanguage,
          aspectRatio,
          targetDuration,
          expectedOutputsCount,
          deadlineDate: deadlineDate || undefined,
          additionalInstructions: additionalInstructions.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to create project');
      }

      const newId = json.data?._id;
      router.push(newId ? `/projects/${newId}` : '/projects');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/projects"
            className="p-2 rounded-lg bg-surface-container-low hover:bg-surface-container-high border border-outline-variant/40 text-outline hover:text-on-surface transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-semibold text-on-surface font-headline">
              Create New Project
            </h1>
            <p className="text-xs text-outline">
              Select a production workflow and configure your deliverables.
            </p>
          </div>
        </div>
        {workspaceId && (
          <span className="px-2.5 py-1 rounded-lg bg-surface-container border border-outline-variant/40 text-[11px] text-primary code-timecode">
            Workspace: {workspaceId.slice(-6)}
          </span>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-error-container/25 border border-error/30 flex items-center gap-2.5 text-xs text-error">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Project Type Selection */}
        <section className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-on-surface font-headline">
            1. Select Project Type *
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PROJECT_TYPES.map((pt) => {
              const Icon = pt.Icon;
              const selected = projectType === pt.key;
              return (
                <button
                  key={pt.key}
                  type="button"
                  onClick={() => {
                    setProjectType(pt.key);
                    if (pt.key === 'clipping' && expectedOutputsCount === 1) {
                      setExpectedOutputsCount(3);
                    }
                  }}
                  className={`p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 ${
                    selected
                      ? 'bg-primary-container/20 border-primary'
                      : 'bg-surface-container border-outline-variant/30 hover:border-outline-variant'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-high text-primary'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-on-surface">{pt.title}</div>
                    <p className="text-[11px] text-outline mt-0.5 leading-snug">{pt.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Core Details + Dynamic Type Fields */}
        <section className="rounded-xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-on-surface font-headline">
            2. Project Details &amp; Deliverables
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Project Name *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. GTA Viral Clips — December"
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Description / Brief
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Goal, creative direction, or deliverables summary..."
                className="w-full p-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            {/* Dynamic Source URL for Clipping or Reference */}
            {(projectType === 'clipping' || projectType === 'reference') && (
              <>
                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1">
                    Source Type
                  </label>
                  <select
                    value={sourceType}
                    onChange={(e) => setSourceType(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                  >
                    <option value="url">Authorized Video URL</option>
                    <option value="upload">Uploaded Media (Asset Library)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1">
                    {projectType === 'reference' ? 'Reference Video URL' : 'Source Video URL'}
                  </label>
                  <input
                    type="url"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                  />
                </div>
              </>
            )}

            {/* Dynamic Campaign / Affiliate Link */}
            {(projectType === 'ugc' || projectType === 'affiliate' || campaignTitle) && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-on-surface-variant mb-1">
                  {projectType === 'affiliate'
                    ? 'Linked Affiliate Product / Offer (Optional)'
                    : 'Linked Campaign Name (Optional)'}
                </label>
                <input
                  type="text"
                  value={campaignTitle}
                  onChange={(e) => setCampaignTitle(e.target.value)}
                  placeholder="e.g. GlowSkin Serum Launch"
                  className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Target Platform
              </label>
              <select
                value={targetPlatform}
                onChange={(e) => setTargetPlatform(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              >
                <option value="YouTube & Instagram">YouTube &amp; Instagram</option>
                <option value="YouTube Shorts">YouTube Shorts</option>
                <option value="Instagram Reels">Instagram Reels</option>
                <option value="YouTube Long-form">YouTube Long-form</option>
                <option value="TikTok">TikTok</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Aspect Ratio
              </label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              >
                <option value="9:16">9:16 Vertical</option>
                <option value="16:9">16:9 Landscape</option>
                <option value="1:1">1:1 Square</option>
                <option value="4:5">4:5 Portrait</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Expected Videos / Clips
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={expectedOutputsCount}
                onChange={(e) => setExpectedOutputsCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface code-timecode"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Target Duration
              </label>
              <input
                type="text"
                value={targetDuration}
                onChange={(e) => setTargetDuration(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Target Audience
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g. Gen-Z creators"
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Content Language
              </label>
              <input
                type="text"
                value={contentLanguage}
                onChange={(e) => setContentLanguage(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Deadline
              </label>
              <input
                type="date"
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface code-timecode"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-on-surface-variant mb-1">
                Additional Instructions
              </label>
              <textarea
                rows={2}
                value={additionalInstructions}
                onChange={(e) => setAdditionalInstructions(e.target.value)}
                placeholder="Any specific hook constraints, brand rules, or caption styles..."
                className="w-full p-3 rounded-lg bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-outline-variant/30">
            <Link
              href="/projects"
              className="h-10 px-4 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface border border-outline-variant/40 flex items-center"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-5 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-xs font-semibold flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Creating Project...</span>
                </>
              ) : (
                <>
                  <span>Create &amp; Open Project</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </section>
      </form>
    </main>
  );
}

export default function NewProjectPage() {
  return (
    <Suspense
      fallback={<div className="p-8 text-xs text-outline code-timecode">Loading New Project...</div>}
    >
      <NewProjectFormInner />
    </Suspense>
  );
}
