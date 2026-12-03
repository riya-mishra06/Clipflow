'use client';

import React, { useState } from 'react';
import {
  X,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Info,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import {
  type CampaignRecord,
  type PersistedPayoutModel,
  CAMPAIGN_NICHES,
  CAMPAIGN_TYPES,
  PUBLISHING_PLATFORMS,
} from './campaignConstants';

interface CampaignCreationFormProps {
  workspaceId?: string;
  onSuccess: (created: CampaignRecord, extendedSessionData?: Partial<CampaignRecord>) => void;
  onCancel?: () => void;
}

export function CampaignCreationForm({
  workspaceId,
  onSuccess,
  onCancel,
}: CampaignCreationFormProps) {
  const [inputMode, setInputMode] = useState<'manual' | 'url' | 'brief'>('manual');
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('');
  const [source, setSource] = useState('Whop Content Rewards');
  const [originalUrl, setOriginalUrl] = useState('');
  const [category, setCategory] = useState('Tech & AI');
  const [campaignType, setCampaignType] = useState(CAMPAIGN_TYPES[0]);
  const [payoutModel, setPayoutModel] = useState<PersistedPayoutModel>('Fixed Per Clip');
  const [baseRate, setBaseRate] = useState('120');
  const [ratePer1kViews, setRatePer1kViews] = useState('4');
  const [estPool, setEstPool] = useState('$5,000 Pool');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [deadlineDays, setDeadlineDays] = useState('14');
  const [brief, setBrief] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [rulesInput, setRulesInput] = useState('');

  // Extended session-only research fields (not persisted by current Campaign API)
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['TikTok', 'Instagram Reels']);
  const [eligibleCountries, setEligibleCountries] = useState('');
  const [minFollowers, setMinFollowers] = useState('');
  const [remainingBudget, setRemainingBudget] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [urlValidNotice, setUrlValidNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const isValidHttpUrl = (val: string) => {
    try {
      const u = new URL(val);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleValidateUrl = () => {
    setError(null);
    setUrlValidNotice(null);
    if (!originalUrl.trim()) {
      setError('Enter a campaign URL first.');
      return;
    }
    if (!isValidHttpUrl(originalUrl.trim())) {
      setError('Invalid URL format. Use https://... or http://...');
      return;
    }
    setUrlValidNotice(
      'Valid URL format. Automated external scraping is not enabled—please enter verified details below or open the original URL.',
    );
  };

  const togglePlatform = (p: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p],
    );
  };

  const buildExtendedSummary = () => {
    return [
      `Campaign: ${title || 'Untitled'}`,
      `Brand: ${brand || 'N/A'}`,
      `Original URL: ${originalUrl || 'N/A'}`,
      `Campaign Type: ${campaignType}`,
      `Publishing Platforms: ${selectedPlatforms.join(', ') || 'N/A'}`,
      `Eligible Countries: ${eligibleCountries || 'Not specified'}`,
      `Min Followers: ${minFollowers || 'Not specified'}`,
      `Remaining Budget: ${remainingBudget || 'Unknown'}`,
      `Workspace ID: ${workspaceId || 'General'}`,
    ].join('\n');
  };

  const handleCopyExtended = async () => {
    try {
      await navigator.clipboard.writeText(buildExtendedSummary());
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError('Campaign title must be at least 3 characters.');
      return;
    }
    if (brand.trim().length < 2) {
      setError('Brand name must be at least 2 characters.');
      return;
    }
    if (originalUrl.trim() && !isValidHttpUrl(originalUrl.trim())) {
      setError('Original campaign URL must start with http:// or https://');
      return;
    }

    const parsedBase = Number(baseRate);
    const parsed1k = Number(ratePer1kViews);
    const parsedDeadline = Number(deadlineDays);
    if (!Number.isFinite(parsedBase) || parsedBase < 0) {
      setError('Base rate must be 0 or higher.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        brand: brand.trim(),
        category,
        source,
        payoutModel,
        baseRate: parsedBase,
        ratePer1kViews: Number.isFinite(parsed1k) && parsed1k >= 0 ? parsed1k : 0,
        estPool: estPool.trim() || 'Unspecified',
        aspectRatio,
        difficulty,
        brief: brief.trim(),
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        rules: rulesInput
          .split('\n')
          .map((r) => r.trim())
          .filter(Boolean),
        deadlineDays: Number.isFinite(parsedDeadline) && parsedDeadline > 0 ? parsedDeadline : 7,
      };

      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || `Failed to create campaign (${res.status}).`);
        return;
      }

      const extended: Partial<CampaignRecord> = {
        originalUrl: originalUrl.trim() || undefined,
        campaignType,
        publishingPlatforms: selectedPlatforms,
        eligibleCountries: eligibleCountries.trim() || undefined,
        minFollowers: minFollowers.trim() ? Number(minFollowers) : null,
        remainingBudget: remainingBudget.trim() ? Number(remainingBudget) : null,
        workspaceId: workspaceId || undefined,
      };

      onSuccess(json.data, extended);
    } catch {
      setError('Network error while creating campaign.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Input Method Switcher */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'manual', label: 'Enter Details Manually' },
            { id: 'url', label: 'Paste Campaign URL' },
            { id: 'brief', label: 'Paste Campaign Brief' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setInputMode(m.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              inputMode === m.id
                ? 'bg-violet-600 text-white'
                : 'bg-[#1a1b21] text-zinc-300 border border-white/10 hover:bg-white/10'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* URL Entry */}
      {(inputMode === 'url' || originalUrl) && (
        <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-3.5 space-y-2">
          <label className="block text-[11px] text-zinc-400">Original Campaign URL</label>
          <div className="flex flex-wrap gap-2">
            <input
              type="url"
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              placeholder="https://whop.com/... or brand brief URL"
              className="flex-1 min-w-[200px] rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
            />
            <button
              type="button"
              onClick={handleValidateUrl}
              className="rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/25"
            >
              Validate URL
            </button>
            {isValidHttpUrl(originalUrl.trim()) && (
              <a
                href={originalUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-2 text-xs text-zinc-200"
              >
                Open Source
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          {urlValidNotice && (
            <p className="text-[11px] text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {urlValidNotice}
            </p>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Persisted Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-[11px] text-zinc-400 mb-1">Campaign Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Summer SaaS Product Shorts Bounty"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Brand / Sponsor *</label>
          <input
            type="text"
            required
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Brand or creator name"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Campaign Source</label>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
          >
            <option value="Whop Content Rewards">Whop Content Rewards</option>
            <option value="Whop">Whop</option>
            <option value="Direct Brand">Direct Brand</option>
            <option value="External Platform">External Platform</option>
            <option value="Custom">Custom / Manual</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Niche / Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
          >
            {CAMPAIGN_NICHES.filter((n) => n !== 'All').map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">
            Payout Model (Persisted)
          </label>
          <select
            value={payoutModel}
            onChange={(e) => setPayoutModel(e.target.value as PersistedPayoutModel)}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
          >
            <option value="Fixed Per Clip">Fixed Per Clip</option>
            <option value="CPM Views">CPM Views</option>
            <option value="Hybrid Base + Bonus">Hybrid Base + Bonus</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Base Rate ($)</label>
          <input
            type="number"
            min="0"
            value={baseRate}
            onChange={(e) => setBaseRate(e.target.value)}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Rate per 1k Views ($)</label>
          <input
            type="number"
            min="0"
            step="0.1"
            value={ratePer1kViews}
            onChange={(e) => setRatePer1kViews(e.target.value)}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Estimated Pool Label</label>
          <input
            type="text"
            value={estPool}
            onChange={(e) => setEstPool(e.target.value)}
            placeholder="$5,000 Pool"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Deadline (Days)</label>
          <input
            type="number"
            min="1"
            value={deadlineDays}
            onChange={(e) => setDeadlineDays(e.target.value)}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Aspect Ratio</label>
          <select
            value={aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value)}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
          >
            <option value="9:16">9:16 (Vertical)</option>
            <option value="16:9">16:9 (Landscape)</option>
            <option value="1:1">1:1 (Square)</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Difficulty</label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-[11px] text-zinc-400 mb-1">Campaign Brief &amp; Talking Points</label>
        <textarea
          rows={inputMode === 'brief' ? 5 : 3}
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          placeholder="Paste or summarize the campaign requirements, CTA, and content angle..."
          className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Tags (comma-separated)</label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="ugc, shorts, tech"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Rules (one per line)</label>
          <textarea
            rows={2}
            value={rulesInput}
            onChange={(e) => setRulesInput(e.target.value)}
            placeholder="Include product link in bio&#10;No misleading claims"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>
      </div>

      {/* Extended Session-Only Research Fields */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-amber-200">
            <Info className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Session-Only Extended Fields:</strong> Not persisted by the current backend Campaign schema.
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopyExtended}
            className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-[11px] text-amber-200"
          >
            {copiedSummary ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copiedSummary ? 'Copied' : 'Copy Extended Notes'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Campaign Type</label>
            <select
              value={campaignType}
              onChange={(e) => setCampaignType(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
            >
              {CAMPAIGN_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Eligible Countries</label>
            <input
              type="text"
              value={eligibleCountries}
              onChange={(e) => setEligibleCountries(e.target.value)}
              placeholder="US, UK, Global..."
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Min Followers</label>
            <input
              type="number"
              min="0"
              value={minFollowers}
              onChange={(e) => setMinFollowers(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Remaining Budget ($)</label>
            <input
              type="number"
              min="0"
              value={remainingBudget}
              onChange={(e) => setRemainingBudget(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Required Publishing Platforms</label>
          <div className="flex flex-wrap gap-1.5">
            {PUBLISHING_PLATFORMS.map((p) => {
              const active = selectedPlatforms.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePlatform(p)}
                  className={`rounded-md px-2 py-1 text-[11px] border transition ${
                    active
                      ? 'border-violet-500 bg-violet-500/20 text-violet-200'
                      : 'border-white/10 bg-[#1a1b21] text-zinc-400'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-white/10 bg-[#1a1b21] px-4 py-2 text-xs text-zinc-300 hover:bg-white/10"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white transition"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {submitting ? 'Creating Campaign...' : 'Create Campaign'}
        </button>
      </div>
    </form>
  );
}

interface AddCampaignModalProps {
  open: boolean;
  workspaceId?: string;
  onClose: () => void;
  onCreated: (created: CampaignRecord, extended?: Partial<CampaignRecord>) => void;
}

export default function AddCampaignModal({
  open,
  workspaceId,
  onClose,
  onCreated,
}: AddCampaignModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">Add Campaign</h2>
            <p className="text-xs text-zinc-400">
              Create a campaign brief in Clipflow or log an external opportunity.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
            aria-label="Close add campaign modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <CampaignCreationForm
            workspaceId={workspaceId}
            onSuccess={(c, ext) => {
              onCreated(c, ext);
              onClose();
            }}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
