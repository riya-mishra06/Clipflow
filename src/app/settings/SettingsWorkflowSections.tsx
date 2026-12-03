'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Copy, Check, Download, RefreshCw } from 'lucide-react';
import {
  type SessionPreferences,
  type ChannelRecord,
  type UserSettingsRecord,
  type JobHealthSummary,
  type DataSourceHealth,
  VERIFIED_ROUTES,
} from './settingsConstants';

/* ========================================================================== */
/* 8. CONTENT DEFAULTS                                                        */
/* ========================================================================== */

export function ContentDefaultsSection({
  sessionPrefs,
  onChangeSessionPrefs,
  onApplySession,
}: {
  sessionPrefs: SessionPreferences;
  onChangeSessionPrefs: (next: SessionPreferences) => void;
  onApplySession: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const exportConfigJson = () => {
    const safeContentCfg = {
      exportedAt: new Date().toISOString(),
      notice: 'Saved Preference — Production Module Consumption Pending.',
      aspectRatio: sessionPrefs.aspectRatio,
      resolution: sessionPrefs.resolution,
      frameRate: sessionPrefs.frameRate,
      defaultDurationSec: sessionPrefs.defaultDurationSec,
      exportFormat: sessionPrefs.exportFormat,
      captionStyle: sessionPrefs.captionStyle,
      subtitleLanguage: sessionPrefs.subtitleLanguage,
      contentLanguage: sessionPrefs.contentLanguage,
      aiWritingTone: sessionPrefs.aiWritingTone,
      scriptFormat: sessionPrefs.scriptFormat,
      brandPrimaryColor: sessionPrefs.brandPrimaryColor,
      contentCategory: sessionPrefs.contentCategory,
      thumbnailPreference: sessionPrefs.thumbnailPreference,
      audioPreference: sessionPrefs.audioPreference,
    };
    const blob = new Blob([JSON.stringify(safeContentCfg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clipflow-content-defaults-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-violet-200">
        <strong>Saved Preference — Production Module Consumption Pending.</strong> Persisted via <code>/api/settings/preferences</code>, but automatic consumption by Clipping Studio, UGC Studio, Audio, Storyboards, or Templates remains <strong>Integration Pending</strong>.
      </div>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1">
            <span className="text-zinc-400">Aspect Ratio</span>
            <select value={sessionPrefs.aspectRatio} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, aspectRatio: e.target.value as SessionPreferences['aspectRatio'] })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="9:16">9:16 Vertical</option>
              <option value="16:9">16:9 Landscape</option>
              <option value="1:1">1:1 Square</option>
              <option value="4:5">4:5 Portrait</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Resolution</span>
            <select value={sessionPrefs.resolution} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, resolution: e.target.value as SessionPreferences['resolution'] })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="1080p">1080p</option>
              <option value="720p">720p</option>
              <option value="4K">4K</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Frame Rate</span>
            <select value={sessionPrefs.frameRate} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, frameRate: e.target.value as SessionPreferences['frameRate'] })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="60fps">60fps</option>
              <option value="30fps">30fps</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1">
            <span className="text-zinc-400">Default Duration (sec)</span>
            <input type="number" min="5" max="3600" value={sessionPrefs.defaultDurationSec} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, defaultDurationSec: e.target.value })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Export Format</span>
            <select value={sessionPrefs.exportFormat} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, exportFormat: e.target.value as 'MP4' | 'MOV' })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="MP4">MP4</option>
              <option value="MOV">MOV</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">AI Writing Tone</span>
            <input value={sessionPrefs.aiWritingTone} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, aiWritingTone: e.target.value })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-zinc-400">Thumbnail Preference</span>
            <select value={sessionPrefs.thumbnailPreference} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, thumbnailPreference: e.target.value as SessionPreferences['thumbnailPreference'] })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="Auto Frame">Auto Frame</option>
              <option value="Custom Upload">Custom Upload</option>
              <option value="AI Generated">AI Generated</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Audio Preference</span>
            <select value={sessionPrefs.audioPreference} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, audioPreference: e.target.value as SessionPreferences['audioPreference'] })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="Original + Music">Original + Music</option>
              <option value="Voiceover Only">Voiceover Only</option>
              <option value="Music Bed">Music Bed</option>
              <option value="Mute / Captions">Mute / Captions</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(JSON.stringify({ aspectRatio: sessionPrefs.aspectRatio, resolution: sessionPrefs.resolution, frameRate: sessionPrefs.frameRate, exportFormat: sessionPrefs.exportFormat }));
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-zinc-200"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Config'}
          </button>
          <button type="button" onClick={exportConfigJson} className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-zinc-200">
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <button type="button" onClick={onApplySession} className="rounded-lg bg-violet-600 px-4 py-2 font-medium text-white">
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 9. PUBLISHING DEFAULTS                                                     */
/* ========================================================================== */

