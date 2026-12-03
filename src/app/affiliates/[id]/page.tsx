'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ExternalLink,
  Calculator,
  Sparkles,
  Video,
  FolderPlus,
  Scissors,
  Film,
  Music,
  Wand2,
  Calendar,
  Copy,
  Check,
  AlertCircle,
  Info,
  TrendingUp,
} from 'lucide-react';
import CommissionCalculatorModal from '../CommissionCalculatorModal';
import {
  type AffiliateProduct,
  AI_UGC_CONTENT_FORMATS,
  VERIFIED_ROUTES,
  buildSafeHref,
  formatMoney,
} from '../affiliateConstants';

export default function AffiliateProductDetailPage() {
  const params = useParams();
  const productId = params?.id as string;

  const [product, setProduct] = useState<AffiliateProduct | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showCalculator, setShowCalculator] = useState(false);
  const [selectedUgcFormat, setSelectedUgcFormat] = useState(AI_UGC_CONTENT_FORMATS[0]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      setLoadError(null);
      try {
        const res = await fetch(`/api/affiliates/products/${encodeURIComponent(productId)}`, {
          cache: 'no-store',
        });
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !json.data) {
          setProduct(null);
          setLoadError(
            res.status === 401
              ? 'Sign in required to view this affiliate product.'
              : json.error || `Product unavailable (HTTP ${res.status})`
          );
        } else {
          const found = json.data as AffiliateProduct;
          setProduct(found);
          setAiPrompt(
            `Research this affiliate product and generate 5 honest promotional hooks + a ${selectedUgcFormat} script (include #ad affiliate disclosure):\nProduct: ${found.title}\nBrand: ${found.brand}\nCategory: ${found.category}\nFeatures: ${found.description || 'See merchant listing'}`,
          );
        }
      } catch {
        if (!cancelled) setLoadError('Network error while loading product.');
      } finally {
        if (!cancelled) setLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [productId, selectedUgcFormat]);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(aiPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  if (!loaded) {
    return (
      <div className="min-h-screen bg-[#0c0e13] text-zinc-200 flex items-center justify-center p-6 text-xs">
        Loading product details...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#0c0e13] text-zinc-200 flex flex-col items-center justify-center p-6 space-y-4 text-center">
        <AlertCircle className="w-8 h-8 text-amber-400" />
        <h1 className="text-lg font-bold text-white">Product Not Available</h1>
        <p className="text-xs text-zinc-400 max-w-md">
          {loadError || 'This affiliate product could not be found or you do not have access to it.'}
        </p>
        <div className="flex gap-2">
          <Link
            href={VERIFIED_ROUTES.affiliates}
            className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white"
          >
            Back to Affiliates
          </Link>
          <Link
            href={VERIFIED_ROUTES.affiliatesNew}
            className="rounded-lg border border-white/15 bg-[#121215] px-4 py-2 text-xs text-zinc-200"
          >
            + Add Product
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-start gap-3">
          <Link
            href={VERIFIED_ROUTES.affiliates}
            className="mt-0.5 rounded-lg border border-white/10 bg-[#121215] p-2 text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                {product.verificationLabel} (Session-Only)
              </span>
              <span className="text-xs text-zinc-400">
                {product.affiliateSource} · {product.category}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white mt-1">{product.title}</h1>
            <p className="text-xs text-zinc-400">
              {product.brand} · Merchant: {product.merchant}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCalculator(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <Calculator className="w-3.5 h-3.5 text-violet-400" />
            Estimate Commission
          </button>
          <Link
            href={buildSafeHref(VERIFIED_ROUTES.ugc, {
              productId: product.id,
              productTitle: product.title,
              workspaceId: product.workspaceId,
            })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Video className="w-3.5 h-3.5" />
            Create AI UGC Video
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          {/* A. Overview */}
          <section className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">Product Overview</h2>
            <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
              {product.description || 'No product description provided.'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
              <div className="rounded-lg bg-[#0c0e13] border border-white/10 p-3">
                <span className="text-[10px] text-zinc-500 block">Price</span>
                <span className="text-white font-semibold">
                  {formatMoney(product.price, product.currency)}
                </span>
              </div>
              <div className="rounded-lg bg-[#0c0e13] border border-white/10 p-3">
                <span className="text-[10px] text-zinc-500 block">Availability</span>
                <span className="text-white font-semibold">{product.availability}</span>
              </div>
              <div className="rounded-lg bg-[#0c0e13] border border-white/10 p-3">
                <span className="text-[10px] text-zinc-500 block">Commission Model</span>
                <span className="text-white font-semibold">{product.commissionModel}</span>
              </div>
              <div className="rounded-lg bg-[#0c0e13] border border-white/10 p-3">
                <span className="text-[10px] text-zinc-500 block">Rate</span>
                <span className="text-emerald-300 font-semibold">
                  {product.commissionPercent != null
                    ? `${product.commissionPercent}%`
                    : product.fixedCommission != null
                      ? formatMoney(product.fixedCommission, product.currency)
                      : 'N/A'}
                </span>
              </div>
            </div>
            {product.productUrl && (
              <a
                href={product.productUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-violet-300 hover:text-violet-200 pt-1"
              >
                Open Original Merchant Product <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </section>

          {/* B. Media & Usage Rights */}
          <section className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">Product Media &amp; Usage Rights</h2>
            <p className="text-xs text-zinc-400">
              Merchant product images or videos are not automatically licensed for promotional reuse. Import authorized assets into your Asset Library or save inspiration in Reference Library.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={VERIFIED_ROUTES.assetsUpload}
                className="rounded-lg border border-white/15 bg-[#0c0e13] px-3 py-1.5 text-xs text-zinc-200"
              >
                Import Authorized Media
              </Link>
              <Link
                href={VERIFIED_ROUTES.references}
                className="rounded-lg border border-white/15 bg-[#0c0e13] px-3 py-1.5 text-xs text-zinc-200"
              >
                Open Reference Library
              </Link>
            </div>
          </section>

          {/* C. AI UGC Creation Format Selector */}
          <section className="rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">AI UGC Content Format</h2>
            <div className="flex flex-wrap gap-1.5">
              {AI_UGC_CONTENT_FORMATS.slice(0, 9).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setSelectedUgcFormat(fmt)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] border ${
                    selectedUgcFormat === fmt
                      ? 'border-violet-500 bg-violet-500/20 text-violet-200'
                      : 'border-white/10 bg-[#0c0e13] text-zinc-300'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <h3 className="text-sm font-semibold text-white">AI Product Research &amp; Script</h3>
            </div>
            <textarea
              rows={5}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              className="w-full rounded-lg bg-[#0c0e13] border border-white/10 p-2.5 text-xs text-zinc-200"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-1.5 text-xs text-zinc-200"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedPrompt ? 'Copied' : 'Copy'}
              </button>
              <Link
                href={buildSafeHref(VERIFIED_ROUTES.aiAssistant, {
                  productId: product.id,
                  productTitle: product.title,
                  task: 'hook_generation',
                })}
                className="flex-1 text-center rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white"
              >
                Open AI Assistant →
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2">
            <h3 className="text-sm font-semibold text-white">Production Actions</h3>
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.newProject, {
                productId: product.id,
                productTitle: product.title,
                workspaceId: product.workspaceId,
              })}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
            >
              <FolderPlus className="w-3.5 h-3.5 text-violet-400" />
              Create Promotional Project
            </Link>
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.clipping, { productId: product.id })}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
            >
              <Scissors className="w-3.5 h-3.5 text-violet-400" />
              Clipping Studio
            </Link>
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.storyboards, { productTitle: product.title })}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
            >
              <Film className="w-3.5 h-3.5 text-violet-400" />
              Storyboards
            </Link>
            <Link
              href={VERIFIED_ROUTES.audio}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
            >
              <Music className="w-3.5 h-3.5 text-violet-400" />
              Audio &amp; Voiceover
            </Link>
            <Link
              href={VERIFIED_ROUTES.toolkit}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
            >
              <Wand2 className="w-3.5 h-3.5 text-violet-400" />
              Motion &amp; Toolkit
            </Link>
            <Link
              href={VERIFIED_ROUTES.calendar}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
            >
              <Calendar className="w-3.5 h-3.5 text-violet-400" />
              Schedule Promotion
            </Link>
            <Link
              href={VERIFIED_ROUTES.trends}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-3 py-2 text-xs text-zinc-200"
            >
              <TrendingUp className="w-3.5 h-3.5 text-violet-400" />
              Trend Discovery
            </Link>

            <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 text-[11px] text-zinc-500 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
              <span>
                Unavailable destination: <code>/analytics</code> is not yet implemented.
              </span>
            </div>
          </div>
        </aside>
      </div>

      <CommissionCalculatorModal
        open={showCalculator}
        product={product}
        onClose={() => setShowCalculator(false)}
      />
    </div>
  );
}
