'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  LayoutGrid,
  List,
  Kanban,
  FolderPlus,
  Link2,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Plus,
  Info,
  AlertCircle,
  CheckSquare,
  Square,
  BarChart3,
  DollarSign,
  Video,
  Calendar,
  Sparkles,
  Globe,
} from 'lucide-react';
import {
  type AffiliateProduct,
  type AffiliateLinkItem,
  type AffiliateCollection,
  type AffiliatePerformanceRecord,
  type AffiliateCommissionRecord,
  type ProductWorkflowStatus,
  type ProjectOption,
  AFFILIATE_SOURCES_DIRECTORY,
  AI_UGC_CONTENT_FORMATS,
  DISCLOSURE_CHECKLIST_ITEMS,
  PUBLISHING_PLATFORMS,
  VERIFIED_ROUTES,
  buildSafeHref,
  formatMoney,
} from './affiliateConstants';

/* ========================================================================== */
/* 1. MY PRODUCTS & COLLECTIONS (SESSION-ONLY WORKFLOW)                       */
/* ========================================================================== */

interface MyProductsViewProps {
  products: AffiliateProduct[];
  collections: AffiliateCollection[];
  workspaceId?: string;
  onUpdateStatus: (productId: string, status: ProductWorkflowStatus) => void;
  onCreateCollection: (name: string) => Promise<boolean> | void;
  onDeleteCollection?: (collectionId: string) => void;
  onAssignCollection: (productId: string, collectionId: string) => void;
  onRemoveProduct: (productId: string) => void;
  onOpenAddProduct: () => void;
}

const KANBAN_GROUPS: Array<{ title: string; statuses: ProductWorkflowStatus[] }> = [
  { title: 'Discovered & Saved', statuses: ['Discovered', 'Saved'] },
  { title: 'Research & Link', statuses: ['Researching', 'Affiliate Link Required'] },
  { title: 'Ready to Promote', statuses: ['Ready to Promote'] },
  { title: 'Content Production', statuses: ['Content Planning', 'Content Creation'] },
  { title: 'Published & Monitoring', statuses: ['Published', 'Monitoring', 'Archived'] },
];

