'use client';

import React, { useState } from 'react';
import {
  X,
  Link2,
  AlertCircle,
  CheckCircle2,
  Info,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import {
  type AffiliateProduct,
  type AffiliateLinkItem,
  type CommissionModel,
  PRODUCT_CATEGORIES,
  AFFILIATE_SOURCES_DIRECTORY,
  PUBLISHING_PLATFORMS,
} from './affiliateConstants';

interface ProductCreationFormProps {
  workspaceId?: string;
  onSuccess: (product: AffiliateProduct, createdLink?: AffiliateLinkItem) => void;
  onCancel?: () => void;
}

export function ProductCreationForm({
  workspaceId,
  onSuccess,
  onCancel,
}: ProductCreationFormProps) {
  const [inputMode, setInputMode] = useState<'manual' | 'url' | 'description'>('manual');
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('');
  const [merchant, setMerchant] = useState('');
  const [category, setCategory] = useState(PRODUCT_CATEGORIES[0]);
  const [productUrl, setProductUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [availability, setAvailability] = useState<AffiliateProduct['availability']>('In Stock');
  const [tagsInput, setTagsInput] = useState('');

  // Affiliate info
  const [affiliateSource, setAffiliateSource] = useState(AFFILIATE_SOURCES_DIRECTORY[0].name);
  const [commissionModel, setCommissionModel] = useState<CommissionModel>('Percentage');
  const [commissionPercent, setCommissionPercent] = useState('');
  const [fixedCommission, setFixedCommission] = useState('');
  const [affiliateUrl, setAffiliateUrl] = useState('');
  const [attributionDays, setAttributionDays] = useState('');
  const [eligibleCountries, setEligibleCountries] = useState('India');
  const [promotionalRestrictions, setPromotionalRestrictions] = useState('');
  const [plannedPlatform, setPlannedPlatform] = useState(PUBLISHING_PLATFORMS[0]);
  const [targetAudience, setTargetAudience] = useState('');
  const [notes, setNotes] = useState('');

  const [inspecting, setInspecting] = useState(false);
  const [inspectNotice, setInspectNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdProduct, setCreatedProduct] = useState<AffiliateProduct | null>(null);
  const [partialLinkError, setPartialLinkError] = useState<string | null>(null);

  const isValidHttpUrl = (val: string) => {
    try {
      const u = new URL(val);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleInspectProductUrl = async () => {
    setError(null);
    setInspectNotice(null);
    if (!productUrl.trim() || !isValidHttpUrl(productUrl.trim())) {
      setError('Enter a valid http:// or https:// product URL first.');
      return;
    }

    setInspecting(true);
    try {
      const res = await fetch('/api/inputs/ingest-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: productUrl.trim(), overrideKind: 'url_product' }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setInspectNotice(
          `URL format is valid (metadata inspection returned ${res.status}). Enter product details manually below.`,
        );
      } else if (json?.data) {
        const d = json.data;
        if (d.title && !title) setTitle(String(d.title));
        if (d.description && !description) setDescription(String(d.description));
        if (d.thumbnailUrl && !imageUrl) setImageUrl(String(d.thumbnailUrl));
        setInspectNotice('URL validated and public page metadata extracted where available.');
      }
    } catch {
      setInspectNotice('URL format is valid. Automated scraping is disabled; enter details manually.');
    } finally {
      setInspecting(false);
    }
  };

  const buildProductObject = (): AffiliateProduct => {
    const parsedPrice = price.trim() ? Number(price) : null;
    const parsedOrig = originalPrice.trim() ? Number(originalPrice) : null;
    const parsedPct = commissionPercent.trim() ? Number(commissionPercent) : null;
    const parsedFix = fixedCommission.trim() ? Number(fixedCommission) : null;
    const parsedAttr = attributionDays.trim() ? Number(attributionDays) : null;

    return {
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim() || 'Untitled Product',
      brand: brand.trim() || 'Unspecified Brand',
      merchant: merchant.trim() || brand.trim() || 'Unspecified Merchant',
      category,
      affiliateSource,
      description: description.trim() || undefined,
      productUrl: productUrl.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      price: parsedPrice !== null && Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : null,
      originalPrice: parsedOrig !== null && Number.isFinite(parsedOrig) && parsedOrig >= 0 ? parsedOrig : null,
      currency,
      commissionModel,
      commissionPercent:
        parsedPct !== null && Number.isFinite(parsedPct) && parsedPct >= 0 && parsedPct <= 100
          ? parsedPct
          : null,
      fixedCommission:
        parsedFix !== null && Number.isFinite(parsedFix) && parsedFix >= 0 ? parsedFix : null,
      attributionDays:
        parsedAttr !== null && Number.isFinite(parsedAttr) && parsedAttr > 0 ? parsedAttr : null,
      availability,
      eligibleCountries: eligibleCountries.trim() || undefined,
      promotionalRestrictions: promotionalRestrictions.trim() || undefined,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      workspaceId: workspaceId || undefined,
      workflowStatus: affiliateUrl.trim() ? 'Ready to Promote' : 'Affiliate Link Required',
      priority: 'Medium',
      notes: notes.trim() || undefined,
      targetAudience: targetAudience.trim() || undefined,
      plannedPlatform,
      verificationLabel: 'User-Provided Product',
      lastUpdatedAt: new Date().toISOString(),
    };
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(buildProductObject(), null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPartialLinkError(null);

    if (title.trim().length < 2) {
      setError('Product name is required (at least 2 characters).');
      return;
    }
    if (productUrl.trim() && !isValidHttpUrl(productUrl.trim())) {
      setError('Product URL must start with http:// or https:// without credentials.');
      return;
    }
    if (affiliateUrl.trim() && !isValidHttpUrl(affiliateUrl.trim())) {
      setError('Affiliate tracking URL must start with http:// or https:// without credentials.');
      return;
    }
    if (price.trim() && (Number(price) < 0 || !Number.isFinite(Number(price)))) {
      setError('Price must be 0 or higher.');
      return;
    }
    if (
      commissionPercent.trim() &&
      (Number(commissionPercent) < 0 || Number(commissionPercent) > 100)
    ) {
      setError('Commission percentage must be between 0 and 100.');
      return;
    }

    setSubmitting(true);
    try {
      let savedProduct = createdProduct;
      if (!savedProduct) {
        const draft = buildProductObject();
        const prodRes = await fetch('/api/affiliates/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: workspaceId || undefined,
            title: draft.title,
            brand: draft.brand,
            merchant: draft.merchant,
            category: draft.category,
            description: draft.description || '',
            productUrl: draft.productUrl || '',
            imageUrl: draft.imageUrl || '',
            affiliateSource: draft.affiliateSource,
            price: draft.price ?? null,
            originalPrice: draft.originalPrice ?? null,
            currency: draft.currency,
            commissionModel: draft.commissionModel,
            commissionPercent: draft.commissionPercent ?? null,
            fixedCommission: draft.fixedCommission ?? null,
            attributionDays: draft.attributionDays ?? null,
            availability: draft.availability,
            eligibleCountries: draft.eligibleCountries || '',
            promotionalRestrictions: draft.promotionalRestrictions || '',
            workflowStatus: draft.workflowStatus,
            priority: draft.priority,
            isSaved: true,
            tags: draft.tags,
            notes: draft.notes || '',
            targetAudience: draft.targetAudience || '',
            plannedPlatform: draft.plannedPlatform || '',
            dataOrigin: inspectNotice ? 'URL-Ingested' : 'User-Provided',
          }),
        });
        const prodJson = await prodRes.json().catch(() => ({}));
        if (!prodRes.ok || !prodJson.data) {
          setError(prodJson.error || `Failed to save product (HTTP ${prodRes.status})`);
          return;
        }
        savedProduct = prodJson.data as AffiliateProduct;
        setCreatedProduct(savedProduct);
      }

      if (affiliateUrl.trim()) {
        const linkRes = await fetch('/api/affiliates/links', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: workspaceId || undefined,
            productId: savedProduct.id,
            nickname: `${savedProduct.title} (${savedProduct.affiliateSource})`.slice(0, 120),
            affiliateSource: savedProduct.affiliateSource,
            merchant: savedProduct.merchant,
            originalUrl: savedProduct.productUrl || '',
            trackingUrl: affiliateUrl.trim(),
            platform: plannedPlatform || 'Instagram',
            status: 'Active',
          }),
        });
        const linkJson = await linkRes.json().catch(() => ({}));
        if (!linkRes.ok || !linkJson.data) {
          setPartialLinkError(
            `Product "${savedProduct.title}" was saved, but attaching the affiliate link failed: ${
              linkJson.error || `HTTP ${linkRes.status}`
            }. Retry saving only the link or skip.`
          );
          return;
        }
        onSuccess(savedProduct, linkJson.data as AffiliateLinkItem);
        return;
      }

      onSuccess(savedProduct);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-violet-200">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
          <span>
            <strong>Persisted to Account — Automated Network Integration Pending.</strong> Products and user-entered tracking links save to MongoDB.
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopyJson}
          className="inline-flex items-center gap-1 rounded-md border border-violet-500/30 bg-violet-500/15 px-2.5 py-1 text-[11px] text-violet-200"
        >
          {copiedJson ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copiedJson ? 'Copied JSON' : 'Export JSON'}
        </button>
      </div>

      {partialLinkError && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/15 p-3 text-xs text-amber-200 space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{partialLinkError}</span>
          </div>
          {createdProduct && (
            <button
              type="button"
              onClick={() => onSuccess(createdProduct)}
              className="rounded-md border border-amber-400/40 px-2.5 py-1 text-[11px] font-medium text-amber-100 hover:bg-amber-500/20"
            >
              Finish Without Link
            </button>
          )}
        </div>
      )}

      {/* Input Mode */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'manual', label: 'Enter Details Manually' },
            { id: 'url', label: 'Paste Product URL' },
            { id: 'description', label: 'Paste Product Description' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setInputMode(m.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              inputMode === m.id
                ? 'bg-violet-600 text-white'
                : 'bg-[#1a1b21] text-zinc-300 border border-white/10'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Product URL + Inspect */}
      {(inputMode === 'url' || productUrl) && (
        <div className="rounded-xl border border-white/10 bg-[#0c0e13] p-3.5 space-y-2">
          <label className="block text-[11px] text-zinc-400">Original Merchant Product URL</label>
          <div className="flex flex-wrap gap-2">
            <input
              type="url"
              value={productUrl}
              onChange={(e) => setProductUrl(e.target.value)}
              placeholder="https://www.amazon.in/... or merchant product page"
              className="flex-1 min-w-[200px] rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              disabled={inspecting}
              onClick={handleInspectProductUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-2 text-xs font-medium text-violet-200"
            >
              <Link2 className="w-3.5 h-3.5" />
              {inspecting ? 'Checking...' : 'Validate / Inspect URL'}
            </button>
          </div>
          {inspectNotice && (
            <p className="text-[11px] text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {inspectNotice}
            </p>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-[11px] text-zinc-400 mb-1">Product Name *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Vitamin C Brightening Serum 30ml"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Brand</label>
          <input
            type="text"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="e.g., Minimalist"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Merchant / Store</label>
          <input
            type="text"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder="e.g., Amazon.in, Myntra, Nykaa"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
          >
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Affiliate Source / Network</label>
          <select
            value={affiliateSource}
            onChange={(e) => setAffiliateSource(e.target.value)}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
          >
            {AFFILIATE_SOURCES_DIRECTORY.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2 py-2 text-xs text-zinc-200"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Price</label>
            <input
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="599"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">MRP / Orig.</label>
            <input
              type="number"
              min="0"
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
              placeholder="799"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Model</label>
            <select
              value={commissionModel}
              onChange={(e) => setCommissionModel(e.target.value as CommissionModel)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2 py-2 text-xs text-zinc-200"
            >
              <option value="Percentage">Percentage</option>
              <option value="Fixed per Sale">Fixed</option>
              <option value="CPA">CPA</option>
              <option value="CPL">CPL</option>
              <option value="Recurring">Recurring</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Comm. %</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(e.target.value)}
              placeholder="10"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Fixed Amt</label>
            <input
              type="number"
              min="0"
              value={fixedCommission}
              onChange={(e) => setFixedCommission(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
            />
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] text-zinc-400 mb-1">
            Official Affiliate Tracking URL (Paste from official portal — never fabricated)
          </label>
          <input
            type="url"
            value={affiliateUrl}
            onChange={(e) => setAffiliateUrl(e.target.value)}
            placeholder="https://amzn.to/... or https://clnk.in/..."
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Availability</label>
          <select
            value={availability}
            onChange={(e) => setAvailability(e.target.value as AffiliateProduct['availability'])}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
          >
            <option value="In Stock">In Stock</option>
            <option value="Limited Offer">Limited Offer</option>
            <option value="Out of Stock">Out of Stock</option>
            <option value="Unknown">Unknown</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Planned Platform</label>
          <select
            value={plannedPlatform}
            onChange={(e) => setPlannedPlatform(e.target.value)}
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
          >
            {PUBLISHING_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Cookie / Attribution (Days)</label>
          <input
            type="number"
            min="1"
            value={attributionDays}
            onChange={(e) => setAttributionDays(e.target.value)}
            placeholder="e.g., 7 or 30"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Eligible Countries</label>
          <input
            type="text"
            value={eligibleCountries}
            onChange={(e) => setEligibleCountries(e.target.value)}
            placeholder="India, US, Global"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Target Audience</label>
          <input
            type="text"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
            placeholder="e.g., Budget skincare buyers"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Promotional Restrictions</label>
          <input
            type="text"
            value={promotionalRestrictions}
            onChange={(e) => setPromotionalRestrictions(e.target.value)}
            placeholder="e.g., No brand bidding"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] text-zinc-400 mb-1">Product Description &amp; Key Features</label>
        <textarea
          rows={inputMode === 'description' ? 4 : 2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Verified product specs, ingredients, or features..."
          className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Tags (comma-separated)</label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="skincare, budget, summer"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">Personal Research Notes</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Hook idea or target angle..."
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-white/10 bg-[#1a1b21] px-4 py-2 text-xs text-zinc-300"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {submitting
            ? 'Saving...'
            : createdProduct
              ? 'Retry Save Link'
              : 'Save Product'}
        </button>
      </div>
    </form>
  );
}

interface AddProductModalProps {
  open: boolean;
  workspaceId?: string;
  onClose: () => void;
  onCreated: (product: AffiliateProduct, createdLink?: AffiliateLinkItem) => void;
}

export default function AddProductModal({
  open,
  workspaceId,
  onClose,
  onCreated,
}: AddProductModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#121215] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">Add Affiliate Product</h2>
            <p className="text-xs text-zinc-400">
              Log a product manually or inspect a merchant URL.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
            aria-label="Close add product modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <ProductCreationForm
            workspaceId={workspaceId}
            onSuccess={(p, url) => {
              onCreated(p, url);
              onClose();
            }}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
