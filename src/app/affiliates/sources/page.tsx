'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Globe } from 'lucide-react';
import { ProgramsSourcesView } from '../AffiliateWorkflowTabs';
import { VERIFIED_ROUTES } from '../affiliateConstants';

export default function AffiliateSourcesPage() {
  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      <header className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href={VERIFIED_ROUTES.affiliates}
            className="rounded-lg border border-white/10 bg-[#121215] p-2 text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-violet-400" />
              Affiliate Programs &amp; Sources
            </h1>
            <p className="text-xs text-zinc-400">
              Directory of Indian and International affiliate networks and link workflows.
            </p>
          </div>
        </div>

        <Link
          href={VERIFIED_ROUTES.affiliates}
          className="rounded-lg border border-white/10 bg-[#121215] px-3 py-1.5 text-xs text-zinc-200 hover:border-violet-500/40"
        >
          Back to Affiliates
        </Link>
      </header>

      <main className="max-w-6xl mx-auto">
        <ProgramsSourcesView />
      </main>
    </div>
  );
}
