'use client';

import React from 'react';
import { Search, AlertCircle } from 'lucide-react';
import {
  type SettingsSectionId,
  SETTINGS_SECTIONS,
} from './settingsConstants';

export default function SettingsNavAndHeader({
  activeSection,
  onSelectSection,
  searchQuery,
  onSearchChange,
  hasUnsavedAccount,
  hasUnsavedSession,
}: {
  activeSection: SettingsSectionId;
  onSelectSection: (id: SettingsSectionId) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  hasUnsavedAccount: boolean;
  hasUnsavedSession: boolean;
}) {
  const q = searchQuery.trim().toLowerCase();
  const visibleSections = SETTINGS_SECTIONS.filter(
    (s) => !q || `${s.title} ${s.description} ${s.keywords}`.toLowerCase().includes(q),
  );

  return (
    <aside className="w-full lg:w-72 shrink-0 space-y-3">
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          aria-label="Search settings sections"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search all 14 sections..."
          className="w-full rounded-xl bg-[#121215] border border-white/10 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500"
        />
      </div>

      {(hasUnsavedAccount || hasUnsavedSession) && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-200 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            {hasUnsavedAccount && <div>Unsaved account changes (Save to Account required).</div>}
            {hasUnsavedSession && <div>Unsaved preference changes (Save Preferences required).</div>}
          </div>
        </div>
      )}

      <nav
        aria-label="Settings sections"
        className="rounded-xl border border-white/10 bg-[#121215] p-2 flex lg:flex-col gap-1 overflow-x-auto"
      >
        {visibleSections.length === 0 ? (
          <div className="p-3 text-xs text-zinc-500">No sections matched &ldquo;{searchQuery}&rdquo;.</div>
        ) : (
          visibleSections.map((s) => {
            const active = activeSection === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSection(s.id)}
                className={`shrink-0 lg:w-full text-left rounded-lg px-3 py-2 text-xs transition-colors ${
                  active
                    ? 'bg-violet-600 text-white font-medium'
                    : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="truncate">{s.title}</div>
                <div className={`text-[10px] truncate ${active ? 'text-violet-200' : 'text-zinc-500'}`}>
                  {s.persistence}
                </div>
              </button>
            );
          })
        )}
      </nav>
    </aside>
  );
}
