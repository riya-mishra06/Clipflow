'use client';

import React, { useState } from 'react';
import {
  X,
  AlertCircle,
  CheckCircle2,
  Info,
  ShieldAlert,
} from 'lucide-react';
import {
  type AllPlatformId,
  type StoredChannelAccount,
  type ManualProfileRecord,
  type WorkspaceOption,
  PLATFORM_DIRECTORY,
} from './channelConstants';

interface ConnectAccountModalProps {
  open: boolean;
  initialMode?: 'stored' | 'manual';
  workspaces: WorkspaceOption[];
  existingIdentifiers: string[];
  onClose: () => void;
  onStoredCreated: (account: StoredChannelAccount, workspaceId?: string) => void;
  onManualCreated: (profile: ManualProfileRecord) => void;
}

const STEPS = [
  '1. Platform',
  '2. Requirements',
  '3. Method',
  '4. Scopes',
  '5. Context',
  '6. Result',
];

export default function ConnectAccountModal({
  open,
  initialMode = 'stored',
  workspaces,
  existingIdentifiers,
  onClose,
  onStoredCreated,
  onManualCreated,
}: ConnectAccountModalProps) {
  const [step, setStep] = useState(0);
  const [selectedPlatform, setSelectedPlatform] = useState<AllPlatformId>(
    initialMode === 'manual' ? 'Facebook' : 'YouTube',
  );
  const [method, setMethod] = useState<'stored_api' | 'manual'>(
    initialMode === 'manual' ? 'manual' : 'stored_api',
  );

  // Fields
  const [accountName, setAccountName] = useState('');
  const [channelOrPageId, setChannelOrPageId] = useState('');
  const [profileUrl, setProfileUrl] = useState('');
  const [category, setCategory] = useState<'clipping' | 'ugc' | 'brand' | 'personal'>('clipping');
  const [niche, setNiche] = useState('Tech & AI');
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]?._id || '');
  const [autoPublishEnabled, setAutoPublishEnabled] = useState(false);
  const [reportedFollowers, setReportedFollowers] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  if (!open) return null;

  const platformSpec =
    PLATFORM_DIRECTORY.find((p) => p.id === selectedPlatform) || PLATFORM_DIRECTORY[0];
  const supportsStoredApi = platformSpec.storedPlatform !== null;

  const isValidHttpUrl = (val: string) => {
    try {
      const u = new URL(val);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleSelectPlatform = (id: AllPlatformId) => {
    setSelectedPlatform(id);
    const spec = PLATFORM_DIRECTORY.find((p) => p.id === id);
    if (!spec?.storedPlatform) {
      setMethod('manual');
    }
  };

  const handleSubmit = async () => {
    setError(null);
    setResultMessage(null);

    if (accountName.trim().length < 2) {
      setError('Account name / handle must be at least 2 characters.');
      return;
    }

    const candidateId = (channelOrPageId.trim() || accountName.trim()).toLowerCase();
    if (existingIdentifiers.includes(candidateId)) {
      setError('An account with this identifier already exists in your list.');
      return;
    }

    if (method === 'manual') {
      if (profileUrl.trim() && !isValidHttpUrl(profileUrl.trim())) {
        setError('Profile URL must start with http:// or https://');
        return;
      }
      const parsedFollowers = reportedFollowers.trim() ? Number(reportedFollowers) : null;
      if (
        reportedFollowers.trim() &&
        (!Number.isFinite(parsedFollowers) || (parsedFollowers ?? -1) < 0)
      ) {
        setError('Reported followers must be 0 or higher.');
        return;
      }

      const manualProfile: ManualProfileRecord = {
        id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        platform: selectedPlatform,
        accountName: accountName.trim(),
        username: channelOrPageId.trim() || accountName.trim(),
        profileUrl: profileUrl.trim(),
        category,
        niche,
        workspaceId: workspaceId || undefined,
        reportedFollowers: parsedFollowers,
        notes: notes.trim() || undefined,
        createdAt: new Date().toISOString(),
        isManualProfile: true,
      };
      onManualCreated(manualProfile);
      setResultMessage('Manual Profile Added (Session-Only — Not Authenticated)');
      setStep(5);
      return;
    }

    // Stored Account Record via POST /api/channels (YouTube, Instagram, TikTok only)
    if (!platformSpec.storedPlatform) {
      setError('This platform only supports manual profile entry in this phase.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: platformSpec.storedPlatform,
          category,
          accountName: accountName.trim(),
          channelOrPageId: channelOrPageId.trim(),
          autoPublishEnabled,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          res.status === 401
            ? 'Authentication required to persist a stored account record.'
            : json?.error || `Account registration failed (${res.status}).`,
        );
        return;
      }

      onStoredCreated(json.data, workspaceId || undefined);
      setResultMessage(
        'Account Record Added — Stored in Clipflow database (External OAuth authorization is still pending).',
      );
      setStep(5);
    } catch {
      setError('Network error while creating stored account record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Add Social Account / Manual Profile
            </h2>
            <p className="text-xs text-zinc-400">
              Register a stored channel record or create a session-only manual profile.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
            aria-label="Close connect modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-2.5 border-b border-white/10 bg-[#0c0e13] flex flex-wrap gap-1.5">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                step === idx ? 'bg-violet-600 text-white' : 'bg-[#1a1b21] text-zinc-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 1: Select Platform */}
          {step === 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {PLATFORM_DIRECTORY.map((p) => {
                const active = selectedPlatform === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPlatform(p.id)}
                    className={`text-left rounded-xl border p-3 transition ${
                      active
                        ? 'border-violet-500 bg-violet-500/15'
                        : 'border-white/10 bg-[#0c0e13] hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-semibold text-white">{p.id}</div>
                    <div className="text-[10px] text-zinc-400 mt-1">{p.accountRecordSupport}</div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Step 2: Review Requirements */}
          {step === 1 && (
            <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-2.5 text-xs">
              <h3 className="text-sm font-semibold text-white">
                {platformSpec.id} — Integration Requirements
              </h3>
              <p className="text-zinc-300">{platformSpec.requirementsNote}</p>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <span className="text-zinc-500">Account Record API:</span>{' '}
                  <span className="text-white">{platformSpec.accountRecordSupport}</span>
                </div>
                <div>
                  <span className="text-zinc-500">Public Stats Sync:</span>{' '}
                  <span className="text-white">{platformSpec.publicStatsSync}</span>
                </div>
                <div>
                  <span className="text-zinc-500">OAuth Authorization:</span>{' '}
                  <span className="text-amber-300">{platformSpec.oauthStatus}</span>
                </div>
                <div>
                  <span className="text-zinc-500">Direct Publishing:</span>{' '}
                  <span className="text-amber-300">{platformSpec.directPublish}</span>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Select Connection Method */}
          {step === 2 && (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Neither method performs external OAuth authorization yet. Clipflow never asks for social media passwords, OTPs, or raw access tokens.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!supportsStoredApi}
                  onClick={() => setMethod('stored_api')}
                  className={`text-left rounded-xl border p-4 disabled:opacity-40 ${
                    method === 'stored_api'
                      ? 'border-violet-500 bg-violet-500/15'
                      : 'border-white/10 bg-[#0c0e13]'
                  }`}
                >
                  <div className="text-xs font-semibold text-white">
                    Stored Account Record (Existing API)
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Persists a channel record via <code>POST /api/channels</code> (Instagram, YouTube, TikTok only).
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMethod('manual')}
                  className={`text-left rounded-xl border p-4 ${
                    method === 'manual'
                      ? 'border-violet-500 bg-violet-500/15'
                      : 'border-white/10 bg-[#0c0e13]'
                  }`}
                >
                  <div className="text-xs font-semibold text-white">
                    Manual Profile (Session-Only)
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Works for all platforms without backend persistence or authentication.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Verified Scopes */}
          {step === 3 && (
            <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-zinc-200 font-semibold">
                <Info className="w-4 h-4 text-violet-400" />
                What Clipflow Can Access Today
              </div>
              <ul className="list-disc pl-5 space-y-1 text-zinc-400">
                <li>
                  <strong>Available:</strong> Stored channel metadata (<code>youtube | instagram | tiktok</code>) and public YouTube channel statistics (via <code>YOUTUBE_API_KEY</code>).
                </li>
                <li>
                  <strong>Unavailable (OAuth Pending):</strong> Private analytics, video upload, direct publishing, comment management, and token refresh.
                </li>
              </ul>
            </div>
          )}

          {/* Step 5: Account Details & Context */}
          {step === 4 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Account Name *</label>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="e.g., Clipflow Tech Shorts"
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  {method === 'stored_api' ? 'Channel ID (UC...) or @Handle' : 'Username / @Handle'}
                </label>
                <input
                  type="text"
                  value={channelOrPageId}
                  onChange={(e) => setChannelOrPageId(e.target.value)}
                  placeholder="@handle or UC..."
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Account Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as typeof category)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
                >
                  <option value="clipping">Clipping</option>
                  <option value="ugc">UGC</option>
                  <option value="brand">Brand</option>
                  <option value="personal">Personal</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  Workspace Assignment (Session-Only)
                </label>
                <select
                  value={workspaceId}
                  onChange={(e) => setWorkspaceId(e.target.value)}
                  className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
                >
                  <option value="">None</option>
                  {workspaces.map((ws) => (
                    <option key={ws._id} value={ws._id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              </div>

              {method === 'manual' ? (
                <>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Profile URL</label>
                    <input
                      type="url"
                      value={profileUrl}
                      onChange={(e) => setProfileUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      User-Reported Followers (Optional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={reportedFollowers}
                      onChange={(e) => setReportedFollowers(e.target.value)}
                      placeholder="e.g., 12500"
                      className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Niche</label>
                    <input
                      type="text"
                      value={niche}
                      onChange={(e) => setNiche(e.target.value)}
                      className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Notes</label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
                    />
                  </div>
                </>
              ) : (
                <label className="sm:col-span-2 flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={autoPublishEnabled}
                    onChange={(e) => setAutoPublishEnabled(e.target.checked)}
                    className="rounded border-zinc-500 text-violet-600"
                  />
                  <span>
                    Automatic Publishing Preference — Automation Not Available Yet (saved as preference flag only)
                  </span>
                </label>
              )}
            </div>
          )}

          {/* Step 6: Result */}
          {step === 5 && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <h3 className="text-sm font-semibold text-white">
                {resultMessage || 'Complete'}
              </h3>
              <p className="text-xs text-zinc-300">
                External OAuth authorization remains pending. You can now plan content and prepare manual publishing in Calendar &amp; Publish.
              </p>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/10 bg-[#0c0e13] flex items-center justify-between">
          <button
            type="button"
            disabled={step === 0 || step === 5}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="rounded-lg border border-white/10 bg-[#1a1b21] disabled:opacity-40 px-4 py-2 text-xs text-zinc-200"
          >
            Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white"
            >
              Next
            </button>
          ) : step === 4 ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
            >
              {submitting
                ? 'Saving...'
                : method === 'stored_api'
                  ? 'Register Account Record'
                  : 'Save Manual Profile'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
