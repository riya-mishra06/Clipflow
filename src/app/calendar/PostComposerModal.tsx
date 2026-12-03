'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Sparkles,
  ExternalLink,
  Info,
  Eye,
} from 'lucide-react';
import {
  type LocalPostItem,
  type LocalPostStatus,
  type PublishingPlatformId,
  type SocialChannelRecord,
  type ProjectOption,
  type AssetOption,
  type CampaignOption,
  PLATFORM_CAPABILITIES,
  COMMON_TIMEZONES,
  VERIFIED_ROUTES,
  buildSafeHref,
} from './calendarConstants';

interface PostComposerModalProps {
  open: boolean;
  initialDateKey: string;
  timezone: string;
  workspaceId?: string;
  channels: SocialChannelRecord[];
  projects: ProjectOption[];
  assets: AssetOption[];
  campaigns: CampaignOption[];
  editingPost?: LocalPostItem | null;
  onClose: () => void;
  onSavePosts: (posts: LocalPostItem[]) => void;
}

const STEPS = [
  '1. Source',
  '2. Platforms',
  '3. Account',
  '4. Media',
  '5. Details',
  '6. Schedule',
  '7. Review',
];

export default function PostComposerModal({
  open,
  initialDateKey,
  timezone,
  workspaceId,
  channels,
  projects,
  assets,
  campaigns,
  editingPost,
  onClose,
  onSavePosts,
}: PostComposerModalProps) {
  const [step, setStep] = useState(0);
  const [sourceType, setSourceType] = useState<LocalPostItem['contentSourceType']>(
    editingPost?.contentSourceType || 'project',
  );
  const [selectedProjectId, setSelectedProjectId] = useState(editingPost?.projectId || '');
  const [selectedAssetId, setSelectedAssetId] = useState(editingPost?.assetId || '');
  const [selectedCampaignId, setSelectedCampaignId] = useState(editingPost?.campaignId || '');
  const [affiliateProductTitle, setAffiliateProductTitle] = useState(
    editingPost?.productTitle || '',
  );
  const [affiliateLink, setAffiliateLink] = useState(editingPost?.affiliateLink || '');

  const [selectedPlatforms, setSelectedPlatforms] = useState<PublishingPlatformId[]>(
    editingPost ? [editingPost.platform] : ['Instagram Reels'],
  );
  const [selectedAccountId, setSelectedAccountId] = useState(
    editingPost?.socialAccountId || '',
  );

  const [title, setTitle] = useState(editingPost?.title || '');
  const [caption, setCaption] = useState(editingPost?.caption || '');
  const [description, setDescription] = useState(editingPost?.description || '');
  const [hashtags, setHashtags] = useState(editingPost?.hashtags || '');
  const [cta, setCta] = useState(editingPost?.cta || '');
  const [disclosure, setDisclosure] = useState(editingPost?.disclosure || '');
  const [aiDisclosure, setAiDisclosure] = useState(Boolean(editingPost?.aiDisclosure));
  const [aspectRatio, setAspectRatio] = useState(editingPost?.aspectRatio || '9:16');

  const [scheduledDate, setScheduledDate] = useState(
    editingPost?.scheduledDate || initialDateKey,
  );
  const [scheduledTime, setScheduledTime] = useState(editingPost?.scheduledTime || '18:00');
  const [postTimezone, setPostTimezone] = useState(editingPost?.timezone || timezone);
  const [targetStatus, setTargetStatus] = useState<LocalPostStatus>(
    editingPost?.status || 'Planned',
  );
  const [priority, setPriority] = useState<LocalPostItem['priority']>(
    editingPost?.priority || 'Medium',
  );
  const [previewPlatform, setPreviewPlatform] = useState<PublishingPlatformId>(
    editingPost?.platform || 'Instagram Reels',
  );

  if (!open) return null;

  const togglePlatform = (p: PublishingPlatformId) => {
    setSelectedPlatforms((prev) => {
      if (prev.includes(p)) {
        return prev.length > 1 ? prev.filter((x) => x !== p) : prev;
      }
      return [...prev, p];
    });
    setPreviewPlatform(p);
  };

  const selectedAsset = assets.find((a) => a._id === selectedAssetId);
  const selectedProject = projects.find((p) => p._id === selectedProjectId);
  const selectedCampaign = campaigns.find((c) => c._id === selectedCampaignId);
  const selectedAccount = channels.find((c) => c._id === selectedAccountId);

  // Validation Checks
  const blockingErrors: string[] = [];
  const warnings: string[] = [];
  if (!title.trim()) blockingErrors.push('Internal content title is required.');
  if (selectedPlatforms.length === 0) blockingErrors.push('Select at least one publishing platform.');
  if (!scheduledDate) blockingErrors.push('Select a target date.');
  if (!selectedAsset && sourceType !== 'text') {
    warnings.push('No media asset attached yet (local draft allowed).');
  }
  if (selectedAccount && selectedAccount.status !== 'connected') {
    warnings.push(`Selected social account "${selectedAccount.accountName}" is ${selectedAccount.status}.`);
  }
  if (!selectedAccount) {
    warnings.push('No connected social account selected (manual publishing workflow will be used).');
  }

  const handleSave = () => {
    if (blockingErrors.length > 0) return;

    const nowIso = new Date().toISOString();
    const createdPosts: LocalPostItem[] = selectedPlatforms.map((plat, idx) => ({
      id:
        editingPost && idx === 0
          ? editingPost.id
          : `post-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      title:
        selectedPlatforms.length > 1 ? `${title.trim()} (${plat})` : title.trim(),
      platform: plat,
      socialAccountId: selectedAccount?._id || undefined,
      socialAccountName: selectedAccount?.accountName || undefined,
      contentSourceType: sourceType,
      projectId: selectedProject?._id || undefined,
      projectTitle: selectedProject?.title || selectedProject?.name || undefined,
      campaignId: selectedCampaign?._id || undefined,
      campaignTitle: selectedCampaign?.title || undefined,
      productTitle: affiliateProductTitle.trim() || undefined,
      affiliateLink: affiliateLink.trim() || undefined,
      assetId: selectedAsset?._id || undefined,
      mediaUrl: selectedAsset?.url || undefined,
      mediaType: selectedAsset?.fileType === 'video' ? 'video' : selectedAsset ? 'image' : 'none',
      aspectRatio,
      caption: caption.trim(),
      description: description.trim() || undefined,
      hashtags: hashtags.trim(),
      cta: cta.trim() || undefined,
      disclosure: disclosure.trim() || undefined,
      aiDisclosure,
      scheduledDate,
      scheduledTime,
      timezone: postTimezone,
      status: targetStatus,
      priority,
      workspaceId,
      createdAt: editingPost?.createdAt || nowIso,
      updatedAt: nowIso,
      isSessionOnly: true,
    }));

    onSavePosts(createdPosts);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              {editingPost ? 'Edit Planned Post' : 'Create & Prepare Post'}
            </h2>
            <p className="text-xs text-zinc-400">
              7-step post preparation (session-only planning &amp; manual publishing workflow).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
            aria-label="Close post composer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-white/10 bg-[#0c0e13] flex flex-wrap gap-1.5">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                step === idx
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#1a1b21] text-zinc-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Step Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* STEP 1: CONTENT SOURCE */}
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-2">
                  Content Source Type
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'project', label: 'Project' },
                      { id: 'asset', label: 'Asset Library' },
                      { id: 'campaign', label: 'Campaign' },
                      { id: 'affiliate', label: 'Affiliate Promotion' },
                      { id: 'ugc', label: 'UGC Output' },
                      { id: 'clipping', label: 'Clipping Output' },
                      { id: 'text', label: 'Text-Only Draft' },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSourceType(s.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                        sourceType === s.id
                          ? 'border-violet-500 bg-violet-500/20 text-violet-200'
                          : 'border-white/10 bg-[#1a1b21] text-zinc-300'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Linked Project ({projects.length} available)
                  </label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => {
                      setSelectedProjectId(e.target.value);
                      const found = projects.find((p) => p._id === e.target.value);
                      if (found && !title) setTitle(found.title || found.name || '');
                    }}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
                  >
                    <option value="">None</option>
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.title || p.name || p._id}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Campaign Context ({campaigns.length} open)
                  </label>
                  <select
                    value={selectedCampaignId}
                    onChange={(e) => {
                      setSelectedCampaignId(e.target.value);
                      const c = campaigns.find((x) => x._id === e.target.value);
                      if (c && c.tags?.length && !hashtags) {
                        setHashtags(c.tags.map((t) => (t.startsWith('#') ? t : `#${t}`)).join(' '));
                      }
                    }}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
                  >
                    <option value="">None</option>
                    {campaigns.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.title} ({c.brand})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Affiliate Product Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={affiliateProductTitle}
                    onChange={(e) => setAffiliateProductTitle(e.target.value)}
                    placeholder="Product being promoted"
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Official Affiliate Link (Optional)
                  </label>
                  <input
                    type="url"
                    value={affiliateLink}
                    onChange={(e) => setAffiliateLink(e.target.value)}
                    placeholder="https://amzn.to/... (never modified)"
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PUBLISHING PLATFORMS */}
          {step === 1 && (
            <div className="space-y-3">
              <p className="text-xs text-zinc-400">
                Select one or more destinations. Each selected platform creates an independent draft entry so failures/publishes are tracked separately.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {PLATFORM_CAPABILITIES.map((cap) => {
                  const active = selectedPlatforms.includes(cap.id);
                  return (
                    <button
                      key={cap.id}
                      type="button"
                      onClick={() => togglePlatform(cap.id)}
                      className={`text-left rounded-xl border p-3 transition ${
                        active
                          ? 'border-violet-500 bg-violet-500/15'
                          : 'border-white/10 bg-[#0c0e13] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{cap.id}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                          {cap.socialAccountType ? 'Channel Model' : 'Manual Only'}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1">{cap.aspectHint}</p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">{cap.note}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: SOCIAL ACCOUNT */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Accounts below come from <code>/api/channels</code> (Instagram, YouTube, TikTok only). Note that <code>autoPublishEnabled</code> is a configuration flag—live auto-publishing is pending backend integration. You can prepare drafts without a connected account.
                </span>
              </div>

              {channels.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-6 text-center space-y-2">
                  <p className="text-xs font-medium text-zinc-200">
                    No connected social accounts found
                  </p>
                  <Link
                    href={VERIFIED_ROUTES.channels}
                    className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Manage Social Accounts (/channels)
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedAccountId('')}
                    className={`text-left rounded-xl border p-3 ${
                      !selectedAccountId
                        ? 'border-violet-500 bg-violet-500/15'
                        : 'border-white/10 bg-[#0c0e13]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-white">
                      No Account (Manual Preparation Only)
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      Prepare copy, media, and schedule locally.
                    </div>
                  </button>

                  {channels.map((ch) => (
                    <button
                      key={ch._id}
                      type="button"
                      onClick={() => setSelectedAccountId(ch._id)}
                      className={`text-left rounded-xl border p-3 ${
                        selectedAccountId === ch._id
                          ? 'border-violet-500 bg-violet-500/15'
                          : 'border-white/10 bg-[#0c0e13]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{ch.accountName}</span>
                        <span
                          className={`text-[10px] uppercase px-1.5 py-0.5 rounded ${
                            ch.status === 'connected'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {ch.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5 capitalize">
                        {ch.platform} · {ch.category}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: MEDIA PREPARATION */}
          {step === 3 && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Select Asset Library Media ({assets.length} loaded)
                  </label>
                  <select
                    value={selectedAssetId}
                    onChange={(e) => setSelectedAssetId(e.target.value)}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
                  >
                    <option value="">None / Select later</option>
                    {assets.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.title || a.originalName || a._id} ({a.fileType || 'media'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Aspect Ratio</label>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value)}
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
                  >
                    <option value="9:16">9:16 (Reels / Shorts / TikTok)</option>
                    <option value="16:9">16:9 (YouTube Landscape)</option>
                    <option value="4:5">4:5 (Instagram Feed)</option>
                    <option value="1:1">1:1 (Square)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href={VERIFIED_ROUTES.assetsUpload}
                  className="rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
                >
                  Upload in Asset Library
                </Link>
                <Link
                  href={VERIFIED_ROUTES.toolkit}
                  className="rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
                >
                  Edit in Motion &amp; Toolkit
                </Link>
                <Link
                  href={VERIFIED_ROUTES.templates}
                  className="rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
                >
                  Export in Templates
                </Link>
              </div>
            </div>
          )}

          {/* STEP 5: POST DETAILS */}
          {step === 4 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-300">Post Copy &amp; Metadata</span>
                <Link
                  href={buildSafeHref(VERIFIED_ROUTES.aiAssistant, {
                    workspaceId,
                    task: 'caption_seo',
                  })}
                  className="inline-flex items-center gap-1 text-xs text-violet-300 hover:text-violet-200"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Generate Caption in AI Assistant
                </Link>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Internal / Post Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., 3 AI Hooks for Creators Reel"
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Caption</label>
                <textarea
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write your hook, body copy, and call to action..."
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Hashtags</label>
                  <input
                    type="text"
                    value={hashtags}
                    onChange={(e) => setHashtags(e.target.value)}
                    placeholder="#creator #workflow #shorts"
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">CTA</label>
                  <input
                    type="text"
                    value={cta}
                    onChange={(e) => setCta(e.target.value)}
                    placeholder="Comment GUIDE or check link in bio"
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Affiliate / Sponsorship Disclosure
                  </label>
                  <input
                    type="text"
                    value={disclosure}
                    onChange={(e) => setDisclosure(e.target.value)}
                    placeholder="#ad #affiliate — Paid partnership"
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    YouTube / Long Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional video description"
                    className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiDisclosure}
                  onChange={(e) => setAiDisclosure(e.target.checked)}
                  className="rounded border-zinc-500 text-violet-600"
                />
                <span>Include AI-generated content disclosure where required</span>
              </label>
            </div>
          )}

          {/* STEP 6: SCHEDULING */}
          {step === 5 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Target Date *</label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Target Time</label>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Timezone</label>
                <select
                  value={postTimezone}
                  onChange={(e) => setPostTimezone(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
                >
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Local Workflow Status</label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as LocalPostStatus)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
                >
                  <option value="Draft">Draft</option>
                  <option value="Ready for Review">Ready for Review</option>
                  <option value="Ready for Manual Publishing">Ready for Manual Publishing</option>
                  <option value="Planned">Planned</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as LocalPostItem['priority'])}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
            </div>
          )}

          {/* STEP 7: REVIEW & PLATFORM PREVIEW */}
          {step === 6 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-6 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Validation &amp; Summary
                </h3>

                {blockingErrors.length > 0 && (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 space-y-1 text-xs text-rose-200">
                    {blockingErrors.map((err, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{err}</span>
                      </div>
                    ))}
                  </div>
                )}

                {warnings.length > 0 && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 space-y-1 text-xs text-amber-200">
                    {warnings.map((w, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                )}

                {blockingErrors.length === 0 && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Ready to save to local session calendar &amp; queue.</span>
                  </div>
                )}

                <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-3.5 space-y-1.5 text-xs">
                  <div>
                    <span className="text-zinc-500">Destinations:</span>{' '}
                    <span className="text-white">{selectedPlatforms.join(', ')}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Schedule:</span>{' '}
                    <span className="text-white">
                      {scheduledDate} at {scheduledTime} ({postTimezone})
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Status:</span>{' '}
                    <span className="text-violet-300">{targetStatus} (Session-Only)</span>
                  </div>
                </div>
              </div>

              {/* Platform Preview */}
              <div className="lg:col-span-6 rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                    <Eye className="w-3.5 h-3.5 text-violet-400" />
                    Publishing Preview (Not Published)
                  </span>
                  <select
                    value={previewPlatform}
                    onChange={(e) => setPreviewPlatform(e.target.value as PublishingPlatformId)}
                    className="rounded bg-[#1a1b21] border border-white/10 px-2 py-1 text-[11px] text-zinc-200"
                  >
                    {selectedPlatforms.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-white">
                      {selectedAccount?.accountName || '@your_account'}
                    </span>
                    <span className="text-zinc-400">{previewPlatform}</span>
                  </div>

                  <div className="h-32 rounded-lg bg-[#0c0e13] border border-white/10 flex items-center justify-center text-xs text-zinc-500">
                    {selectedAsset
                      ? `Media: ${selectedAsset.title || selectedAsset.originalName}`
                      : `Preview frame (${aspectRatio})`}
                  </div>

                  <div className="text-xs font-semibold text-white">
                    {title || 'Untitled Post'}
                  </div>
                  <p className="text-xs text-zinc-300 whitespace-pre-wrap">
                    {caption || 'Your caption will appear here.'}
                  </p>
                  {hashtags && <p className="text-[11px] text-violet-300">{hashtags}</p>}
                  {disclosure && (
                    <p className="text-[10px] text-amber-300">Disclosure: {disclosure}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="p-4 border-t border-white/10 bg-[#0c0e13] flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="rounded-lg border border-white/10 bg-[#1a1b21] disabled:opacity-40 px-4 py-2 text-xs text-zinc-200"
          >
            Back
          </button>

          <div className="flex items-center gap-2">
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Next Step
              </button>
            ) : (
              <button
                type="button"
                disabled={blockingErrors.length > 0}
                onClick={handleSave}
                className="rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white"
              >
                {editingPost ? 'Update Planned Post' : 'Save to Session Calendar'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