export function PublishingDefaultsSection({
  sessionPrefs,
  channels,
  onChangeSessionPrefs,
  onApplySession,
}: {
  sessionPrefs: SessionPreferences;
  channels: ChannelRecord[];
  onChangeSessionPrefs: (next: SessionPreferences) => void;
  onApplySession: () => void;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Saved Preference — Production Module Consumption Pending.</strong> Stored social account records are not verified OAuth publishing connections. Auto-publishing is pending.
        </span>
        <div className="flex gap-3">
          <Link href={VERIFIED_ROUTES.calendar} className="underline text-white">Calendar &amp; Publish →</Link>
          <Link href={VERIFIED_ROUTES.channels} className="underline text-white">Social Accounts →</Link>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1">
            <span className="text-zinc-400">Default Social Account (Stored Record)</span>
            <select value={sessionPrefs.defaultSocialAccountId} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, defaultSocialAccountId: e.target.value })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="">None Selected</option>
              {channels.map((c) => <option key={c._id} value={c._id}>{c.accountName} ({c.platform})</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Default Visibility</span>
            <select value={sessionPrefs.defaultVisibility} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, defaultVisibility: e.target.value as SessionPreferences['defaultVisibility'] })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="Public">Public</option>
              <option value="Unlisted">Unlisted</option>
              <option value="Private">Private</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Default Disclosure Text</span>
            <input value={sessionPrefs.defaultDisclosureText} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, defaultDisclosureText: e.target.value })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-zinc-400">Posting Timezone (IANA)</span>
            <input value={sessionPrefs.postingTimezone} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, postingTimezone: e.target.value })} placeholder="UTC" className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Preferred Posting Time (HH:MM)</span>
            <input value={sessionPrefs.preferredPostingTime} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, preferredPostingTime: e.target.value })} placeholder="18:00" className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          </label>
        </div>

        <div className="space-y-1.5">
          <span className="text-zinc-400 block">Preferred Posting Days</span>
          <div className="flex flex-wrap gap-2">
            {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const).map((day) => {
              const active = sessionPrefs.preferredPostingDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    const nextDays = active
                      ? sessionPrefs.preferredPostingDays.filter((d) => d !== day)
                      : [...sessionPrefs.preferredPostingDays, day];
                    onChangeSessionPrefs({ ...sessionPrefs, preferredPostingDays: nextDays });
                  }}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${active ? 'border-violet-500/60 bg-violet-500/20 text-violet-200' : 'border-white/10 bg-[#1a1b21] text-zinc-400'}`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        <label className="block space-y-1">
          <span className="text-zinc-400">Default Hashtags (Saved Preference)</span>
          <input value={sessionPrefs.defaultHashtags} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, defaultHashtags: e.target.value })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
        </label>

        <div className="flex justify-end">
          <button type="button" onClick={onApplySession} className="rounded-lg bg-violet-600 px-4 py-2 font-medium text-white">
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 10. NOTIFICATIONS                                                          */
/* ========================================================================== */

export function NotificationsSection({
  draft,
  saving,
  saveMsg,
  onChangeDraft,
  onSaveAccount,
  sessionPrefs,
  onChangeSessionPrefs,
  onApplySession,
}: {
  draft: UserSettingsRecord;
  saving: boolean;
  saveMsg: { type: 'ok' | 'err'; text: string } | null;
  onChangeDraft: (next: UserSettingsRecord) => void;
  onSaveAccount: () => void;
  sessionPrefs: SessionPreferences;
  onChangeSessionPrefs: (next: SessionPreferences) => void;
  onApplySession: () => void;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-violet-200">
        <strong>Saved Preference — Production Module Consumption Pending.</strong> <code>bountyApproved</code> and <code>deadlineAlert</code> persist via <code>PATCH /api/settings</code>; extended alert toggles persist via <code>/api/settings/preferences</code>. Automated email/push delivery is <strong>Integration Pending</strong>.
      </div>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white">API-Backed Notification Preferences</h3>
        <label className="flex items-center gap-2 text-zinc-200">
          <input
            type="checkbox"
            checked={draft.notifications.bountyApproved}
            onChange={(e) =>
              onChangeDraft({
                ...draft,
                notifications: { ...draft.notifications, bountyApproved: e.target.checked },
              })
            }
          />
          <span>Bounty / Submission Approved Alerts (Persisted)</span>
        </label>
        <label className="flex items-center gap-2 text-zinc-200">
          <input
            type="checkbox"
            checked={draft.notifications.deadlineAlert}
            onChange={(e) =>
              onChangeDraft({
                ...draft,
                notifications: { ...draft.notifications, deadlineAlert: e.target.checked },
              })
            }
          />
          <span>Campaign &amp; Project Deadline Alerts (Persisted)</span>
        </label>
        {saveMsg && <div className={saveMsg.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'}>{saveMsg.text}</div>}
        <button type="button" disabled={saving} onClick={onSaveAccount} className="rounded-lg bg-violet-600 px-4 py-2 font-medium text-white">
          {saving ? 'Saving...' : 'Save to Account'}
        </button>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-2.5">
        <h3 className="text-sm font-semibold text-white">Extended Alert Preferences (Saved Preference · Delivery Pending)</h3>
        <label className="flex items-center gap-2 text-zinc-300">
          <input type="checkbox" checked={sessionPrefs.notifyJobFailed} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, notifyJobFailed: e.target.checked })} />
          <span>Background Job Failure Alerts</span>
        </label>
        <label className="flex items-center gap-2 text-zinc-300">
          <input type="checkbox" checked={sessionPrefs.notifyBudgetAlert} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, notifyBudgetAlert: e.target.checked })} />
          <span>AI Budget Threshold Alerts</span>
        </label>
        <label className="flex items-center gap-2 text-zinc-300">
          <input type="checkbox" checked={sessionPrefs.notifyCampaignReminders} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, notifyCampaignReminders: e.target.checked })} />
          <span>Campaign Reminders</span>
        </label>
        <label className="flex items-center gap-2 text-zinc-300">
          <input type="checkbox" checked={sessionPrefs.notifyPublishingReminders} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, notifyPublishingReminders: e.target.checked })} />
          <span>Publishing Schedule Reminders</span>
        </label>
        <label className="flex items-center gap-2 text-zinc-300">
          <input type="checkbox" checked={sessionPrefs.notifyLearningReminders} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, notifyLearningReminders: e.target.checked })} />
          <span>Learning Hub Reminders</span>
        </label>
        <label className="flex items-center gap-2 text-zinc-300">
          <input type="checkbox" checked={sessionPrefs.notifySubscriptionReminders} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, notifySubscriptionReminders: e.target.checked })} />
          <span>Subscription &amp; Billing Reminders</span>
        </label>
        <button type="button" onClick={onApplySession} className="rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200">
          Save Extended Alerts
        </button>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 11. STORAGE & DATA · 12. PRIVACY · 13. BILLING · 14. ADVANCED              */
/* ========================================================================== */

export function StorageDataSection({
  assetCount,
  jobHealth,
}: {
  assetCount: number | null;
  jobHealth: JobHealthSummary | null;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
        <strong>Storage Limitations:</strong> Storage quotas, disk capacity, and retention enforcement are <strong>Integration Pending</strong>. Only recorded asset counts from <code>/api/assets</code> are displayed.
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-1">
          <div className="text-zinc-400">Recorded Assets (/api/assets)</div>
          <div className="text-xl font-bold font-mono text-white">{assetCount ?? 'Not Available'}</div>
          <Link href={VERIFIED_ROUTES.assets} className="text-violet-300 hover:underline inline-block pt-1">Open Asset Library →</Link>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-1">
          <div className="text-zinc-400">Background Worker Health (/api/jobs/health)</div>
          <div className="text-xl font-bold text-white">{jobHealth ? (jobHealth.healthy ? 'Worker Active' : 'No Active Worker') : 'Not Available'}</div>
          <Link href={VERIFIED_ROUTES.jobs} className="text-violet-300 hover:underline inline-block pt-1">Open Background Jobs →</Link>
        </div>
      </div>
    </div>
  );
}

export function PrivacySection({
  sessionPrefs,
  onChangeSessionPrefs,
  onApplySession,
}: {
  sessionPrefs: SessionPreferences;
  onChangeSessionPrefs: (next: SessionPreferences) => void;
  onApplySession: () => void;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
        <strong>Saved Preference — Production Module Consumption Pending.</strong> Automated GDPR/CCPA full data export and self-serve account deletion are <strong>Integration Pending</strong>. Persisted privacy preferences below do not enforce backend access control yet.
      </div>
      <div className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
        <label className="block space-y-1">
          <span className="text-zinc-400">Profile Visibility Preference (Saved)</span>
          <select value={sessionPrefs.profileVisibility} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, profileVisibility: e.target.value as 'Private' | 'Workspace' })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
            <option value="Private">Private</option>
            <option value="Workspace">Workspace Members</option>
          </select>
        </label>
        <button type="button" onClick={onApplySession} className="rounded-lg bg-violet-600 px-4 py-2 font-medium text-white">
          Save Privacy Preference
        </button>
      </div>
    </div>
  );
}

export function BillingSubscriptionSection({ payoutDestination }: { payoutDestination: string }) {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
        <strong>Billing Infrastructure Integration Pending:</strong> No subscription plans, invoices, or payment gateway accounts exist in Clipflow yet.
      </div>
      <div className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-2">
        <div className="font-semibold text-white">Creator Payout Preference</div>
        <div className="text-zinc-300">
          Status: {payoutDestination ? 'Saved String (Unverified Payout Preference — Not a Verified Payment Account)' : 'Not Configured'}
        </div>
        <Link href={VERIFIED_ROUTES.earnings} className="text-violet-300 hover:underline inline-block pt-1">
          Open Finance &amp; Budgets →
        </Link>
      </div>
    </div>
  );
}

export function AdvancedSettingsSection({
  sources,
  onRetrySource,
  onRefreshAll,
}: {
  sources: DataSourceHealth[];
  onRetrySource: (key: string) => void;
  onRefreshAll: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const safeDiagnostics = [
    'Clipflow Studio — Sanitized Settings Diagnostics (Secrets & Payout Details Excluded)',
    `Timestamp: ${new Date().toISOString()}`,
    ...sources.map((s) => `- ${s.label} (${s.endpoint}): ${s.status} [HTTP ${s.statusCode ?? 'N/A'}]`),
  ].join('\n');

  const exportSafeDiag = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      notice: 'Allowlisted safe diagnostics only. Passwords, tokens, env keys, and payoutDestination excluded.',
      sources: sources.map((s) => ({ key: s.key, endpoint: s.endpoint, status: s.status, statusCode: s.statusCode })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clipflow-safe-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-white">API Availability &amp; Safe Diagnostics</span>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onRefreshAll} className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Diagnostics
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(safeDiagnostics);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Safe Diagnostics'}
          </button>
          <button type="button" onClick={exportSafeDiag} className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white">
            <Download className="w-3.5 h-3.5" /> Export Safe Config
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-zinc-500">
              <th className="py-2 pr-3">Source</th>
              <th className="py-2 px-3">Endpoint</th>
              <th className="py-2 px-3">Status</th>
              <th className="py-2 px-3">HTTP</th>
              <th className="py-2 pl-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {sources.map((s) => (
              <tr key={s.key}>
                <td className="py-2 pr-3 text-white font-medium">{s.label}</td>
                <td className="py-2 px-3 font-mono text-zinc-400">{s.endpoint}</td>
                <td className="py-2 px-3 text-amber-200">{s.status}</td>
                <td className="py-2 px-3 font-mono text-zinc-300">{s.statusCode ?? 'N/A'}</td>
                <td className="py-2 pl-3 text-right">
                  <button type="button" onClick={() => onRetrySource(s.key)} className="text-violet-300 hover:underline">Retry</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href={VERIFIED_ROUTES.learning} className="text-violet-300 hover:underline">Open Learning Hub Help Center →</Link>
        <Link href={VERIFIED_ROUTES.jobs} className="text-violet-300 hover:underline">Open Background Jobs →</Link>
      </div>
    </div>
  );
}
