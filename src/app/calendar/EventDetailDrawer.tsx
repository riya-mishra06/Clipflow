'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  X,
  Copy,
  Check,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  CopyPlus,
  Trash2,
  Edit3,
  Info,
} from 'lucide-react';
import { type UnifiedCalendarEvent } from './CalendarGridViews';
import {
  type LocalPostItem,
  PLATFORM_CAPABILITIES,
  VERIFIED_ROUTES,
  validatePublishedUrlForPlatform,
} from './calendarConstants';

interface EventDetailDrawerProps {
  event: UnifiedCalendarEvent | null;
  onClose: () => void;
  onEditPost: (post: LocalPostItem) => void;
  onDuplicatePost: (post: LocalPostItem) => void;
  onReschedulePost: (postId: string, newDate: string, newTime?: string) => void;
  onMarkManuallyPublished: (postId: string, publishedUrl: string) => void;
  onCancelOrDeletePost: (postId: string) => void;
}

export default function EventDetailDrawer({
  event,
  onClose,
  onEditPost,
  onDuplicatePost,
  onReschedulePost,
  onMarkManuallyPublished,
  onCancelOrDeletePost,
}: EventDetailDrawerProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [publishedUrlInput, setPublishedUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [urlWarning, setUrlWarning] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');

  if (!event) return null;

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1800);
    } catch {
      // Clipboard restricted
    }
  };

  if (event.sourceKind === 'api_deadline' && event.apiMilestone) {
    const m = event.apiMilestone;
    return (
      <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
        <div className="w-full max-w-lg bg-[#121215] border-l border-white/10 h-full overflow-y-auto p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Existing {m.kind} Deadline (API)
              </span>
              <h2 className="text-lg font-bold text-white mt-1.5">{m.title}</h2>
              <p className="text-xs text-zinc-400">{m.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
              aria-label="Close drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Due Date:</span>
              <span className="text-white font-mono">
                {new Date(m.dueDate).toLocaleDateString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Remaining:</span>
              <span className="text-amber-300 font-semibold">{m.daysLeft} days left</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Rescheduling:</span>
              <span className="text-zinc-400">Fixed by source record</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={m.href}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white"
            >
              Open {m.kind === 'campaign' ? 'Campaign Detail' : 'Project Detail'} →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const post = event.localPost;
  if (!post) return null;

  const cap = PLATFORM_CAPABILITIES.find((c) => c.id === post.platform);
  const isPublished = post.status === 'Manually Published — User-Reported';

  const handleMarkPublished = () => {
    setUrlError(null);
    setUrlWarning(null);
    const check = validatePublishedUrlForPlatform(publishedUrlInput, post.platform);
    if (!check.valid) {
      setUrlError(check.error || 'Enter a valid published URL.');
      return;
    }
    if (check.warning) {
      setUrlWarning(check.warning);
    }
    onMarkManuallyPublished(post.id, publishedUrlInput.trim());
    setPublishedUrlInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-xl bg-[#121215] border-l border-white/10 h-full overflow-y-auto p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/30">
                {post.platform}
              </span>
              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                {post.status}
              </span>
            </div>
            <h2 className="text-lg font-bold text-white mt-1.5">{post.title}</h2>
            <p className="text-xs text-zinc-400">
              {post.scheduledDate} at {post.scheduledTime} ({post.timezone})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Copyable Content Pack */}
        <section className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white">Prepared Content &amp; Copy Tools</h3>
            <button
              type="button"
              onClick={() => handleCopy('title', post.title)}
              className="text-[11px] text-violet-300 hover:text-violet-200 inline-flex items-center gap-1"
            >
              {copiedKey === 'title' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              Copy Title
            </button>
          </div>

          {post.caption && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                <span>Caption</span>
                <button
                  type="button"
                  onClick={() => handleCopy('caption', post.caption)}
                  className="text-violet-300"
                >
                  {copiedKey === 'caption' ? 'Copied' : 'Copy Caption'}
                </button>
              </div>
              <p className="text-xs text-zinc-200 bg-[#121215] border border-white/10 rounded p-2 whitespace-pre-wrap">
                {post.caption}
              </p>
            </div>
          )}

          {post.hashtags && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-violet-300 truncate">{post.hashtags}</span>
              <button
                type="button"
                onClick={() => handleCopy('tags', post.hashtags)}
                className="text-[11px] text-zinc-300 shrink-0 ml-2"
              >
                {copiedKey === 'tags' ? 'Copied' : 'Copy Hashtags'}
              </button>
            </div>
          )}

          {post.affiliateLink && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-emerald-300 truncate font-mono">{post.affiliateLink}</span>
              <button
                type="button"
                onClick={() => handleCopy('aff', post.affiliateLink || '')}
                className="text-[11px] text-zinc-300 shrink-0 ml-2"
              >
                {copiedKey === 'aff' ? 'Copied' : 'Copy Affiliate Link'}
              </button>
            </div>
          )}

          {post.disclosure && (
            <div className="flex items-center justify-between text-xs text-amber-300">
              <span>{post.disclosure}</span>
              <button
                type="button"
                onClick={() => handleCopy('disc', post.disclosure || '')}
                className="text-[11px] text-zinc-300"
              >
                {copiedKey === 'disc' ? 'Copied' : 'Copy Disclosure'}
              </button>
            </div>
          )}
        </section>

        {/* Reschedule (Only when not already published) */}
        {!isPublished && (
          <section className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-2.5">
            <h3 className="text-xs font-semibold text-white">Reschedule Local Plan</h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="date"
                value={editDate || post.scheduledDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="rounded-lg bg-[#121215] border border-white/10 px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="time"
                value={editTime || post.scheduledTime}
                onChange={(e) => setEditTime(e.target.value)}
                className="rounded-lg bg-[#121215] border border-white/10 px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={() =>
                  onReschedulePost(
                    post.id,
                    editDate || post.scheduledDate,
                    editTime || post.scheduledTime,
                  )
                }
                className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white"
              >
                Update Date/Time
              </button>
            </div>
          </section>
        )}

        {/* Manual Publishing Workflow */}
        <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-amber-200">Manual Publishing Workflow</h3>
            {cap && (
              <a
                href={cap.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2.5 py-1 text-[11px] text-amber-200 hover:bg-amber-500/30"
              >
                Open {cap.group} <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {isPublished && post.publishedUrl ? (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                Manually Published (User-Reported)
              </div>
              <a
                href={post.publishedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline break-all block"
              >
                {post.publishedUrl}
              </a>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-zinc-400">
                Opening the social platform does not automatically publish or mark this post as published. Paste the live post URL below after publishing manually:
              </p>
              <input
                type="url"
                value={publishedUrlInput}
                onChange={(e) => setPublishedUrlInput(e.target.value)}
                placeholder="https://instagram.com/reel/... or https://youtube.com/shorts/..."
                className="w-full rounded-lg bg-[#0c0e13] border border-white/15 px-3 py-2 text-xs text-white"
              />
              {urlError && (
                <p className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {urlError}
                </p>
              )}
              {urlWarning && (
                <p className="text-xs text-amber-300 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {urlWarning}
                </p>
              )}
              <button
                type="button"
                onClick={handleMarkPublished}
                className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-semibold text-white"
              >
                Mark as Manually Published (User-Reported)
              </button>
            </div>
          )}
        </section>

        {/* Actions & Cross-Module Links */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
          {!isPublished && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditPost(post);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Composer
            </button>
          )}
          <button
            type="button"
            onClick={() => onDuplicatePost(post)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
          >
            <CopyPlus className="w-3.5 h-3.5" />
            Duplicate
          </button>
          <button
            type="button"
            onClick={() => {
              onCancelOrDeletePost(post.id);
              onClose();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove Draft
          </button>

          {post.projectId && (
            <Link
              href={`${VERIFIED_ROUTES.projects}/${post.projectId}`}
              className="rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-violet-300"
            >
              Open Project
            </Link>
          )}
          {post.campaignId && (
            <Link
              href={`${VERIFIED_ROUTES.campaigns}/${post.campaignId}`}
              className="rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-violet-300"
            >
              Campaign Submissions
            </Link>
          )}
        </div>

        <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 text-[11px] text-zinc-500 flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
          <span>
            Unavailable destinations: <code>/analytics</code> and <code>/jobs/[id]</code> are not yet implemented.
          </span>
        </div>
      </div>
    </div>
  );
}
