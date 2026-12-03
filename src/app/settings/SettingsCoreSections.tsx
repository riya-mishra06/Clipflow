'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ExternalLink, LogOut, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  type UserSettingsRecord,
  type SessionPreferences,
  type WorkspaceRecord,
  VERIFIED_ROUTES,
} from './settingsConstants';

/* ========================================================================== */
/* 1. MY PROFILE                                                              */
/* ========================================================================== */

export function MyProfileSection({
  draft,
  server,
  saving,
  saveMsg,
  apiError,
  onRetry,
  onChangeDraft,
  onSaveAccount,
  onCancelChanges,
}: {
  draft: UserSettingsRecord;
  server: UserSettingsRecord | null;
  saving: boolean;
  saveMsg: { type: 'ok' | 'err'; text: string } | null;
  apiError: string | null;
  onRetry: () => void;
  onChangeDraft: (next: UserSettingsRecord) => void;
  onSaveAccount: () => void;
  onCancelChanges: () => void;
}) {
  const [valErr, setValErr] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValErr(null);
    const dn = draft.displayName.trim();
    if (dn.length < 2 || dn.length > 50) return setValErr('Display name must be 2–50 characters.');
    if (draft.handle.trim().length > 40) return setValErr('Handle must be 40 characters or fewer.');
    if (draft.bio.trim().length > 300) return setValErr('Bio must be 300 characters or fewer.');
    if (draft.timeZone.trim().length > 60) return setValErr('Timezone must be 60 characters or fewer.');
    if (draft.payoutDestination.trim().length > 120) {
      return setValErr('Payout destination must be 120 characters or fewer.');
    }
    onSaveAccount();
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-violet-200">
        <strong>Persistence:</strong> Display Name, Handle, Bio, Timezone, and Payout Preference are saved via <code>PATCH /api/settings</code> (<code>type: &apos;profile&apos;</code>). Email, Role, and Created Date are read-only. Avatar, Country, Website, and Social Links are currently <strong>Unsupported / Integration Pending</strong>.
      </div>

      {apiError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-200 flex items-center justify-between">
          <span>{apiError}</span>
          <button type="button" onClick={onRetry} className="underline">Retry</button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg bg-[#0c0e13] border border-white/10 p-3">
          <div>
            <span className="text-[10px] text-zinc-500 block">Email (Read-Only)</span>
            <span className="text-white font-mono">{server?.email || 'Unavailable'}</span>
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 block">Role (Read-Only)</span>
            <span className="text-white capitalize">{server?.role || 'Unavailable'}</span>
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 block">Created (Read-Only)</span>
            <span className="text-zinc-300 font-mono">
              {server?.createdAt ? new Date(server.createdAt).toLocaleDateString() : 'Unavailable'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-zinc-400">Display Name (2–50 chars) *</span>
            <input
              value={draft.displayName}
              onChange={(e) => onChangeDraft({ ...draft, displayName: e.target.value })}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Creator Handle (max 40 chars · uniqueness not enforced)</span>
            <input
              value={draft.handle}
              onChange={(e) => onChangeDraft({ ...draft, handle: e.target.value })}
              placeholder="@creator"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-zinc-400">Bio (max 300 chars)</span>
          <textarea
            rows={3}
            value={draft.bio}
            onChange={(e) => onChangeDraft({ ...draft, bio: e.target.value })}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-zinc-400">IANA Timezone (max 60 chars)</span>
            <input
              value={draft.timeZone}
              onChange={(e) => onChangeDraft({ ...draft, timeZone: e.target.value })}
              placeholder="UTC or Asia/Kolkata"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Payout Preference (Unverified String · max 120 chars)</span>
            <input
              value={draft.payoutDestination}
              onChange={(e) => onChangeDraft({ ...draft, payoutDestination: e.target.value })}
              placeholder="Never enter bank PINs, CVVs, or passwords"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white"
            />
          </label>
        </div>

        {valErr && (
          <div className="rounded bg-rose-500/10 border border-rose-500/30 p-2 text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{valErr}</span>
          </div>
        )}
        {saveMsg && (
          <div className={`rounded p-2 flex items-center gap-2 ${saveMsg.type === 'ok' ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-200' : 'bg-rose-500/10 border border-rose-500/30 text-rose-200'}`}>
            {saveMsg.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{saveMsg.text}</span>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onCancelChanges} className="rounded-lg border border-white/10 px-4 py-2 text-zinc-300">
            Cancel Changes
          </button>
          <button type="submit" disabled={saving || !server} className="rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 px-4 py-2 font-medium text-white">
            {saving ? 'Saving...' : 'Save to Account'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ========================================================================== */
/* 2. ACCOUNT & SECURITY                                                      */
/* ========================================================================== */

export function AccountSecuritySection() {
  const router = useRouter();
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confPw, setConfPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!curPw) return setMsg({ type: 'err', text: 'Current password is required.' });
    if (newPw.length < 6 || newPw.length > 100) {
      return setMsg({ type: 'err', text: 'New password must be 6–100 characters (API constraint).' });
    }
    if (newPw !== confPw) return setMsg({ type: 'err', text: 'New password and confirmation do not match.' });

    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'password', currentPassword: curPw, newPassword: newPw }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setMsg({ type: 'err', text: json?.error || `HTTP ${res.status} password update failed.` });
        return;
      }
      setCurPw('');
      setNewPw('');
      setConfPw('');
      setMsg({ type: 'ok', text: 'Password updated. Note: existing sessions on other devices are not automatically revoked.' });
    } catch {
      setMsg({ type: 'err', text: 'Network error updating password.' });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    if (!window.confirm('Sign out of your current Clipflow session?')) return;
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <form onSubmit={handlePasswordSubmit} className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Change Password (API-Backed)</h3>
          <button type="button" onClick={() => setShowPw(!showPw)} className="inline-flex items-center gap-1 text-zinc-400 hover:text-white">
            {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showPw ? 'Hide' : 'Show'}
          </button>
        </div>
        <p className="text-[11px] text-zinc-400">
          Minimum 6 characters required by backend (12+ mixed characters recommended). Passwords are never stored in browser storage or diagnostic exports.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type={showPw ? 'text' : 'password'} value={curPw} onChange={(e) => setCurPw(e.target.value)} placeholder="Current Password" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          <input type={showPw ? 'text' : 'password'} value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="New Password (6–100)" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
          <input type={showPw ? 'text' : 'password'} value={confPw} onChange={(e) => setConfPw(e.target.value)} placeholder="Confirm New Password" className="rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white" />
        </div>

        {msg && (
          <div className={`rounded p-2 ${msg.type === 'ok' ? 'bg-emerald-500/10 text-emerald-200' : 'bg-rose-500/10 text-rose-200'}`}>
            {msg.text}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => { setCurPw(''); setNewPw(''); setConfPw(''); setMsg(null); }} className="rounded-lg border border-white/10 px-3 py-2 text-zinc-300">
            Clear
          </button>
          <button type="submit" disabled={saving} className="rounded-lg bg-violet-600 px-4 py-2 font-medium text-white">
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">Current Session</h3>
            <p className="text-zinc-400">Sign out of this browser via <code>POST /api/auth/logout</code>.</p>
          </div>
          <button type="button" disabled={loggingOut} onClick={handleLogout} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-rose-200">
            <LogOut className="w-3.5 h-3.5" /> Sign Out Current Session
          </button>
        </div>
        <div className="rounded-lg bg-[#0c0e13] border border-white/10 p-3 text-zinc-400">
          <strong>Integration Pending:</strong> Two-factor authentication (2FA), email verification badges, active device session lists, login history, sign-out-all-devices, and account deletion are not yet implemented.
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 3. GENERAL PREFERENCES                                                     */
/* ========================================================================== */

export function GeneralPreferencesSection({
  sessionPrefs,
  workspaces,
  savingPrefs,
  onChangeSessionPrefs,
  onApplySession,
  onResetSession,
}: {
  sessionPrefs: SessionPreferences;
  workspaces: WorkspaceRecord[];
  savingPrefs?: boolean;
  onChangeSessionPrefs: (next: SessionPreferences) => void;
  onApplySession: () => void;
  onResetSession: () => void;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-violet-200">
        <strong>Saved Preference — Production Module Consumption Pending.</strong> Preferences here persist to MongoDB via <code>/api/settings/preferences</code>. Use <strong>My Profile</strong> for your account Timezone.
      </div>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1">
            <span className="text-zinc-400">Language (Session)</span>
            <select value={sessionPrefs.language} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, language: e.target.value })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option>English</option>
              <option>Hindi</option>
              <option>Spanish</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Date Format (Session)</span>
            <select value={sessionPrefs.dateFormat} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, dateFormat: e.target.value })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option>YYYY-MM-DD</option>
              <option>DD/MM/YYYY</option>
              <option>MM/DD/YYYY</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Preferred Currency (Session)</span>
            <select value={sessionPrefs.preferredCurrency} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, preferredCurrency: e.target.value })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option>USD</option>
              <option>INR</option>
              <option>EUR</option>
              <option>GBP</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1">
            <span className="text-zinc-400">Default Workspace (Session)</span>
            <select value={sessionPrefs.preferredWorkspaceId} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, preferredWorkspaceId: e.target.value })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="">None Selected</option>
              {workspaces.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Layout Density (Session)</span>
            <select value={sessionPrefs.layoutDensity} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, layoutDensity: e.target.value as 'Comfortable' | 'Compact' })} className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-white">
              <option value="Comfortable">Comfortable</option>
              <option value="Compact">Compact</option>
            </select>
          </label>
          <label className="flex items-center gap-2 pt-5 text-zinc-300">
            <input type="checkbox" checked={sessionPrefs.reducedMotionPref} onChange={(e) => onChangeSessionPrefs({ ...sessionPrefs, reducedMotionPref: e.target.checked })} />
            <span>Prefer Reduced Motion (Session Draft)</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onResetSession} className="rounded-lg border border-white/10 px-3 py-2 text-zinc-300">Cancel Changes</button>
          <button type="button" disabled={savingPrefs} onClick={onApplySession} className="rounded-lg bg-violet-600 disabled:opacity-50 px-4 py-2 font-medium text-white">
            {savingPrefs ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 4. WORKSPACE SETTINGS                                                      */
/* ========================================================================== */

export function WorkspaceSettingsSection({
  workspaces,
  wsError,
  onRetry,
}: {
  workspaces: WorkspaceRecord[];
  wsError: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200 flex items-center justify-between">
        <span>
          <strong>Read-Only Overview:</strong> Team members, roles, permissions, and workspace storage quotas are <strong>Integration Pending</strong>.
        </span>
        <Link href={VERIFIED_ROUTES.workspaces} className="underline text-white">Open Workspaces →</Link>
      </div>

      {wsError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-200 flex justify-between">
          <span>{wsError}</span>
          <button type="button" onClick={onRetry} className="underline">Retry</button>
        </div>
      )}

      {workspaces.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-8 text-center text-zinc-400">
          No workspaces returned from <code>/api/workspaces</code>.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {workspaces.map((ws) => (
            <div key={ws._id} className="rounded-xl border border-white/10 bg-[#121215] p-4 flex items-center justify-between">
              <div>
                <div className="font-semibold text-white">{ws.name}</div>
                <div className="text-[11px] text-zinc-400">{ws.category || 'Workspace'}</div>
              </div>
              <Link href={`${VERIFIED_ROUTES.workspaces}/${ws._id}`} className="text-violet-300 hover:underline inline-flex items-center gap-1">
                Open <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