export function MyProductsView({
  products,
  collections,
  workspaceId,
  onUpdateStatus,
  onCreateCollection,
  onDeleteCollection,
  onAssignCollection,
  onRemoveProduct,
  onOpenAddProduct,
}: MyProductsViewProps) {
  const [view, setView] = useState<'grid' | 'list' | 'kanban'>('grid');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('all');
  const [newCollectionName, setNewCollectionName] = useState('');

  const visibleProducts = useMemo(() => {
    if (selectedCollectionId === 'all') return products;
    return products.filter(
      (p) => p.collectionIds?.includes(selectedCollectionId) || p.collectionId === selectedCollectionId
    );
  }, [products, selectedCollectionId]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-violet-200">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
          <span>
            <strong>Persisted to Account — Automated Network Integration Pending.</strong> Your workflow statuses, collections, and saved products persist to MongoDB.
          </span>
        </div>

        <div className="inline-flex rounded-lg border border-white/10 bg-[#121215] p-0.5 shrink-0">
          {(
            [
              { id: 'grid', icon: LayoutGrid, label: 'Grid' },
              { id: 'list', icon: List, label: 'List' },
              { id: 'kanban', icon: Kanban, label: 'Kanban' },
            ] as const
          ).map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  view === v.id ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {v.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Collections Bar */}
      <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCollectionId('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
              selectedCollectionId === 'all'
                ? 'bg-violet-600 text-white'
                : 'bg-[#1a1b21] text-zinc-300 border border-white/10'
            }`}
          >
            All ({products.length})
          </button>
          {collections.map((col) => (
            <div key={col.id} className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedCollectionId(col.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  selectedCollectionId === col.id
                    ? 'bg-violet-600 text-white'
                    : 'bg-[#1a1b21] text-zinc-300 border border-white/10'
                }`}
              >
                {col.name}
              </button>
              {onDeleteCollection && (
                <button
                  type="button"
                  aria-label={`Delete collection ${col.name}`}
                  onClick={() => {
                    if (selectedCollectionId === col.id) setSelectedCollectionId('all');
                    onDeleteCollection(col.id);
                  }}
                  className="p-1 text-zinc-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newCollectionName}
            onChange={(e) => setNewCollectionName(e.target.value)}
            placeholder="New collection name..."
            className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-1.5 text-xs text-white"
          />
          <button
            type="button"
            onClick={async () => {
              if (!newCollectionName.trim()) return;
              const ok = await onCreateCollection(newCollectionName.trim());
              if (ok !== false) setNewCollectionName('');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-xs text-violet-200"
          >
            <Plus className="w-3.5 h-3.5" />
            Create
          </button>
        </div>
      </div>

      {visibleProducts.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
          <p className="text-sm font-medium text-zinc-200">No products in this view</p>
          <p className="text-xs text-zinc-500">
            Add an affiliate product manually to start researching and creating promotional content.
          </p>
          <button
            type="button"
            onClick={onOpenAddProduct}
            className="mt-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-medium text-white"
          >
            + Add Product
          </button>
        </div>
      ) : view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {KANBAN_GROUPS.map((grp) => {
            const items = visibleProducts.filter((p) => grp.statuses.includes(p.workflowStatus));
            return (
              <div
                key={grp.title}
                className="rounded-xl border border-white/10 bg-[#121215] p-3 space-y-2.5 min-h-[240px]"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-semibold text-white">{grp.title}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 space-y-1.5"
                    >
                      <Link
                        href={`/affiliates/${p.id}`}
                        className="text-xs font-semibold text-white hover:text-violet-300 block"
                      >
                        {p.title}
                      </Link>
                      <p className="text-[11px] text-zinc-400">
                        {p.brand} · {formatMoney(p.price, p.currency)}
                      </p>
                      <select
                        value={p.workflowStatus}
                        onChange={(e) =>
                          onUpdateStatus(p.id, e.target.value as ProductWorkflowStatus)
                        }
                        className="w-full rounded bg-[#1a1b21] border border-white/10 px-2 py-1 text-[10px] text-zinc-200"
                      >
                        <option value="Discovered">Discovered</option>
                        <option value="Saved">Saved</option>
                        <option value="Researching">Researching</option>
                        <option value="Affiliate Link Required">Affiliate Link Required</option>
                        <option value="Ready to Promote">Ready to Promote</option>
                        <option value="Content Planning">Content Planning</option>
                        <option value="Content Creation">Content Creation</option>
                        <option value="Published">Published</option>
                        <option value="Monitoring">Monitoring</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className={
            view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3' : 'space-y-2.5'
          }
        >
          {visibleProducts.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    href={`/affiliates/${p.id}`}
                    className="text-sm font-semibold text-white hover:text-violet-300"
                  >
                    {p.title}
                  </Link>
                  <p className="text-xs text-zinc-400">
                    {p.brand} · {p.affiliateSource}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveProduct(p.id)}
                  className="text-zinc-500 hover:text-rose-400"
                  aria-label="Archive product"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={p.workflowStatus}
                  onChange={(e) => onUpdateStatus(p.id, e.target.value as ProductWorkflowStatus)}
                  className="rounded-lg bg-[#1a1b21] border border-white/10 px-2 py-1.5 text-xs text-zinc-200"
                >
                  <option value="Discovered">Discovered</option>
                  <option value="Saved">Saved</option>
                  <option value="Researching">Researching</option>
                  <option value="Affiliate Link Required">Affiliate Link Required</option>
                  <option value="Ready to Promote">Ready to Promote</option>
                  <option value="Content Planning">Content Planning</option>
                  <option value="Content Creation">Content Creation</option>
                  <option value="Published">Published</option>
                </select>

                <select
                  value={p.collectionIds?.[0] || p.collectionId || ''}
                  onChange={(e) => onAssignCollection(p.id, e.target.value)}
                  className="rounded-lg bg-[#1a1b21] border border-white/10 px-2 py-1.5 text-xs text-zinc-200"
                >
                  <option value="">No collection</option>
                  {collections.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                <Link
                  href={`/affiliates/${p.id}`}
                  className="rounded-md bg-violet-600 px-2.5 py-1 text-[11px] font-medium text-white"
                >
                  Details
                </Link>
                <Link
                  href={buildSafeHref(VERIFIED_ROUTES.ugc, { productId: p.id, workspaceId })}
                  className="rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200"
                >
                  UGC Studio
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 2. AFFILIATE LINKS MANAGER                                                 */
/* ========================================================================== */

interface AffiliateLinksViewProps {
  links: AffiliateLinkItem[];
  products: AffiliateProduct[];
  projects: ProjectOption[];
  workspaceId?: string;
  onAddLink: (link: {
    nickname: string;
    productId: string;
    affiliateSource: string;
    merchant: string;
    originalUrl: string;
    trackingUrl: string;
    trackingId?: string;
    platform: string;
    projectId?: string;
    workspaceId?: string;
    notes?: string;
  }) => Promise<boolean> | boolean;
  onArchiveLink: (id: string) => void;
}

export function AffiliateLinksView({
  links,
  products,
  projects,
  workspaceId,
  onAddLink,
  onArchiveLink,
}: AffiliateLinksViewProps) {
  const [nickname, setNickname] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [affiliateSource, setAffiliateSource] = useState(AFFILIATE_SOURCES_DIRECTORY[0].name);
  const [originalUrl, setOriginalUrl] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [trackingId, setTrackingId] = useState('');
  const [platform, setPlatform] = useState(PUBLISHING_PLATFORMS[0]);
  const [projectId, setProjectId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isValidHttpUrl = (val: string) => {
    try {
      const u = new URL(val);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 1800);
    } catch {
      // Clipboard restricted
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!nickname.trim()) {
      setError('Link nickname is required.');
      return;
    }
    if (!isValidHttpUrl(trackingUrl.trim())) {
      setError('Enter a valid affiliate tracking URL (https://...) generated from your official affiliate portal.');
      return;
    }
    if (originalUrl.trim() && !isValidHttpUrl(originalUrl.trim())) {
      setError('Original product URL must start with http:// or https://');
      return;
    }

    const prod = products.find((p) => p.id === selectedProductId);
    const ok = await onAddLink({
      nickname: nickname.trim(),
      productId: prod?.id || '',
      affiliateSource,
      merchant: prod?.merchant || 'Merchant',
      originalUrl: originalUrl.trim() || prod?.productUrl || '',
      trackingUrl: trackingUrl.trim(),
      trackingId: trackingId.trim() || undefined,
      platform,
      projectId: projectId || undefined,
      workspaceId,
      notes: notes.trim() || undefined,
    });

    if (ok !== false) {
      setNickname('');
      setOriginalUrl('');
      setTrackingUrl('');
      setTrackingId('');
      setNotes('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex items-start gap-2 text-xs text-violet-200">
        <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
        <span>
          <strong>Persisted to Account — Automated Network Integration Pending.</strong> Clipflow never fabricates tracking URLs or modifies signed affiliate links. Generate your link in the official affiliate network portal and paste it here (labeled <em>User-Entered (Unverified)</em>).
        </span>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Total Affiliate Links</div>
          <div className="text-xl font-bold text-white mt-1">{links.length}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Active Links</div>
          <div className="text-xl font-bold text-emerald-300 mt-1">
            {links.filter((l) => l.status === 'Active').length}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Reported Clicks</div>
          <div className="text-xl font-bold text-zinc-400 mt-1">Unavailable</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Reported Conversions</div>
          <div className="text-xl font-bold text-zinc-400 mt-1">Unavailable</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Add Affiliate Link Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 h-fit"
        >
          <h3 className="text-sm font-semibold text-white">Add Affiliate Link</h3>
          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Link Nickname *</label>
            <input
              type="text"
              required
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="e.g., Reels Bio Serum Link"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Product (Optional)</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="">General / Unlinked</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Affiliate Source</label>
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

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">
              Official Affiliate Tracking URL *
            </label>
            <input
              type="url"
              required
              value={trackingUrl}
              onChange={(e) => setTrackingUrl(e.target.value)}
              placeholder="https://amzn.to/... or https://clnk.in/..."
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
              >
                {PUBLISHING_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Sub-ID (Optional)</label>
              <input
                type="text"
                value={trackingId}
                onChange={(e) => setTrackingId(e.target.value)}
                placeholder="reels-june"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">Linked Project</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="">None</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title || p.name || p._id}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-semibold text-white"
          >
            <Link2 className="w-3.5 h-3.5" />
            Save Affiliate Link (Session)
          </button>
        </form>

        {/* Links Table */}
        <div className="lg:col-span-8 rounded-xl border border-white/10 bg-[#121215] overflow-hidden">
          {links.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Link2 className="w-7 h-7 text-zinc-500 mx-auto" />
              <p className="text-sm font-medium text-zinc-200">No affiliate links stored yet</p>
              <p className="text-xs text-zinc-500">
                Paste an official affiliate tracking URL using the form on the left.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0c0e13] text-zinc-500">
                    <th className="py-2.5 px-4 font-medium">Nickname / Product</th>
                    <th className="py-2.5 px-4 font-medium">Source &amp; Platform</th>
                    <th className="py-2.5 px-4 font-medium">Tracking URL</th>
                    <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {links.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-white">{l.nickname}</div>
                        <div className="text-[11px] text-zinc-400">{l.productTitle}</div>
                      </td>
                      <td className="py-2.5 px-4 text-zinc-300">
                        <div>{l.affiliateSource}</div>
                        <div className="text-[11px] text-zinc-500">{l.platform}</div>
                      </td>
                      <td className="py-2.5 px-4 max-w-[200px] truncate text-violet-300 font-mono text-[11px]">
                        {l.trackingUrl}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(l.id, l.trackingUrl)}
                            className="inline-flex items-center gap-1 rounded border border-white/10 bg-[#0c0e13] px-2 py-1 text-[11px] text-zinc-200"
                          >
                            {copiedId === l.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            {copiedId === l.id ? 'Copied' : 'Copy'}
                          </button>
                          <a
                            href={l.trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-zinc-300 hover:text-white"
                            title="Open link"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => onArchiveLink(l.id)}
                            className="text-zinc-500 hover:text-rose-400"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 3. PROGRAMS & SOURCES (REUSED BY /affiliates/sources)                      */
/* ========================================================================== */

interface ProgramsSourcesViewProps {
  onOpenAddProduct?: () => void;
  onOpenAddLink?: () => void;
}

export function ProgramsSourcesView({
  onOpenAddProduct,
  onOpenAddLink,
}: ProgramsSourcesViewProps) {
  const [regionFilter, setRegionFilter] = useState<'All' | 'India' | 'International'>('All');

  const visibleSources = AFFILIATE_SOURCES_DIRECTORY.filter(
    (s) => regionFilter === 'All' || s.region === regionFilter,
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex items-start gap-2 text-xs text-violet-200">
        <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
        <span>
          <strong>Program Directory &amp; Capability Status:</strong> These are potential Indian and International affiliate networks. Direct API sync and automated link generation are currently <strong>Integration Pending</strong>—use official portals to generate approved links and paste them into Clipflow.
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['All', 'India', 'International'] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRegionFilter(r)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              regionFilter === r
                ? 'bg-violet-600 text-white'
                : 'bg-[#121215] text-zinc-300 border border-white/10'
            }`}
          >
            {r === 'All' ? `All Programs (${AFFILIATE_SOURCES_DIRECTORY.length})` : `${r} Sources`}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visibleSources.map((src) => (
          <div
            key={src.id}
            className="rounded-xl border border-white/10 bg-[#121215] p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-violet-400 shrink-0" />
                  <h3 className="text-sm font-semibold text-white">{src.name}</h3>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded border shrink-0 ${
                    src.status === 'Unavailable'
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      : src.status === 'Integration Pending'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-white/10 text-zinc-300 border-white/10'
                  }`}
                >
                  {src.status}
                </span>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed">{src.description}</p>

              <div className="space-y-1 text-[11px] text-zinc-400 pt-1">
                <div>
                  <span className="text-zinc-500">Regions:</span> {src.countries.join(', ')}
                </div>
                <div>
                  <span className="text-zinc-500">Approval:</span> {src.approvalRequirement}
                </div>
                <div>
                  <span className="text-zinc-500">Link Method:</span> {src.linkMethod}
                </div>
                <div>
                  <span className="text-zinc-500">Commission:</span> {src.commissionNote}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
              {src.officialUrl && (
                <a
                  href={src.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md bg-violet-600 hover:bg-violet-500 px-2.5 py-1 text-[11px] font-medium text-white"
                >
                  Official Portal <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {onOpenAddLink && (
                <button
                  type="button"
                  onClick={onOpenAddLink}
                  className="rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200"
                >
                  + Paste Link
                </button>
              )}
              {onOpenAddProduct && (
                <button
                  type="button"
                  onClick={onOpenAddProduct}
                  className="rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200"
                >
                  + Add Product
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 4. CONTENT & PROMOTIONS + DISCLOSURE CHECKLIST                             */
/* ========================================================================== */

interface ContentPromotionsViewProps {
  products: AffiliateProduct[];
  projects: ProjectOption[];
  workspaceId?: string;
}

export function ContentPromotionsView({
  products,
  projects,
  workspaceId,
}: ContentPromotionsViewProps) {
  const [selectedFormat, setSelectedFormat] = useState(AI_UGC_CONTENT_FORMATS[0]);
  const [checkedDisclosure, setCheckedDisclosure] = useState<Record<number, boolean>>({});

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* AI UGC Content Formats & Studio Launchers */}
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#121215] p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Promotional &amp; AI UGC Content Formats
            </h3>
            <p className="text-xs text-zinc-400">
              Choose a format and launch directly into UGC Studio, AI Assistant, or Project Creation.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {AI_UGC_CONTENT_FORMATS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setSelectedFormat(fmt)}
                className={`rounded-lg px-2.5 py-1 text-[11px] border transition ${
                  selectedFormat === fmt
                    ? 'border-violet-500 bg-violet-500/20 text-violet-200'
                    : 'border-white/10 bg-[#0c0e13] text-zinc-300'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.ugc, {
                workspaceId,
                contentType: selectedFormat,
                productTitle: products[0]?.title,
              })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-medium text-white"
            >
              <Video className="w-3.5 h-3.5" />
              Create in UGC Studio
            </Link>
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.aiAssistant, {
                workspaceId,
                contentType: selectedFormat,
                task: 'hook_generation',
              })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-2 text-xs text-zinc-200"
            >
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              Generate Script in AI Assistant
            </Link>
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.newProject, {
                workspaceId,
                contentType: selectedFormat,
              })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-2 text-xs text-zinc-200"
            >
              <FolderPlus className="w-3.5 h-3.5 text-violet-400" />
              Create Project
            </Link>
            <Link
              href={buildSafeHref(VERIFIED_ROUTES.calendar, { workspaceId })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1a1b21] px-3 py-2 text-xs text-zinc-200"
            >
              <Calendar className="w-3.5 h-3.5 text-violet-400" />
              Schedule in Calendar
            </Link>
          </div>

          <div className="pt-2 border-t border-white/10 space-y-2">
            <h4 className="text-xs font-semibold text-zinc-300">
              Existing Workspace Projects ({projects.length})
            </h4>
            {projects.length === 0 ? (
              <p className="text-xs text-zinc-500">No projects found in selected workspace.</p>
            ) : (
              <div className="space-y-1.5">
                {projects.slice(0, 5).map((p) => (
                  <Link
                    key={p._id}
                    href={`${VERIFIED_ROUTES.projects}/${p._id}`}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0c0e13] px-3 py-2 text-xs text-zinc-200 hover:border-violet-500/40"
                  >
                    <span>{p.title || p.name || p._id}</span>
                    <span className="text-[11px] text-zinc-500">{p.status || 'Open →'}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Affiliate Disclosure & Compliance Checklist */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 h-fit">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Affiliate Disclosure &amp; Integrity Checklist
            </h3>
            <p className="text-[11px] text-zinc-400">
              Creator-assistance checklist (not a legal or platform compliance guarantee).
            </p>
          </div>

          <div className="space-y-2">
            {DISCLOSURE_CHECKLIST_ITEMS.map((item, idx) => {
              const checked = Boolean(checkedDisclosure[idx]);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setCheckedDisclosure((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  }
                  className="w-full text-left flex items-start gap-2 rounded-lg border border-white/10 bg-[#0c0e13] p-2.5 text-xs text-zinc-200 hover:border-violet-500/40"
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
                  )}
                  <span>{item}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 5. PERFORMANCE TAB (MANUAL TRACKING + HONEST UNAVAILABLE CHARTS)           */
/* ========================================================================== */

interface PerformanceTabViewProps {
  records: AffiliatePerformanceRecord[];
  products: AffiliateProduct[];
  incrementalSummary?: { views: number; clicks: number; conversions: number };
  onAddRecord: (rec: {
    recordDate: string;
    reportingMode: 'incremental' | 'cumulative_snapshot';
    productId?: string;
    productTitleSnapshot: string;
    affiliateSource: string;
    platform: string;
    views: number | null;
    clicks: number | null;
    conversions: number | null;
    orders: number | null;
    returnedOrders: number | null;
    commissionAmount: number | null;
    currency: string;
  }) => Promise<boolean> | boolean;
}

export function PerformanceTabView({
  records,
  products,
  incrementalSummary,
  onAddRecord,
}: PerformanceTabViewProps) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reportingMode, setReportingMode] = useState<'incremental' | 'cumulative_snapshot'>('incremental');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [productTitle, setProductTitle] = useState(products[0]?.title || '');
  const [platform, setPlatform] = useState(PUBLISHING_PLATFORMS[0]);
  const [views, setViews] = useState('');
  const [clicks, setClicks] = useState('');
  const [conversions, setConversions] = useState('');
  const [orders, setOrders] = useState('');
  const [returnedOrders, setReturnedOrders] = useState('');
  const [commission, setCommission] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [formError, setFormError] = useState<string | null>(null);

  const parseNullableInt = (val: string): number | null => {
    const t = val.trim();
    if (!t) return null;
    const n = Number.parseInt(t, 10);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const parseNullableMoney = (val: string): number | null => {
    const t = val.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  const totalViews =
    incrementalSummary?.views ??
    records.filter((r) => r.reportingMode !== 'cumulative_snapshot').reduce((s, r) => s + (r.views ?? 0), 0);
  const totalClicks =
    incrementalSummary?.clicks ??
    records.filter((r) => r.reportingMode !== 'cumulative_snapshot').reduce((s, r) => s + (r.clicks ?? 0), 0);
  const totalConversions =
    incrementalSummary?.conversions ??
    records.filter((r) => r.reportingMode !== 'cumulative_snapshot').reduce((s, r) => s + (r.conversions ?? 0), 0);
  const convRate = totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(2) : 'N/A';

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex items-start gap-2 text-xs text-violet-200">
        <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
        <span>
          <strong>Persisted to Account — Automated Network Integration Pending.</strong> Entries logged here are <strong>Manually Reported Metrics</strong> persisted to MongoDB. Only incremental entries are summed into account totals (cumulative snapshots are kept separate).
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Reported Views</div>
          <div className="text-xl font-bold text-white mt-1">{totalViews.toLocaleString()}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Reported Clicks</div>
          <div className="text-xl font-bold text-white mt-1">{totalClicks.toLocaleString()}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Reported Conversions</div>
          <div className="text-xl font-bold text-white mt-1">{totalConversions}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">Reported Conv. Rate</div>
          <div className="text-xl font-bold text-white mt-1">
            {convRate === 'N/A' ? 'N/A' : `${convRate}%`}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setFormError(null);
            const v = parseNullableInt(views);
            const c = parseNullableInt(clicks);
            const cv = parseNullableInt(conversions);
            const ord = parseNullableInt(orders);
            const ret = parseNullableInt(returnedOrders);
            if (v === null && c === null && cv === null && ord === null && ret === null) {
              setFormError('Enter at least one metric (Views, Clicks, Conversions, Orders, or Returns).');
              return;
            }
            const prod = products.find((p) => p.id === selectedProductId);
            const ok = await onAddRecord({
              recordDate: date,
              reportingMode,
              productId: prod?.id || undefined,
              productTitleSnapshot: prod?.title || productTitle.trim() || 'Manual Product Entry',
              affiliateSource: prod?.affiliateSource || 'Manual Log',
              platform,
              views: v,
              clicks: c,
              conversions: cv,
              orders: ord,
              returnedOrders: ret,
              commissionAmount: parseNullableMoney(commission),
              currency,
            });
            if (ok !== false) {
              setViews('');
              setClicks('');
              setConversions('');
              setOrders('');
              setReturnedOrders('');
              setCommission('');
            }
          }}
          className="lg:col-span-4 rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 h-fit"
        >
          <h3 className="text-sm font-semibold text-white">Log Manual Performance</h3>
          {formError && <p className="text-[11px] text-rose-300">{formError}</p>}
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
            <select
              value={reportingMode}
              onChange={(e) => setReportingMode(e.target.value as 'incremental' | 'cumulative_snapshot')}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
            >
              <option value="incremental">Incremental Entry</option>
              <option value="cumulative_snapshot">Cumulative Snapshot</option>
            </select>
          </div>
          {products.length > 0 && (
            <select
              value={selectedProductId}
              onChange={(e) => {
                setSelectedProductId(e.target.value);
                const found = products.find((p) => p.id === e.target.value);
                if (found) setProductTitle(found.title);
              }}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="">Optional: Link to saved product...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
          <input
            type="text"
            value={productTitle}
            onChange={(e) => setProductTitle(e.target.value)}
            placeholder="Product name"
            className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
            >
              {PUBLISHING_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
            >
              <option value="INR">INR</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="JPY">JPY</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              value={views}
              onChange={(e) => setViews(e.target.value)}
              placeholder="Views (optional)"
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              value={clicks}
              onChange={(e) => setClicks(e.target.value)}
              placeholder="Clicks (optional)"
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              value={conversions}
              onChange={(e) => setConversions(e.target.value)}
              placeholder="Conversions (optional)"
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              value={orders}
              onChange={(e) => setOrders(e.target.value)}
              placeholder="Orders (optional)"
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              value={returnedOrders}
              onChange={(e) => setReturnedOrders(e.target.value)}
              placeholder="Returns (optional)"
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              value={commission}
              onChange={(e) => setCommission(e.target.value)}
              placeholder="Est. Comm. (optional)"
              className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-semibold text-white"
          >
            Save Manual Log
          </button>
        </form>

        <div className="lg:col-span-8 rounded-xl border border-white/10 bg-[#121215] p-4">
          {records.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <BarChart3 className="w-7 h-7 text-zinc-500 mx-auto" />
              <p className="text-sm font-medium text-zinc-200">No historical performance logs yet</p>
              <p className="text-xs text-zinc-500">
                Log manual performance records or connect an affiliate network integration in a future phase.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-zinc-500">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 pr-3">Mode</th>
                    <th className="py-2 pr-3">Views / Clicks / Conv.</th>
                    <th className="py-2 pr-3">Reported Comm.</th>
                    <th className="py-2">Origin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {records.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2 pr-3 text-zinc-400">{r.recordDate}</td>
                      <td className="py-2 pr-3 text-white font-medium">{r.productTitleSnapshot}</td>
                      <td className="py-2 pr-3 text-zinc-400 text-[11px]">
                        {r.reportingMode === 'cumulative_snapshot' ? 'Snapshot' : 'Incremental'}
                      </td>
                      <td className="py-2 pr-3 text-zinc-300">
                        {r.views ?? '—'} / {r.clicks ?? '—'} / {r.conversions ?? '—'}
                      </td>
                      <td className="py-2 pr-3 text-zinc-200">
                        {formatMoney(r.commissionAmount, r.currency)}
                      </td>
                      <td className="py-2 text-amber-300 text-[11px]">
                        {r.dataOrigin || 'Manually Reported'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 6. COMMISSIONS TAB (ISOLATED FROM CAMPAIGN SUBMISSIONS)                    */
/* ========================================================================== */

interface CommissionsTabViewProps {
  records: AffiliateCommissionRecord[];
  products: AffiliateProduct[];
  totalsByCurrency?: Record<string, Record<string, { amount: number | null; count: number }>>;
  onAddCommission?: (rec: {
    recordDate: string;
    productId?: string;
    productTitleSnapshot: string;
    affiliateSource: string;
    commissionAmount: number;
    currency: string;
    commissionStatus: AffiliateCommissionRecord['commissionStatus'];
    paymentReceivedDate?: string | null;
    externalReference?: string;
  }) => Promise<boolean> | boolean;
  onUpdateCommissionStatus?: (
    id: string,
    status: AffiliateCommissionRecord['commissionStatus'],
    paymentReceivedDate?: string | null
  ) => Promise<void> | void;
}

export function CommissionsTabView({
  records,
  products,
  totalsByCurrency,
  onAddCommission,
  onUpdateCommissionStatus,
}: CommissionsTabViewProps) {
  const [recordDate, setRecordDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedProductId, setSelectedProductId] = useState('');
  const [productTitle, setProductTitle] = useState('');
  const [network, setNetwork] = useState(AFFILIATE_SOURCES_DIRECTORY[0].name);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [status, setStatus] = useState<AffiliateCommissionRecord['commissionStatus']>('User-Reported');
  const [paymentDate, setPaymentDate] = useState('');
  const [externalRef, setExternalRef] = useState('');
  const [commError, setCommError] = useState<string | null>(null);

  const currencyKeys = Object.keys(totalsByCurrency || {});

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-violet-200">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
          <span>
            <strong>Persisted to Account — Automated Network Integration Pending.</strong> All statuses below are <strong>User-Reported</strong> (never network-verified). Calculator estimates are never counted here, and different currencies are never summed together.
          </span>
        </div>
        <Link
          href={VERIFIED_ROUTES.earnings}
          className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white shrink-0"
        >
          Open Finance &amp; Earnings →
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#121215] p-3.5">
          <div className="text-[11px] text-zinc-400">User-Reported Entries</div>
          <div className="text-xl font-bold text-white mt-1">{records.length}</div>
        </div>
        {currencyKeys.slice(0, 3).map((cur) => {
          const map = totalsByCurrency?.[cur] || {};
          const received = map['Payment Received']?.amount ?? 0;
          const approved = map['Approved']?.amount ?? 0;
          const pending =
            (map['Pending Validation']?.amount ?? 0) + (map['Pending Payout']?.amount ?? 0);
          return (
            <div key={cur} className="rounded-xl border border-white/10 bg-[#121215] p-3.5 space-y-1">
              <div className="text-[11px] text-zinc-400">{cur} User-Reported Totals</div>
              <div className="text-xs text-emerald-300">Received: {formatMoney(received, cur)}</div>
              <div className="text-[11px] text-zinc-300">
                Approved: {formatMoney(approved, cur)} · Pending: {formatMoney(pending, cur)}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {onAddCommission && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setCommError(null);
              const numAmt = Number(amount);
              if (!amount.trim() || !Number.isFinite(numAmt) || numAmt < 0) {
                setCommError('Enter a valid non-negative commission amount.');
                return;
              }
              if (status === 'Payment Received' && !paymentDate.trim()) {
                setCommError('Payment received date is required when status is Payment Received.');
                return;
              }
              const prod = products.find((p) => p.id === selectedProductId);
              const ok = await onAddCommission({
                recordDate,
                productId: prod?.id || undefined,
                productTitleSnapshot: prod?.title || productTitle.trim() || 'Manual Commission',
                affiliateSource: network,
                commissionAmount: numAmt,
                currency,
                commissionStatus: status,
                paymentReceivedDate: status === 'Payment Received' ? paymentDate : null,
                externalReference: externalRef.trim() || undefined,
              });
              if (ok !== false) {
                setAmount('');
                setExternalRef('');
                setPaymentDate('');
              }
            }}
            className="lg:col-span-4 rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3 h-fit"
          >
            <h3 className="text-sm font-semibold text-white">Log User-Reported Commission</h3>
            {commError && <p className="text-[11px] text-rose-300">{commError}</p>}
            <input
              type="date"
              value={recordDate}
              onChange={(e) => setRecordDate(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
            {products.length > 0 && (
              <select
                value={selectedProductId}
                onChange={(e) => {
                  setSelectedProductId(e.target.value);
                  const found = products.find((p) => p.id === e.target.value);
                  if (found) setProductTitle(found.title);
                }}
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
              >
                <option value="">Optional: Link to saved product...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              value={productTitle}
              onChange={(e) => setProductTitle(e.target.value)}
              placeholder="Product title"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
            <select
              value={network}
              onChange={(e) => setNetwork(e.target.value)}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              {AFFILIATE_SOURCES_DIRECTORY.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Commission amount"
                className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-white"
              />
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="rounded-lg bg-[#1a1b21] border border-white/10 px-2.5 py-2 text-xs text-zinc-200"
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="JPY">JPY</option>
              </select>
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AffiliateCommissionRecord['commissionStatus'])}
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="User-Reported">User-Reported</option>
              <option value="Pending Validation">Pending Validation</option>
              <option value="Approved">Approved (User-Reported)</option>
              <option value="Pending Payout">Pending Payout</option>
              <option value="Payment Received">Payment Received (User-Reported)</option>
              <option value="Rejected">Rejected</option>
              <option value="Reversed">Reversed</option>
            </select>
            {status === 'Payment Received' && (
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                aria-label="Payment received date"
                className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
              />
            )}
            <input
              type="text"
              value={externalRef}
              onChange={(e) => setExternalRef(e.target.value)}
              placeholder="External order/ref ID (optional)"
              className="w-full rounded-lg bg-[#1a1b21] border border-white/10 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-semibold text-white"
            >
              Save Commission Record
            </button>
          </form>
        )}

        <div className={onAddCommission ? 'lg:col-span-8' : 'lg:col-span-12'}>
          {records.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
              <DollarSign className="w-7 h-7 text-zinc-500 mx-auto" />
              <p className="text-sm font-medium text-zinc-200">No user-reported commission records</p>
              <p className="text-xs text-zinc-500">
                Estimated commissions from the calculator are never counted here. Log user-reported commissions on the left.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#121215] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0c0e13] text-zinc-500">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Product</th>
                    <th className="py-2.5 px-4">Network</th>
                    <th className="py-2.5 px-4">Amount</th>
                    <th className="py-2.5 px-4">User-Reported Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {records.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 px-4 text-zinc-400">{c.recordDate}</td>
                      <td className="py-2.5 px-4 text-white">{c.productTitleSnapshot}</td>
                      <td className="py-2.5 px-4 text-zinc-300">{c.affiliateSource}</td>
                      <td className="py-2.5 px-4 text-zinc-200">
                        {formatMoney(c.commissionAmount, c.currency)}
                      </td>
                      <td className="py-2.5 px-4">
                        {onUpdateCommissionStatus ? (
                          <select
                            value={c.commissionStatus}
                            onChange={(e) => {
                              const next = e.target.value as AffiliateCommissionRecord['commissionStatus'];
                              const pDate =
                                next === 'Payment Received'
                                  ? new Date().toISOString().slice(0, 10)
                                  : undefined;
                              onUpdateCommissionStatus(c.id, next, pDate);
                            }}
                            className="rounded bg-[#1a1b21] border border-white/10 px-2 py-1 text-[11px] text-amber-300"
                          >
                            <option value="User-Reported">User-Reported</option>
                            <option value="Pending Validation">Pending Validation</option>
                            <option value="Approved">Approved</option>
                            <option value="Pending Payout">Pending Payout</option>
                            <option value="Payment Received">Payment Received</option>
                            <option value="Rejected">Rejected</option>
                            <option value="Reversed">Reversed</option>
                          </select>
                        ) : (
                          <span className="text-amber-300">{c.commissionStatus}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
