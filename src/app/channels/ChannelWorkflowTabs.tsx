'use client';

import React, { useState } from 'react';
import {
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Info,
  BarChart3,
  Plus,
  Trash2,
  Copy,
  Check,
} from 'lucide-react';
import {
  type UnifiedAccountView,
  type SessionPublishingPrefs,
  type ContentTargetItem,
  type SessionActivityEntry,
  PLATFORM_DIRECTORY,
  PERMISSION_CATEGORIES,
} from './channelConstants';

/* ========================================================================== */
/* 1. PLATFORMS & INTEGRATIONS + CAPABILITY MATRIX                            */
/* ========================================================================== */

interface PlatformsIntegrationsViewProps {
  accounts: UnifiedAccountView[];
  onOpenConnect: () => void;
}

export function PlatformsIntegrationsView({
  accounts,
  onOpenConnect,
}: PlatformsIntegrationsViewProps) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex items-start gap-2 text-xs text-violet-200">
        <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
        <span>
          <strong>Capability Truthfulness:</strong> A configured <code>YOUTUBE_API_KEY</code> supports public channel stats only (not video uploads). MongoDB records do not prove live OAuth authorization, and <code>autoPublishEnabled</code> is a preference flag, not an active publishing worker.
        </span>
      </div>

      {/* Platform Capability Matrix Table */}
      <section className="rounded-xl border border-white/10 bg-[#121215] overflow-hidden">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Platform Capability Matrix</h3>
          <button
            type="button"
            onClick={onOpenConnect}
            className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white"
          >
            + Add Account / Profile
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#0c0e13] text-zinc-500">
                <th className="py-2.5 px-4 font-medium">Platform</th>
                <th className="py-2.5 px-3 font-medium">Account Record</th>
                <th className="py-2.5 px-3 font-medium">Public Stats</th>
                <th className="py-2.5 px-3 font-medium">OAuth</th>
                <th className="py-2.5 px-3 font-medium">Direct Publish</th>
                <th className="py-2.5 px-3 font-medium">Manual Publish</th>
                <th className="py-2.5 px-3 font-medium">Docs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {PLATFORM_DIRECTORY.map((p) => {
                const count = accounts.filter(
                  (a) =>
                    a.platformLabel.toLowerCase() === p.id.toLowerCase() ||
                    (p.storedPlatform && a.storedPlatform === p.storedPlatform),
                ).length;
                return (
                  <tr key={p.id}>
                    <td className="py-2.5 px-4 font-semibold text-white">
                      {p.id}{' '}
                      {count > 0 && (
                        <span className="text-[10px] text-violet-300 font-normal">({count})</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded ${
                          p.accountRecordSupport === 'Existing API Supported'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-white/10 text-zinc-300'
                        }`}
                      >
                        {p.accountRecordSupport}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-zinc-300">{p.publicStatsSync}</td>
                    <td className="py-2.5 px-3 text-amber-300">{p.oauthStatus}</td>
                    <td className="py-2.5 px-3 text-zinc-400">{p.directPublish}</td>
                    <td className="py-2.5 px-3 text-emerald-300">{p.manualPublishing}</td>
                    <td className="py-2.5 px-3">
                      {p.docsUrl ? (
                        <a
                          href={p.docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200"
                        >
                          Docs <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ========================================================================== */
/* 2. PERMISSIONS & HEALTH                                                    */
/* ========================================================================== */

interface PermissionsHealthViewProps {
  accounts: UnifiedAccountView[];
  syncingId: string | null;
  onSyncYouTube: (accountId: string) => Promise<void>;
  onInspectAccount: (account: UnifiedAccountView) => void;
}

export function PermissionsHealthView({
  accounts,
  syncingId,
  onSyncYouTube,
  onInspectAccount,
}: PermissionsHealthViewProps) {
  const storedCount = accounts.filter((a) => a.kind === 'stored').length;
  const expiredCount = accounts.filter((a) => a.storedRecord?.status === 'expired').length;
  const revokedCount = accounts.filter((a) => a.storedRecord?.status === 'revoked').length;
  const manualCount = accounts.filter((a) => a.kind === 'manual').length;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2 text-xs text-amber-200">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          <strong>Permission Verification Unavailable:</strong> Live OAuth token checks and scope verification are pending backend integration. Unverified permissions are marked <strong>Not Verified</strong>.
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Stored Account Records</div>
          <div className="text-xl font-bold text-white mt-1">{storedCount}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Expired (Stored Status)</div>
          <div className="text-xl font-bold text-amber-300 mt-1">{expiredCount}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Revoked (Stored Status)</div>
          <div className="text-xl font-bold text-rose-300 mt-1">{revokedCount}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Manual Profiles</div>
          <div className="text-xl font-bold text-zinc-300 mt-1">{manualCount}</div>
        </div>
      </div>

      {accounts.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-8 text-center text-xs text-zinc-400">
          No stored account records or manual profiles to inspect.
        </div>
      ) : (
        <div className="space-y-3">
          {accounts.map((acc) => {
            const isYt = acc.kind === 'stored' && acc.storedPlatform === 'youtube';
            return (
              <div
                key={acc.id}
                className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {acc.accountName}{' '}
                      <span className="text-xs font-normal text-zinc-400">
                        ({acc.platformLabel})
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400">
                      {acc.statusLabel} · {acc.authLabel}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isYt && (
                      <button
                        type="button"
                        disabled={syncingId === acc.id}
                        onClick={() => onSyncYouTube(acc.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${syncingId === acc.id ? 'animate-spin' : ''}`}
                        />
                        Sync YouTube Public Stats
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onInspectAccount(acc)}
                      className="rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
                    >
                      Details
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PERMISSION_CATEGORIES.map((p) => (
                    <span
                      key={p}
                      className="text-[10px] px-2 py-0.5 rounded bg-[#0c0e13] border border-white/10 text-zinc-400"
                    >
                      {p}: <strong className="text-amber-300">Not Verified</strong>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 3. PUBLISHING PREFERENCES & CONTENT TARGETS                                */
/* ========================================================================== */

interface PublishingPreferencesViewProps {
  accounts: UnifiedAccountView[];
  prefs: SessionPublishingPrefs;
  onChangePrefs: (next: SessionPublishingPrefs) => void;
  targets: ContentTargetItem[];
  onAddTarget: (t: ContentTargetItem) => void;
  onDeleteTarget: (id: string) => void;
  onToggleAutoPublish: (accountId: string, nextVal: boolean) => Promise<void>;
}

export function PublishingPreferencesView({
  accounts,
  prefs,
  onChangePrefs,
  targets,
  onAddTarget,
  onDeleteTarget,
  onToggleAutoPublish,
}: PublishingPreferencesViewProps) {
  const [targetAccount, setTargetAccount] = useState(accounts[0]?.accountName || 'General');
  const [targetCadence, setTargetCadence] = useState<ContentTargetItem['cadence']>('Weekly');
  const [targetCount, setTargetCount] = useState('5');
  const [targetFormat, setTargetFormat] = useState('Short-form Reels/Shorts');
  const [copiedPrefs, setCopiedPrefs] = useState(false);

  const storedAccounts = accounts.filter((a) => a.kind === 'stored');

  return (
    <div className="space-y-5">
      {/* Persisted Per-Account Flag */}
      <section className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Stored Account Publishing Preference (Persisted Flag)
          </h3>
          <p className="text-xs text-zinc-400">
            <code>settings.autoPublishEnabled</code> is saved via <code>PATCH /api/channels/[id]</code>. Automation workers are not active yet.
          </p>
        </div>

        {storedAccounts.length === 0 ? (
          <p className="text-xs text-zinc-500">No stored account records available.</p>
        ) : (
          <div className="space-y-2">
            {storedAccounts.map((acc) => (
              <label
                key={acc.id}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0c0e13] p-3 text-xs cursor-pointer"
              >
                <div>
                  <span className="font-semibold text-white">{acc.accountName}</span>{' '}
                  <span className="text-zinc-400">({acc.platformLabel})</span>
                  <div className="text-[11px] text-amber-300/90">
                    Automatic Publishing Preference — Automation Not Available Yet
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(acc.autoPublishEnabled)}
                  onChange={(e) => onToggleAutoPublish(acc.id, e.target.checked)}
                  className="rounded border-zinc-500 text-violet-600"
                />
              </label>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Session-Only Extended Preferences */}
        <section className="lg:col-span-7 rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Extended Publishing Defaults (Session-Only)
              </h3>
              <p className="text-[11px] text-zinc-400">
                Not persisted by current backend schema. Copy JSON to reuse.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(JSON.stringify(prefs, null, 2));
                  setCopiedPrefs(true);
                  setTimeout(() => setCopiedPrefs(false), 1800);
                } catch {
                  // Clipboard restricted
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#1a1b21] px-2.5 py-1 text-[11px] text-zinc-200"
            >
              {copiedPrefs ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              {copiedPrefs ? 'Copied' : 'Copy JSON'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Default Timezone</label>
              <input
                type="text"
                value={prefs.timezone}
                onChange={(e) => onChangePrefs({ ...prefs, timezone: e.target.value })}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Preferred Language</label>
              <input
                type="text"
                value={prefs.language}
                onChange={(e) => onChangePrefs({ ...prefs, language: e.target.value })}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Preferred Days</label>
              <input
                type="text"
                value={prefs.preferredDays}
                onChange={(e) => onChangePrefs({ ...prefs, preferredDays: e.target.value })}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Preferred Time</label>
              <input
                type="time"
                value={prefs.preferredTime}
                onChange={(e) => onChangePrefs({ ...prefs, preferredTime: e.target.value })}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-zinc-400 mb-1">Default Hashtag Set</label>
              <input
                type="text"
                value={prefs.hashtagCollection}
                onChange={(e) => onChangePrefs({ ...prefs, hashtagCollection: e.target.value })}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-zinc-400 mb-1">
                Default Affiliate Disclosure
              </label>
              <input
                type="text"
                value={prefs.affiliateDisclosure}
                onChange={(e) => onChangePrefs({ ...prefs, affiliateDisclosure: e.target.value })}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-white"
              />
            </div>
          </div>
        </section>

        {/* Personal Content Targets */}
        <section className="lg:col-span-5 rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 h-fit">
          <h3 className="text-sm font-semibold text-white">Content Targets (Session-Only)</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onAddTarget({
                id: `tgt-${Date.now()}`,
                accountName: targetAccount,
                platform: targetFormat,
                cadence: targetCadence,
                targetCount: Math.max(1, Number(targetCount) || 1),
                format: targetFormat,
              });
            }}
            className="space-y-2 text-xs"
          >
            <input
              type="text"
              value={targetAccount}
              onChange={(e) => setTargetAccount(e.target.value)}
              placeholder="Account name"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={targetCadence}
                onChange={(e) => setTargetCadence(e.target.value as ContentTargetItem['cadence'])}
                className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-zinc-200"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
              <input
                type="number"
                min="1"
                value={targetCount}
                onChange={(e) => setTargetCount(e.target.value)}
                className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-white"
              />
            </div>
            <input
              type="text"
              value={targetFormat}
              onChange={(e) => setTargetFormat(e.target.value)}
              placeholder="Format (e.g., YouTube Shorts)"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-1.5 text-white"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Target
            </button>
          </form>

          <div className="space-y-1.5 pt-2">
            {targets.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0c0e13] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-white">{t.accountName}</span>
                  <span className="text-zinc-400 ml-1">
                    · {t.targetCount}/{t.cadence} ({t.format})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteTarget(t.id)}
                  className="text-zinc-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 4. ACCOUNT PERFORMANCE (GENUINE STATS ONLY)                                */
/* ========================================================================== */

interface AccountPerformanceViewProps {
  accounts: UnifiedAccountView[];
}

export function AccountPerformanceView({ accounts }: AccountPerformanceViewProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2 text-xs text-amber-200">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          <strong>Historical Analytics Integration Pending:</strong> Single-point public YouTube statistics and user-reported counts are never extrapolated into fake growth curves, engagement rates, or unique cross-platform reach.
        </span>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-6 text-center space-y-2">
        <BarChart3 className="w-7 h-7 text-zinc-500 mx-auto" />
        <p className="text-sm font-medium text-zinc-200">Historical Analytics Integration Pending</p>
        <p className="text-xs text-zinc-500">
          Time-series charts will appear once historical snapshots are collected.
        </p>
      </div>

      {accounts.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-[#121215] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#0c0e13] text-zinc-500">
                <th className="py-2.5 px-4 font-medium">Account</th>
                <th className="py-2.5 px-3 font-medium">Platform</th>
                <th className="py-2.5 px-3 font-medium">Followers / Subs</th>
                <th className="py-2.5 px-3 font-medium">Total Views</th>
                <th className="py-2.5 px-3 font-medium">Videos</th>
                <th className="py-2.5 px-3 font-medium">Data Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {accounts.map((a) => (
                <tr key={a.id}>
                  <td className="py-2.5 px-4 font-semibold text-white">{a.accountName}</td>
                  <td className="py-2.5 px-3 text-zinc-300">{a.platformLabel}</td>
                  <td className="py-2.5 px-3 text-zinc-200">{a.followersDisplay}</td>
                  <td className="py-2.5 px-3 text-zinc-300">{a.totalViewsDisplay}</td>
                  <td className="py-2.5 px-3 text-zinc-300">{a.videoCountDisplay}</td>
                  <td className="py-2.5 px-3 text-amber-300 text-[11px]">{a.statsSourceLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 5. ACTIVITY & SECURITY                                                     */
/* ========================================================================== */

interface ActivitySecurityViewProps {
  activities: SessionActivityEntry[];
}

export function ActivitySecurityView({ activities }: ActivitySecurityViewProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex items-start gap-2 text-xs text-emerald-200">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <span>
          <strong>Client Security Posture:</strong> Raw OAuth access tokens, refresh tokens, and secrets are never rendered in the UI, stored in browser storage, or passed in URLs.
        </span>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white">
          Session Activity Log ({activities.length})
        </h3>
        {activities.length === 0 ? (
          <p className="text-xs text-zinc-500">
            No account actions recorded in this browser session yet.
          </p>
        ) : (
          <div className="space-y-2">
            {activities.map((act) => (
              <div
                key={act.id}
                className="rounded-lg border border-white/10 bg-[#0c0e13] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-white">{act.action}</span>
                  <span className="text-zinc-400 ml-2">{act.target}</span>
                  {act.detail && <div className="text-[11px] text-zinc-500">{act.detail}</div>}
                </div>
                <span className="text-[11px] text-zinc-500 font-mono">
                  {new Date(act.timestamp).toLocaleTimeString()} · {act.outcome}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
