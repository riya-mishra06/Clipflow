'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookmarkCheck } from 'lucide-react';
import { SavedCampaignsView } from '../CampaignWorkflowTabs';
import { type CampaignRecord, VERIFIED_ROUTES } from '../campaignConstants';

export default function SavedCampaignsPage() {
  const [savedCampaigns, setSavedCampaigns] = useState<CampaignRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);

  const loadSaved = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/campaigns/saved', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setSavedCampaigns(Array.isArray(json.data) ? json.data : []);
        setAuthRequired(false);
      } else if (res.status === 401) {
        setAuthRequired(true);
      }
    } catch {
      // Ignore transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadSaved();
    });
    return () => {
      cancelled = true;
    };
  }, [loadSaved]);

  const handleToggleSave = async (campaignId: string) => {
    try {
      const res = await fetch('/api/campaigns/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId }),
      });
      if (res.ok) {
        await loadSaved();
      }
    } catch {
      // Ignore error
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      <header className="max-w-6xl mx-auto flex items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href={VERIFIED_ROUTES.campaigns}
            className="rounded-lg border border-white/10 bg-[#121215] p-2 text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <BookmarkCheck className="w-5 h-5 text-violet-400" />
              Saved Campaigns
            </h1>
            <p className="text-xs text-zinc-400">
              Your bookmarked campaign briefs from Clipflow.
            </p>
          </div>
        </div>

        <Link
          href={VERIFIED_ROUTES.campaigns}
          className="rounded-lg border border-white/10 bg-[#121215] px-3 py-1.5 text-xs text-zinc-200 hover:border-violet-500/40"
        >
          Campaign Dashboard
        </Link>
      </header>

      <main className="max-w-6xl mx-auto">
        <SavedCampaignsView
          savedCampaigns={savedCampaigns}
          loading={loading}
          authRequired={authRequired}
          onToggleSave={handleToggleSave}
        />
      </main>
    </div>
  );
}
