'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Clock,
  AlertCircle,
  Sparkles,
  Calculator,
  FolderPlus,
  Scissors,
  Video,
  Film,
  Music,
  Wand2,
  Calendar,
  Copy,
  Check,
  CheckSquare,
  Square,
  Info,
  Send,
} from 'lucide-react';
import CampaignCalculatorModal from '../CampaignCalculatorModal';
import {
  type CampaignRecord,
  type SubmissionRecord,
  VERIFIED_ROUTES,
  buildSafeHref,
  formatCurrency,
} from '../campaignConstants';

const DEFAULT_ELIGIBILITY_ITEMS = [
  'I have reviewed the campaign niche and target content format.',
  'My publishing account meets the required platform guidelines.',
  'I can meet the campaign deadline and mandatory talking points.',
  'I understand official approval is determined by the brand or external platform.',
];

export default function CampaignDetailPage() {
  const params = useParams();
  const campaignId = params?.id as string;

  const [campaign, setCampaign] = useState<CampaignRecord | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [checkedEligibility, setCheckedEligibility] = useState<Record<number, boolean>>({});
  const [aiPromptDraft, setAiPromptDraft] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (!campaignId || cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const [res, savedRes, subRes] = await Promise.all([
          fetch(`/api/campaigns/${campaignId}`, { cache: 'no-store' }),
          fetch('/api/campaigns/saved', { cache: 'no-store' }).catch(() => null),
          fetch('/api/submissions', { cache: 'no-store' }).catch(() => null),
        ]);

        if (!res.ok) {
          throw new Error('Campaign not found or removed.');
        }
        const json = await res.json();
        if (!cancelled) {
          setCampaign(json.data);
          setAiPromptDraft(
            `Analyze this campaign brief and generate 5 high-retention hooks + a 30s script:\nTitle: ${json.data?.title}\nBrand: ${json.data?.brand}\nAspect Ratio: ${json.data?.aspectRatio}\nBrief: ${json.data?.brief || 'N/A'}`,
          );
        }

        if (savedRes && savedRes.ok && !cancelled) {
          const sj = await savedRes.json();
          setIsSaved((sj.savedIds || []).includes(campaignId));
        }
        if (subRes && subRes.ok && !cancelled) {
          const subJson = await subRes.json();
          const all: SubmissionRecord[] = Array.isArray(subJson.data) ? subJson.data : [];
          setSubmissions(all.filter((s) => s.campaignId === campaignId));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load campaign');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [campaignId]);

  const handleToggleSave = async () => {
    try {
      const res = await fetch('/api/campaigns/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId }),
      });
      if (res.ok) {
        const j = await res.json();
        setIsSaved(Boolean(j.saved));
      }
    } catch {
      // Ignore error
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(aiPromptDraft);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0c0e13] text-zinc-200 flex items-center justify-center p-6 text-xs">
        Loading campaign specifications...
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="min-h-screen bg-[#0c0e13] text-zinc-200 flex flex-col items-center justify-center p-6 space-y-4 text-center">
        <AlertCircle className="w-8 h-8 text-rose-400" />
        <h1 className="text-lg font-bold text-white">Campaign Not Found</h1>
        <p className="text-xs text-zinc-400 max-w-md">{error || 'Campaign unavailable.'}</p>
        <Link
          href={VERIFIED_ROUTES.campaigns}
          className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white"
        >
          Back to Campaigns
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      {/* Top Bar */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-start gap-3">
          <Link
            href={VERIFIED_ROUTES.campaigns}
            className="mt-0.5 rounded-lg border border-white/10 bg-[#121215] p-2 text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
                {campaign.source}
              </span>
              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                Existing Clipflow Record
              </span>
              <span className="text-xs text-zinc-400">{campaign.category}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white mt-1">{campaign.title}</h1>
            <p className="text-xs text-zinc-400">Brand Sponsor: {campaign.brand}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSave}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
              isSaved
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                : 'border-white/10 bg-[#121215] text-zinc-200'
            }`}
          >
            {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            {isSaved ? 'Bookmarked' : 'Save Campaign'}
          </button>

          <button
            type="button"
            onClick={() => setShowCalculator(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <Calculator className="w-3.5 h-3.5 text-violet-400" />
            Estimate Earnings
          </button>

          <Link
            href={buildSafeHref(VERIFIED_ROUTES.newProject, { campaignId: campaign._id })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            Create Project
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Main Content */}
        <div className="lg:col-span-8 space-y-5">
          {/* A. Overview & Brief */}
          <section className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">Campaign Overview &amp; Brief</h2>
            <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
              {campaign.brief || 'No detailed campaign brief was provided for this record.'}
            </p>
            {campaign.tags && campaign.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {campaign.tags.map((tag, i) => (
                  <span
                    key={i}
                    className="text-[11px] px-2 py-0.5 rounded bg-[#0c0e13] border border-white/10 text-zinc-300"
                  >
                    #{tag.replace(/^#/, '')}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* B. Reward Structure */}
          <section className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">Reward Structure</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-lg bg-[#0c0e13] border border-white/10 p-3">
                <span className="text-[10px] text-zinc-500 block">Payment Model</span>
                <span className="text-white font-semibold">{campaign.payoutModel}</span>
              </div>
              <div className="rounded-lg bg-[#0c0e13] border border-white/10 p-3">
                <span className="text-[10px] text-zinc-500 block">Base Rate</span>
                <span className="text-white font-semibold">
                  {formatCurrency(campaign.baseRate, campaign.currency)}
                </span>
              </div>
              <div className="rounded-lg bg-[#0c0e13] border border-white/10 p-3">
                <span className="text-[10px] text-zinc-500 block">Per 1k Views</span>
                <span className="text-white font-semibold">
                  {typeof campaign.ratePer1kViews === 'number'
                    ? formatCurrency(campaign.ratePer1kViews, campaign.currency)
                    : 'N/A'}
                </span>
              </div>
              <div className="rounded-lg bg-[#0c0e13] border border-white/10 p-3">
                <span className="text-[10px] text-zinc-500 block">Estimated Pool</span>
                <span className="text-white font-semibold">{campaign.estPool || 'N/A'}</span>
              </div>
            </div>
          </section>

          {/* C. Interactive Self-Assessed Eligibility Checklist */}
          <section className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">Eligibility Checklist</h2>
              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Self-Assessed Only
              </span>
            </div>
            <div className="space-y-2">
              {DEFAULT_ELIGIBILITY_ITEMS.map((label, idx) => {
                const checked = Boolean(checkedEligibility[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setCheckedEligibility((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                    className="w-full text-left flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 text-xs text-zinc-200 hover:border-violet-500/40"
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-zinc-500 shrink-0" />
                    )}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* D. Content Requirements & Rules */}
          <section className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">Content Requirements &amp; Rules</h2>
            <div className="flex flex-wrap gap-3 text-xs text-zinc-300">
              <span>
                Aspect Ratio: <strong className="text-white">{campaign.aspectRatio}</strong>
              </span>
              <span>
                Difficulty: <strong className="text-white">{campaign.difficulty}</strong>
              </span>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Clock className="w-3.5 h-3.5" />
                {campaign.deadlineDays ? `${campaign.deadlineDays} days remaining` : 'Active'}
              </span>
            </div>

            {campaign.rules && campaign.rules.length > 0 ? (
              <ul className="list-disc pl-5 space-y-1 text-xs text-zinc-300">
                {campaign.rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-zinc-500">No additional brand rules recorded.</p>
            )}
          </section>

          {/* E. My Campaign Activity */}
          <section className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">
              My Internal Submissions ({submissions.length})
            </h2>
            {submissions.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No internal submissions logged for this campaign yet.
              </p>
            ) : (
              <div className="space-y-2">
                {submissions.map((s) => (
                  <div
                    key={s._id}
                    className="rounded-lg border border-white/10 bg-[#0c0e13] p-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-medium text-white">{s.projectTitle}</span>
                      <span className="text-zinc-500 ml-2">({s.cutVersion})</span>
                    </div>
                    <span className="text-zinc-300">
                      {s.payoutAmount} · Internal: {s.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Action Column */}
        <aside className="lg:col-span-4 space-y-5">
          {/* AI Assistant Prompt Panel */}
          <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <h3 className="text-sm font-semibold text-white">AI Campaign Planner</h3>
            </div>
            <p className="text-[11px] text-zinc-400">
              Edit this prompt and copy or open in AI Assistant. Compliance review is advisory only.
            </p>
            <textarea
              rows={5}
              value={aiPromptDraft}
              onChange={(e) => setAiPromptDraft(e.target.value)}
              className="w-full rounded-lg bg-[#0c0e13] border border-white/10 p-2.5 text-xs text-zinc-200"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedPrompt ? 'Copied' : 'Copy Prompt'}
              </button>
              <Link
                href={buildSafeHref(VERIFIED_ROUTES.aiAssistant, {
                  campaignId: campaign._id,
                  task: 'hook_generation',
                })}
                className="flex-1 text-center rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white"
              >
                Open AI Assistant →
              </Link>
            </div>
          </div>

          {/* Workflow Redirections */}
          <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-white">Create &amp; Produce</h3>
            <div className="grid grid-cols-1 gap-2">
              <Link
                href={buildSafeHref(VERIFIED_ROUTES.clipping, { campaignId: campaign._id })}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
              >
                <Scissors className="w-3.5 h-3.5 text-violet-400" />
                Create Clipping Project
              </Link>
              <Link
                href={buildSafeHref(VERIFIED_ROUTES.ugc, { campaignId: campaign._id })}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
              >
                <Video className="w-3.5 h-3.5 text-violet-400" />
                Create UGC Project
              </Link>
              <Link
                href={buildSafeHref(VERIFIED_ROUTES.storyboards, { campaignId: campaign._id })}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
              >
                <Film className="w-3.5 h-3.5 text-violet-400" />
                Open Storyboards
              </Link>
              <Link
                href={buildSafeHref(VERIFIED_ROUTES.audio, { campaignId: campaign._id })}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
              >
                <Music className="w-3.5 h-3.5 text-violet-400" />
                Audio &amp; Voiceover
              </Link>
              <Link
                href={buildSafeHref(VERIFIED_ROUTES.toolkit, { campaignId: campaign._id })}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
              >
                <Wand2 className="w-3.5 h-3.5 text-violet-400" />
                Motion &amp; Toolkit
              </Link>
              <Link
                href={buildSafeHref(VERIFIED_ROUTES.calendar, { campaignId: campaign._id })}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
              >
                <Calendar className="w-3.5 h-3.5 text-violet-400" />
                Schedule Publishing
              </Link>
              <Link
                href={VERIFIED_ROUTES.campaigns}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
              >
                <Send className="w-3.5 h-3.5 text-violet-400" />
                Log Submission in Campaigns
              </Link>
            </div>

            <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 text-[11px] text-zinc-500 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
              <span>
                Unavailable destinations: <code>/affiliates</code> and <code>/analytics</code> are not yet implemented.
              </span>
            </div>
          </div>
        </aside>
      </div>

      <CampaignCalculatorModal
        open={showCalculator}
        campaign={campaign}
        onClose={() => setShowCalculator(false)}
      />
    </div>
  );
}
