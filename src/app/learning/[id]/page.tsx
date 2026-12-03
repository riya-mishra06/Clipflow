'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, AlertTriangle, ExternalLink } from 'lucide-react';
import { LEARNING_PATHS, VERIFIED_ROUTES } from '../learningConstants';

export default function LearningPathStandalonePage() {
  const params = useParams<{ id: string }>();
  const pathId = params?.id || '';
  const path = LEARNING_PATHS.find((p) => p.id === pathId);

  if (!path) {
    return (
      <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-6 space-y-4">
        <Link href={VERIFIED_ROUTES.learning} className="inline-flex items-center gap-1.5 text-xs text-violet-300 hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Learning Hub
        </Link>
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 space-y-2 text-xs">
          <div className="flex items-center gap-2 text-sm font-semibold text-rose-200">
            <AlertTriangle className="w-4 h-4" />
            <span>Learning Path Not Found</span>
          </div>
          <p className="text-zinc-300">
            The requested learning path ID (<code className="font-mono">{pathId || 'N/A'}</code>) does not match a built-in Clipflow Learning Guide. Session-only resources are viewed inside the Learning Hub dashboard.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 max-w-4xl mx-auto space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={VERIFIED_ROUTES.learning} className="inline-flex items-center gap-1.5 text-violet-300 hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Learning Hub
        </Link>
        <Link href={path.relatedRoute} className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-emerald-200">
          Apply in {path.relatedModuleLabel} <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
        Standalone Reader Mode: Interactive lesson completion and notes are stored in session memory inside the main <Link href={VERIFIED_ROUTES.learning} className="underline text-white">Learning Hub</Link> dashboard.
      </div>

      <div className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-2">
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-0.5 text-[10px] text-violet-200">
            {path.sourceLabel}
          </span>
          <span className="text-zinc-400">{path.category} · {path.difficulty}</span>
          <span className="text-zinc-500">{path.planningEstimateLabel}</span>
        </div>
        <h1 className="text-xl font-bold text-white">{path.title}</h1>
        <p className="text-zinc-300">{path.description}</p>
        <p className="text-zinc-400"><strong>Objective:</strong> {path.objective}</p>
      </div>

      {path.modules.map((m) => (
        <div key={m.id} className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">{m.title}</h2>
          {m.lessons.map((l) => (
            <div key={l.id} className="rounded-lg border border-white/10 bg-[#0c0e13] p-4 space-y-1.5">
              <div className="font-semibold text-white">
                {l.title} <span className="text-[10px] text-zinc-500 font-normal">(Planning Estimate: ~{l.planningMinutes}m)</span>
              </div>
              <p className="text-zinc-300">{l.summary}</p>
              <p className="text-zinc-400 leading-relaxed">{l.content}</p>
              <div className="text-violet-200 text-[11px]"><strong>Example:</strong> {l.practicalExample}</div>
            </div>
          ))}
        </div>
      ))}

      <div className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-2">
        <h2 className="text-sm font-bold text-white">Practical Assignment: {path.exercise.title}</h2>
        <p className="text-zinc-300">{path.exercise.instructions}</p>
        <p className="text-zinc-400"><strong>Deliverable:</strong> {path.exercise.deliverable}</p>
        <ul className="list-disc pl-5 text-zinc-400">
          {path.exercise.checklist.map((c) => <li key={c}>{c}</li>)}
        </ul>
      </div>
    </div>
  );
}
