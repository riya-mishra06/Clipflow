'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Layers,
  Plus,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Info,
  Upload,
} from 'lucide-react';
import { VERIFIED_ROUTES } from '../campaignConstants';

interface AdapterSource {
  _id: string;
  name: string;
  provider: 'whop' | 'content_rewards' | 'cuelinks' | 'youtube' | 'custom_json';
  feedUrl?: string;
  status: 'operational' | 'idle' | 'error';
  lastSyncedAt?: string;
  syncedCount: number;
  lastError?: string;
}

const PROVIDER_META: Record<
  AdapterSource['provider'],
  { label: string; badge: string; note: string }
> = {
  whop: {
    label: 'Whop (Feed / Custom)',
    badge: 'Integration Pending (Official API)',
    note: 'Supports manual JSON or feed URL ingestion. Not official Whop OAuth marketplace sync.',
  },
  content_rewards: {
    label: 'Whop Content Rewards',
    badge: 'Whop Offering · Feed / Manual',
    note: 'Part of Whop Content Rewards. Syncs via configured feed URL or manual JSON import.',
  },
  cuelinks: {
    label: 'Cuelinks (Affiliate Network)',
    badge: 'Affiliate Feed',
    note: 'Affiliate offers are separate from paid content campaigns and reserved for the future Affiliates module.',
  },
  youtube: {
    label: 'YouTube',
    badge: 'Media / Reference Source',
    note: 'YouTube video discovery is not verified paid campaign discovery.',
  },
  custom_json: {
    label: 'Custom JSON Feed',
    badge: 'Custom Feed / Manual Import',
    note: 'Ingests structured JSON campaign items via feed URL or direct paste.',
  },
};

const SAMPLE_JSON = `[
  {
    "externalId": "whop-sample-1",
    "title": "Creator Productivity App Shorts",
    "brand": "FlowApp",
    "category": "Tech & AI",
    "baseRate": 100,
    "aspectRatio": "9:16",
    "tags": ["saas", "shorts"]
  }
]`;

