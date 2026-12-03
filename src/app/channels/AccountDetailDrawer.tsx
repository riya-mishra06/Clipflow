'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  X,
  RefreshCw,
  ExternalLink,
  Calendar,
  Sparkles,
  Trash2,
  Copy,
  Check,
  Info,
  AlertTriangle,
  FolderPlus,
  Video,
  Scissors,
} from 'lucide-react';
import {
  type UnifiedAccountView,
  type WorkspaceOption,
  PERMISSION_CATEGORIES,
  VERIFIED_ROUTES,
  buildSafeHref,
} from './channelConstants';

interface AccountDetailDrawerProps {
  account: UnifiedAccountView | null;
  workspaces: WorkspaceOption[];
  syncingId: string | null;
  onClose: () => void;
  onAssignWorkspace: (accountId: string, workspaceId: string) => void;
  onToggleAutoPublish: (accountId: string, nextVal: boolean) => Promise<void>;
  onSyncYouTube: (accountId: string) => Promise<void>;
  onRemoveAccount: (account: UnifiedAccountView) => Promise<void>;
  onAddToCompare: (account: UnifiedAccountView) => void;
}

export default function AccountDetailDrawer({
  account,
  workspaces,
  syncingId,
  onClose,
  onAssignWorkspace,
  onToggleAutoPublish,
  onSyncYouTube,
  onRemoveAccount,
  onAddToCompare,
}: AccountDetailDrawerProps) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');

  if (!account) return null;

  const isStoredYouTube = account.kind === 'stored' && account.storedPlatform === 'youtube';
  const defaultPrompt = `Create a 4-week content strategy, 3 content pillars, and bio positioning for this ${account.platformLabel} account:\nAccount: ${account.accountName} (${account.handleOrId})\nCategory: ${account.category}\nFollowers/Subs: ${account.followersDisplay}`;
  const effectivePrompt = customPrompt || defaultPrompt;

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(effectivePrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Clipboard restricted
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-[#121215] border-l border-white/10 h-full overflow-y-auto p-5 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/30">
                {account.platformLabel}
              </span>
              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                {account.statusLabel}
              </span>
            </div>
            <h2 className="text-lg font-bold text-white mt-1.5">{account.accountName}</h2>
            <p className="text-xs text-zinc-400">
              {account.handleOrId} · {account.authLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
            aria-label="Close account detail"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Overview & Public / User-Reported Stats */}
        <section className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-white">
              Statistics ({account.statsSourceLabel})
            </span>
            {isStoredYouTube && (
              <button
                type="button"
                disabled={syncingId === account.id}
                onClick={() => onSyncYouTube(account.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-2.5 py-1 text-[11px] font-medium text-white"
              >
                <RefreshCw
                  className={`w-3 h-3 ${syncingId === account.id ? 'animate-spin' : ''}`}
                />
                Sync Public YouTube Stats
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-lg bg-[#121215] border border-white/10 p-2.5">
              <span className="text-[10px] text-zinc-500 block">Followers / Subs</span>
              <span className="text-white font-semibold">{account.followersDisplay}</span>
            </div>
            <div className="rounded-lg bg-[#121215] border border-white/10 p-2.5">
              <span className="text-[10px] text-zinc-500 block">Total Views</span>
              <span className="text-white font-semibold">{account.totalViewsDisplay}</span>
            </div>
            <div className="rounded-lg bg-[#121215] border border-white/10 p-2.5">
              <span className="text-[10px] text-zinc-500 block">Video Count</span>
              <span className="text-white font-semibold">{account.videoCountDisplay}</span>
            </div>
          </div>

          {account.lastSyncedAt && (
            <p className="text-[11px] text-zinc-500">
              Last synchronized: {new Date(account.lastSyncedAt).toLocaleString()} (Public stats do not verify ownership or publishing permissions)
            </p>
          )}
        </section>

        {/* Workspace & Publishing Preference */}
        <section className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-3 text-xs">
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">
              Workspace Assignment (Session-Only)
            </label>
            <select
              value={account.workspaceId || ''}
              onChange={(e) => onAssignWorkspace(account.id, e.target.value)}
              className="w-full rounded-lg bg-[#121215] border border-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="">Unassigned</option>
              {workspaces.map((ws) => (
                <option key={ws._id} value={ws._id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>

          {account.kind === 'stored' && (
            <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
              <div>
                <span className="text-zinc-200 font-medium block">
                  Automatic Publishing Preference
                </span>
                <span className="text-[11px] text-amber-300/90">
                  Automation Not Available Yet (saved as preference flag only)
                </span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(account.autoPublishEnabled)}
                onChange={(e) => onToggleAutoPublish(account.id, e.target.checked)}
                className="rounded border-zinc-500 text-violet-600"
              />
            </label>
          )}
        </section>

        {/* Permissions Status */}
        <section className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-2">
          <h3 className="text-xs font-semibold text-white">Permission Scopes</h3>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {PERMISSION_CATEGORIES.map((perm) => (
              <div
                key={perm}
                className="flex items-center justify-between rounded bg-[#121215] px-2.5 py-1.5 border border-white/5"
              >
                <span className="text-zinc-300">{perm}</span>
                <span className="text-amber-300">Not Verified</span>
              </div>
            ))}
          </div>
        </section>

        {/* AI Account Strategy */}
        <section className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              AI Account Strategy Prompt
            </h3>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1 text-[11px] text-violet-300"
            >
              {copiedPrompt ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiedPrompt ? 'Copied' : 'Copy'}
            </button>
          </div>
          <textarea
            rows={3}
            value={effectivePrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            className="w-full rounded-lg bg-[#121215] border border-white/10 p-2.5 text-xs text-zinc-200"
          />
          <Link
            href={buildSafeHref(VERIFIED_ROUTES.aiAssistant, {
              workspaceId: account.workspaceId,
              task: 'hook_generation',
            })}
            className="inline-flex items-center gap-1 text-xs text-violet-300 hover:text-violet-200"
          >
            Open AI Assistant →
          </Link>
        </section>

        {/* Cross-Module Actions */}
        <section className="space-y-2.5 border-t border-white/10 pt-4">
          <div className="flex flex-wrap gap-2">
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.calendar, {
                socialAccountId: account.id,
                workspaceId: account.workspaceId,
                platform: account.platformLabel,
              })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-medium text-white"
            >
              <Calendar className="w-3.5 h-3.5" />
              Plan Post in Calendar
            </Link>
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.newProject, { workspaceId: account.workspaceId })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-2 text-xs text-zinc-200"
            >
              <FolderPlus className="w-3.5 h-3.5 text-violet-400" />
              Create Content
            </Link>
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.ugc, { workspaceId: account.workspaceId })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-2 text-xs text-zinc-200"
            >
              <Video className="w-3.5 h-3.5 text-violet-400" />
              UGC Studio
            </Link>
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.clipping, { workspaceId: account.workspaceId })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-2 text-xs text-zinc-200"
            >
              <Scissors className="w-3.5 h-3.5 text-violet-400" />
              Clipping
            </Link>
            <button
              type="button"
              onClick={() => onAddToCompare(account)}
              className="rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-2 text-xs text-zinc-200"
            >
              Compare
            </button>
            {account.profileUrl && (
              <a
                href={account.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-2 text-xs text-zinc-200"
              >
                Open Profile <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 text-[11px] text-zinc-500 flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
            <span>
              Unavailable destinations: <code>/analytics</code> and <code>/jobs/[id]</code> are not yet implemented.
            </span>
          </div>
        </section>

        {/* Remove Account Record */}
        <section className="border-t border-white/10 pt-4">
          {!confirmRemove ? (
            <button
              type="button"
              onClick={() => setConfirmRemove(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-2 text-xs font-medium text-rose-200"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {account.kind === 'stored' ? 'Remove Account Record' : 'Remove Manual Profile'}
            </button>
          ) : (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-2.5 text-xs text-rose-200">
              <div className="flex items-start gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  {account.kind === 'stored'
                    ? 'Confirm: Remove Account Record from Clipflow'
                    : 'Confirm: Remove Session-Only Manual Profile'}
                </span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-[11px] text-rose-200/90">
                <li>
                  {account.kind === 'stored'
                    ? 'Removes the stored account record from Clipflow database.'
                    : 'Removes this manual profile from your current browser session.'}
                </li>
                <li>Does NOT revoke external OAuth authorization on the social platform.</li>
                <li>Linked projects, assets, and external social posts are NOT deleted.</li>
              </ul>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmRemove(false)}
                  className="rounded-lg border border-white/15 bg-[#121215] px-3 py-1.5 text-xs text-zinc-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={removing}
                  onClick={async () => {
                    setRemoving(true);
                    try {
                      await onRemoveAccount(account);
                      onClose();
                    } finally {
                      setRemoving(false);
                    }
                  }}
                  className="rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  {removing ? 'Removing...' : 'Confirm Remove'}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
