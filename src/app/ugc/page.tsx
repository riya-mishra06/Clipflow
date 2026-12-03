'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Wand2,
  Plus,
  Loader2,
  Trash2,
  ArrowUpRight,
  AlertCircle,
  Package,
  Sparkles,
} from 'lucide-react';
import UniversalInput from '@/components/UniversalInput';
import { UniversalInputItem } from '@/lib/inputDetector';
import type { UgcCategory } from '@/models/UgcProject';

const UGC_CATEGORIES: readonly UgcCategory[] = [
  'Clothing',
  'Fashion accessories',
  'Makeup',
  'Skincare',
  'Jewellery',
  'Gadgets',
  'Lifestyle products',
  'Affiliate products',
] as const;

interface UgcSummary {
  _id: string;
  title: string;
  category: UgcCategory;
  status: string;
  productInfo?: { name?: string; brand?: string };
  audience?: { platform?: string };
  updatedAt: string;
}

export default function UgcStudioHubPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<UgcSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<UgcCategory>('Skincare');
  const [productName, setProductName] = useState('');
  const [brand, setBrand] = useState('');
  const [description, setDescription] = useState('');
  const [benefitsText, setBenefitsText] = useState('');
  const [targetDemographic, setTargetDemographic] = useState('Gen Z & Millennials (18-34)');
  const [platform, setPlatform] = useState('Instagram Reels & TikTok');
  const [inputItems, setInputItems] = useState<UniversalInputItem[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      async function load() {
        setLoading(true);
        try {
          const res = await fetch('/api/ugc', { cache: 'no-store' });
          if (res.ok) {
            const j = await res.json();
            setProjects(j.data || []);
          }
        } catch (err) {
          console.error('Failed to load UGC projects:', err);
        } finally {
          setLoading(false);
        }
      }
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !productName.trim()) {
      setError('Please enter both a UGC Project Title and Product Name.');
      return;
    }

    setCreating(true);
    try {
      const referenceImageIds = inputItems
        .filter((it) => it.assetId && it.status === 'ready')
        .map((it) => it.assetId!);
      const urlItem = inputItems.find((it) => it.url);

      const res = await fetch('/api/ugc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          category,
          productName: productName.trim(),
          brand: brand.trim(),
          description: description.trim(),
          keyBenefits: benefitsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          productUrl: urlItem?.url || '',
          referenceImageIds,
          targetDemographic: targetDemographic.trim(),
          platform,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create UGC project');
      router.push(`/ugc/${json.data._id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create UGC project');
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setDeletingId(id);
    try {
      const res = await fetch(`/api/ugc/${id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to delete UGC project');
      setProjects((prev) => prev.filter((p) => p._id !== id));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8 space-y-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#818cf8] uppercase tracking-wider mb-1">
            <Wand2 className="w-3.5 h-3.5" />
            <span>Phase 09 • AI Product Advertisement Studio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-headline">
            UGC Studio
          </h1>
          <p className="text-xs text-[#a1a1aa] mt-1">
            Turn a product image, URL, and description into a 30s storyboard, Google Flow / Adobe Firefly prompts, and an exported UGC ad.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleCreate}
            className="lg:col-span-5 p-6 rounded-2xl bg-[#121215] border border-white/[0.08] space-y-4 h-fit"
          >
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#6366f1]" />
              <span>New UGC Ad Project</span>
            </h2>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#a1a1aa]">Campaign / Project Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. HydraGlow Serum Launch Ad"
                className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3.5 py-2 text-sm text-white placeholder-[#52525b] focus:outline-none focus:border-[#6366f1]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[#a1a1aa] mb-1">Product Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as UgcCategory)}
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white"
                >
                  {UGC_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#a1a1aa] mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. HydraGlow Serum"
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[#a1a1aa] mb-1">Brand (Optional)</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. GlowLab"
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#a1a1aa] mb-1">Target Platform</label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs text-white"
                >
                  <option value="Instagram Reels & TikTok">Instagram Reels &amp; TikTok</option>
                  <option value="YouTube Shorts">YouTube Shorts</option>
                  <option value="Meta / TikTok Paid Ads">Meta / TikTok Paid Ads</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] text-[#a1a1aa]">Product Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What does the product do, texture/finish, and why buyers love it..."
                className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[#a1a1aa] mb-1">Key Benefits (comma-separated)</label>
                <input
                  type="text"
                  value={benefitsText}
                  onChange={(e) => setBenefitsText(e.target.value)}
                  placeholder="24h hydration, lightweight, non-greasy"
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#a1a1aa] mb-1">Target Audience</label>
                <input
                  type="text"
                  value={targetDemographic}
                  onChange={(e) => setTargetDemographic(e.target.value)}
                  className="w-full bg-[#09090b] border border-white/[0.08] rounded-xl px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <UniversalInput
              items={inputItems}
              onChange={setInputItems}
              multiple
              title="Product Images, URLs & Briefs (Optional)"
            />

            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 px-4 rounded-xl bg-[#6366f1] hover:bg-[#4f46e5] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{creating ? 'Creating UGC Studio...' : 'Create UGC Ad Project'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-sm font-bold text-white">Your UGC Projects ({projects.length})</h2>
            {loading ? (
              <div className="p-10 rounded-2xl bg-[#121215] border border-white/[0.08] flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-[#6366f1] animate-spin" />
              </div>
            ) : projects.length === 0 ? (
              <div className="p-10 rounded-2xl bg-[#121215] border border-white/[0.08] text-center space-y-2">
                <Package className="w-8 h-8 text-[#52525b] mx-auto" />
                <div className="text-sm font-semibold text-white">No UGC Projects Yet</div>
                <p className="text-xs text-[#71717a]">
                  Fill in product details on the left to launch your first AI-assisted UGC ad workflow.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {projects.map((p) => (
                  <div
                    key={p._id}
                    className="p-4 rounded-2xl bg-[#121215] border border-white/[0.08] hover:border-[#6366f1]/50 transition-colors flex items-center justify-between gap-4"
                  >
                    <Link href={`/ugc/${p._id}`} className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white truncate">{p.title}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#6366f1]/15 text-[#a5b4fc]">
                          {p.category}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-[#10b981]">
                          {p.status}
                        </span>
                      </div>
                      <div className="text-xs text-[#71717a] font-mono mt-1">
                        {p.productInfo?.name} · {p.audience?.platform}
                      </div>
                    </Link>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDelete(p._id)}
                        disabled={deletingId === p._id}
                        aria-label={`Delete ${p.title}`}
                        className="p-2 rounded-lg text-[#71717a] hover:text-red-400 hover:bg-red-500/10"
                      >
                        {deletingId === p._id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                      <Link
                        href={`/ugc/${p._id}`}
                        aria-label={`Open ${p.title}`}
                        className="p-2 rounded-lg text-[#818cf8] hover:bg-[#6366f1]/10"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