export default function CampaignSourcesPage() {
  const [sources, setSources] = useState<AdapterSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [provider, setProvider] = useState<AdapterSource['provider']>('content_rewards');
  const [feedUrl, setFeedUrl] = useState('');
  const [creating, setCreating] = useState(false);

  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [jsonModalSourceId, setJsonModalSourceId] = useState<string | null>(null);
  const [rawJsonInput, setRawJsonInput] = useState(SAMPLE_JSON);

  const loadSources = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/campaigns/sources', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          res.status === 401
            ? 'Authentication required to view and manage campaign sources.'
            : json?.error || `Failed to load sources (${res.status}).`,
        );
        setSources([]);
      } else {
        setSources(Array.isArray(json.data) ? json.data : []);
      }
    } catch {
      setError('Network error loading campaign sources.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadSources();
    });
    return () => {
      cancelled = true;
    };
  }, [loadSources]);

  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setCreating(true);
    try {
      const res = await fetch('/api/campaigns/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), provider, feedUrl: feedUrl.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || `Failed to add source (${res.status}).`);
      } else {
        setName('');
        setFeedUrl('');
        setNotice('Campaign source configured.');
        await loadSources();
      }
    } catch {
      setError('Network error creating campaign source.');
    } finally {
      setCreating(false);
    }
  };

  const handleSyncSource = async (sourceId: string, rawItems?: unknown[]) => {
    setError(null);
    setNotice(null);
    setSyncingId(sourceId);
    try {
      const res = await fetch('/api/campaigns/sources/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceId, rawItems }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || `Sync failed (${res.status}).`);
      } else {
        setNotice(json?.message || 'Source synchronization completed.');
        setJsonModalSourceId(null);
        await loadSources();
      }
    } catch {
      setError('Network error during source sync.');
    } finally {
      setSyncingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      <header className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href={VERIFIED_ROUTES.campaigns}
            className="rounded-lg border border-white/10 bg-[#121215] p-2 text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-violet-400" />
              Campaign Sources
            </h1>
            <p className="text-xs text-zinc-400">
              Configure custom JSON feeds and manual campaign imports.
            </p>
          </div>
        </div>

        <Link
          href={VERIFIED_ROUTES.campaigns}
          className="rounded-lg border border-white/10 bg-[#121215] px-3 py-1.5 text-xs text-zinc-200 hover:border-violet-500/40"
        >
          Back to Campaigns
        </Link>
      </header>

      <main className="max-w-6xl mx-auto space-y-5">
        <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex items-start gap-2 text-xs text-violet-200">
          <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
          <span>
            <strong>Source Classification:</strong> Custom JSON and feed URLs are manual/custom ingestions, not official live Whop marketplace OAuth synchronization. Affiliate networks (Cuelinks) are kept separate for the upcoming Affiliates module.
          </span>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Add Source Form */}
          <form
            onSubmit={handleCreateSource}
            className="lg:col-span-4 rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 h-fit"
          >
            <h2 className="text-sm font-semibold text-white">Configure Source</h2>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Source Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Whop Rewards JSON Feed"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Provider Type</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as AdapterSource['provider'])}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
              >
                <option value="content_rewards">Whop Content Rewards</option>
                <option value="whop">Whop</option>
                <option value="custom_json">Custom JSON</option>
                <option value="cuelinks">Cuelinks (Affiliate)</option>
                <option value="youtube">YouTube</option>
              </select>
              <p className="text-[11px] text-zinc-500 mt-1">{PROVIDER_META[provider].note}</p>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Feed URL (Optional)</label>
              <input
                type="url"
                value={feedUrl}
                onChange={(e) => setFeedUrl(e.target.value)}
                placeholder="https://example.com/campaigns.json"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-3 py-2 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              {creating ? 'Adding...' : 'Add Source'}
            </button>
          </form>

          {/* Configured Sources List */}
          <div className="lg:col-span-8 space-y-3">
            {loading ? (
              <div className="rounded-xl border border-white/10 bg-[#121215] p-8 text-center text-xs text-zinc-400">
                Loading configured sources...
              </div>
            ) : sources.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
                <Layers className="w-7 h-7 text-zinc-500 mx-auto" />
                <p className="text-sm font-medium text-zinc-200">No campaign sources configured</p>
                <p className="text-xs text-zinc-500">
                  Add a Custom JSON feed or Whop Content Rewards source on the left.
                </p>
              </div>
            ) : (
              sources.map((src) => {
                const meta = PROVIDER_META[src.provider] || PROVIDER_META.custom_json;
                return (
                  <div
                    key={src._id}
                    className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-white">{src.name}</h3>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
                            {meta.badge}
                          </span>
                          <span
                            className={`text-[10px] uppercase px-2 py-0.5 rounded ${
                              src.status === 'error'
                                ? 'bg-rose-500/15 text-rose-300'
                                : src.status === 'operational'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-white/10 text-zinc-300'
                            }`}
                          >
                            {src.status === 'error' ? 'Sync Failed' : src.status}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 mt-1">
                          {meta.label} · Imported: {src.syncedCount} · Last sync:{' '}
                          {src.lastSyncedAt ? new Date(src.lastSyncedAt).toLocaleString() : 'Never'}
                        </p>
                        {src.lastError && (
                          <p className="text-xs text-rose-300 mt-1">Error: {src.lastError}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {src.feedUrl && (
                          <button
                            type="button"
                            disabled={syncingId === src._id}
                            onClick={() => handleSyncSource(src._id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${syncingId === src._id ? 'animate-spin' : ''}`}
                            />
                            Sync Feed
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setJsonModalSourceId((prev) => (prev === src._id ? null : src._id))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Manual JSON Import
                        </button>
                      </div>
                    </div>

                    {jsonModalSourceId === src._id && (
                      <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-3 space-y-2">
                        <label className="block text-[11px] text-zinc-400">
                          Paste JSON array of campaign objects:
                        </label>
                        <textarea
                          rows={5}
                          value={rawJsonInput}
                          onChange={(e) => setRawJsonInput(e.target.value)}
                          className="w-full rounded-lg bg-[#121215] border border-white/10 p-2.5 text-xs font-mono text-zinc-200"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setJsonModalSourceId(null)}
                            className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={syncingId === src._id}
                            onClick={() => {
                              try {
                                const parsed = JSON.parse(rawJsonInput);
                                if (!Array.isArray(parsed)) {
                                  setError('JSON input must be an array of campaign objects.');
                                  return;
                                }
                                handleSyncSource(src._id, parsed);
                              } catch {
                                setError('Invalid JSON syntax.');
                              }
                            }}
                            className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white"
                          >
                            Import JSON Items
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
