'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus } from 'lucide-react';
import { CampaignCreationForm } from '../AddCampaignModal';
import { VERIFIED_ROUTES } from '../campaignConstants';

export default function NewCampaignPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      <header className="max-w-3xl mx-auto flex items-center gap-3 border-b border-white/10 pb-4">
        <Link
          href={VERIFIED_ROUTES.campaigns}
          className="rounded-lg border border-white/10 bg-[#121215] p-2 text-zinc-300 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Plus className="w-5 h-5 text-violet-400" />
            Add New Campaign
          </h1>
          <p className="text-xs text-zinc-400">
            Create a campaign brief or log an external campaign URL without simulated scraping.
          </p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto rounded-2xl border border-white/10 bg-[#121215] p-5 sm:p-6">
        <CampaignCreationForm
          onSuccess={(created) => {
            router.push(`/campaigns/${created._id}`);
          }}
          onCancel={() => router.push(VERIFIED_ROUTES.campaigns)}
        />
      </main>
    </div>
  );
}
