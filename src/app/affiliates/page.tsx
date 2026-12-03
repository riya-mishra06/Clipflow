'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Plus,
  Link2,
  Calculator,
  GitCompare,
  Layers,
  Compass,
  Bookmark,
  BookmarkCheck,
  Eye,
  ExternalLink,
  Sparkles,
  Video,
  FolderPlus,
  Globe,
  BarChart3,
  DollarSign,
  Info,
} from 'lucide-react';
import ProductFilterToolbar, {
  DEFAULT_PRODUCT_FILTERS,
  type ProductFilterState,
} from './ProductFilterToolbar';
import CommissionCalculatorModal from './CommissionCalculatorModal';
import AddProductModal from './AddProductModal';
import ProductComparisonDrawer from './ProductComparisonDrawer';
import {
  MyProductsView,
  AffiliateLinksView,
  ProgramsSourcesView,
  ContentPromotionsView,
  PerformanceTabView,
  CommissionsTabView,
} from './AffiliateWorkflowTabs';
import {
  type AffiliateTab,
  type AffiliateProduct,
  type AffiliateLinkItem,
  type AffiliateCollection,
  type AffiliatePerformanceRecord,
  type AffiliateCommissionRecord,
  type ProductWorkflowStatus,
  type WorkspaceOption,
  type ProjectOption,
  VERIFIED_ROUTES,
  SESSION_PRODUCTS_STORAGE_KEY,
  loadSessionProducts,
  saveSessionProducts,
  buildSafeHref,
  formatMoney,
} from './affiliateConstants';

export default function AffiliatesDashboardPage() {
  const [activeTab, setActiveTab] = useState<AffiliateTab>('discover');
  const [filters, setFilters] = useState<ProductFilterState>(DEFAULT_PRODUCT_FILTERS);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Workspace & Studio Projects
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [workspaceId, setWorkspaceId] = useState<string>('');
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);

  // Persisted Affiliate Data (API-backed)
  const [products, setProducts] = useState<AffiliateProduct[]>([]);
  const [productsTotal, setProductsTotal] = useState(0);
  const [savedTotal, setSavedTotal] = useState(0);
  const [links, setLinks] = useState<AffiliateLinkItem[]>([]);
  const [collections, setCollections] = useState<AffiliateCollection[]>([]);
  const [performanceRecords, setPerformanceRecords] = useState<AffiliatePerformanceRecord[]>([]);
  const [commissionRecords, setCommissionRecords] = useState<AffiliateCommissionRecord[]>([]);
  const [incrementalPerfSummary, setIncrementalPerfSummary] = useState<{
    views: number;
    clicks: number;
    conversions: number;
  }>({ views: 0, clicks: 0, conversions: 0 });
  const [commissionTotalsByCurrency, setCommissionTotalsByCurrency] = useState<
    Record<string, Record<string, { amount: number | null; count: number }>>
  >({});

  const [loadingAffiliateData, setLoadingAffiliateData] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Explicit Session Migration State
  const [sessionMigrationItems, setSessionMigrationItems] = useState<AffiliateProduct[]>([]);
  const [showMigrationPreview, setShowMigrationPreview] = useState(false);
  const [migratingSession, setMigratingSession] = useState(false);
  const [migrationReport, setMigrationReport] = useState<string | null>(null);

  // Modals & Drawers
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [calculatorProduct, setCalculatorProduct] = useState<AffiliateProduct | null>(null);
  const [compareItems, setCompareItems] = useState<AffiliateProduct[]>([]);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);

  const loadWorkspaceProjects = useCallback(async (wsId: string) => {
    setLoadingProjects(true);
    try {
      const qs = wsId ? `?workspaceId=${encodeURIComponent(wsId)}` : '';
      const res = await fetch(`/api/projects${qs}`, { cache: 'no-store' }).catch(() => null);
      if (res && res.ok) {
        const j = await res.json().catch(() => ({}));
        setProjects(Array.isArray(j.data) ? j.data : Array.isArray(j) ? j : []);
      } else {
        setProjects([]);
      }
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  const loadAffiliateData = useCallback(async (wsId: string) => {
    setLoadingAffiliateData(true);
    setApiError(null);
    const wsQs = wsId ? `&workspaceId=${encodeURIComponent(wsId)}` : '';
    const wsOnlyQs = wsId ? `?workspaceId=${encodeURIComponent(wsId)}` : '';
    try {
      const [prodRes, linkRes, colRes, recRes] = await Promise.all([
        fetch(`/api/affiliates/products?limit=50${wsQs}`, { cache: 'no-store' }),
        fetch(`/api/affiliates/links?limit=50${wsQs}`, { cache: 'no-store' }),
        fetch(`/api/affiliates/collections${wsOnlyQs}`, { cache: 'no-store' }),
        fetch(`/api/affiliates/records?limit=50${wsQs}`, { cache: 'no-store' }),
      ]);

      const firstErr = [prodRes, linkRes, colRes, recRes].find((r) => !r.ok);
      if (firstErr) {
        const j = await firstErr.json().catch(() => ({}));
        setApiError(
          firstErr.status === 401
            ? 'Please sign in to load your persisted affiliate workspace.'
            : j.error || `Failed to load affiliate data (HTTP ${firstErr.status})`
        );
        return;
      }

      const [prodJson, linkJson, colJson, recJson] = await Promise.all([
        prodRes.json(),
        linkRes.json(),
        colRes.json(),
        recRes.json(),
      ]);

      setProducts(Array.isArray(prodJson.data) ? prodJson.data : []);
      setProductsTotal(prodJson.pagination?.total ?? 0);
      setSavedTotal(prodJson.summary?.savedCount ?? 0);
      setLinks(Array.isArray(linkJson.data) ? linkJson.data : []);
      setCollections(Array.isArray(colJson.data) ? colJson.data : []);

      const allRecs = Array.isArray(recJson.data) ? recJson.data : [];
      setPerformanceRecords(allRecs.filter((r: { recordType?: string }) => r.recordType === 'performance'));
      setCommissionRecords(allRecs.filter((r: { recordType?: string }) => r.recordType === 'commission'));
      if (recJson.summary?.incrementalPerformance) {
        setIncrementalPerfSummary(recJson.summary.incrementalPerformance);
      }
      if (recJson.summary?.commissionTotalsByCurrency) {
        setCommissionTotalsByCurrency(recJson.summary.commissionTotalsByCurrency);
      }
    } catch {
      setApiError('Network error loading affiliate data.');
    } finally {
      setLoadingAffiliateData(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      setSessionMigrationItems(loadSessionProducts());
      let firstWs = '';
      try {
        const wsRes = await fetch('/api/workspaces');
        if (wsRes.ok && !cancelled) {
          const wsJson = await wsRes.json();
          const list: WorkspaceOption[] = Array.isArray(wsJson.data)
            ? wsJson.data
            : Array.isArray(wsJson)
              ? wsJson
              : [];
          setWorkspaces(list);
          firstWs = list[0]?._id || '';
          setWorkspaceId(firstWs);
        }
      } catch {
        // Optional workspace load
      }
      if (!cancelled) {
        await Promise.all([loadWorkspaceProjects(firstWs), loadAffiliateData(firstWs)]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadWorkspaceProjects, loadAffiliateData]);

  const hasPriceData = useMemo(() => products.some((p) => typeof p.price === 'number'), [products]);
  const hasCommissionRateData = useMemo(
    () => products.some((p) => typeof p.commissionPercent === 'number'),
    [products],
  );

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (filters.category !== 'All' && p.category !== filters.category) return false;
      if (filters.source !== 'All' && p.affiliateSource !== filters.source) return false;
      if (filters.commissionModel !== 'All' && p.commissionModel !== filters.commissionModel) {
        return false;
      }
      if (filters.currency !== 'All' && p.currency !== filters.currency) return false;
      if (filters.availability !== 'All' && p.availability !== filters.availability) return false;

      const hasLink = links.some((l) => l.productId === p.id && l.status === 'Active');
      if (filters.linkStatus === 'has_link' && !hasLink) return false;
      if (filters.linkStatus === 'needs_link' && hasLink) return false;

      if (filters.minPrice.trim()) {
        const min = Number(filters.minPrice);
        if (Number.isFinite(min) && (p.price ?? -1) < min) return false;
      }
      if (filters.maxPrice.trim()) {
        const max = Number(filters.maxPrice);
        if (Number.isFinite(max) && (p.price ?? Infinity) > max) return false;
      }
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase();
        const hay = [
          p.title,
          p.brand,
          p.merchant,
          p.affiliateSource,
          p.category,
          p.description,
          p.productUrl,
          ...(p.tags || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (filters.sortBy === 'price_asc') return (a.price ?? Infinity) - (b.price ?? Infinity);
      if (filters.sortBy === 'price_desc') return (b.price ?? -1) - (a.price ?? -1);
      if (filters.sortBy === 'commission_rate') {
        return (b.commissionPercent ?? -1) - (a.commissionPercent ?? -1);
      }
      const tA = new Date(a.lastUpdatedAt).getTime();
      const tB = new Date(b.lastUpdatedAt).getTime();
      return tB - tA;
    });
  }, [products, filters, links]);

  const handleToggleSave = async (productId: string) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    const nextSaved = !target.isSaved;
    const res = await fetch(`/api/affiliates/products/${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isSaved: nextSaved }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setProducts((prev) => prev.map((p) => (p.id === productId ? json.data : p)));
      setSavedTotal((prev) => Math.max(0, prev + (nextSaved ? 1 : -1)));
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to update saved state.' });
    }
  };

  const handleUpdateStatus = async (productId: string, workflowStatus: ProductWorkflowStatus) => {
    const res = await fetch(`/api/affiliates/products/${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workflowStatus }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setProducts((prev) =>
        workflowStatus === 'Archived'
          ? prev.filter((p) => p.id !== productId)
          : prev.map((p) => (p.id === productId ? json.data : p))
      );
      setActionMsg({ type: 'ok', text: `Updated status to "${workflowStatus}".` });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to update product status.' });
    }
  };

  const handleArchiveProduct = async (productId: string) => {
    const res = await fetch(`/api/affiliates/products/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setProductsTotal((prev) => Math.max(0, prev - 1));
      setActionMsg({ type: 'ok', text: 'Product archived (historical links and logs preserved).' });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to archive product.' });
    }
  };

  const handleCreateCollection = async (name: string): Promise<boolean> => {
    const res = await fetch('/api/affiliates/collections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId: workspaceId || undefined, name }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setCollections((prev) => [...prev, json.data]);
      setActionMsg({ type: 'ok', text: `Collection "${json.data.name}" created.` });
      return true;
    }
    setActionMsg({ type: 'err', text: json.error || 'Failed to create collection.' });
    return false;
  };

  const handleDeleteCollection = async (collectionId: string) => {
    const res = await fetch(`/api/affiliates/collections/${encodeURIComponent(collectionId)}`, {
      method: 'DELETE',
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setCollections((prev) => prev.filter((c) => c.id !== collectionId));
      setProducts((prev) =>
        prev.map((p) => ({
          ...p,
          collectionIds: (p.collectionIds || []).filter((cid) => cid !== collectionId),
        }))
      );
      setActionMsg({ type: 'ok', text: 'Collection removed (products preserved).' });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to delete collection.' });
    }
  };

  const handleAssignCollection = async (productId: string, collectionId: string) => {
    const res = await fetch(`/api/affiliates/products/${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collectionIds: collectionId ? [collectionId] : [] }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setProducts((prev) => prev.map((p) => (p.id === productId ? json.data : p)));
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to assign collection.' });
    }
  };

  const handleAddLink = async (payload: {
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
  }): Promise<boolean> => {
    const res = await fetch('/api/affiliates/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        productId: payload.productId || undefined,
        projectId: payload.projectId || undefined,
        workspaceId: payload.workspaceId || undefined,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      setLinks((prev) => [json.data, ...prev]);
      setActionMsg({ type: 'ok', text: 'Affiliate link saved to database.' });
      return true;
    }
    setActionMsg({ type: 'err', text: json.error || 'Failed to save affiliate link.' });
    return false;
  };

  const handleArchiveLink = async (linkId: string) => {
    const res = await fetch(`/api/affiliates/links/${encodeURIComponent(linkId)}`, {
      method: 'DELETE',
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setLinks((prev) => prev.filter((l) => l.id !== linkId));
      setActionMsg({ type: 'ok', text: 'Affiliate link archived.' });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to archive affiliate link.' });
    }
  };

  const handleAddPerfRecord = async (rec: {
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
  }): Promise<boolean> => {
    const res = await fetch('/api/affiliates/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workspaceId: workspaceId || undefined,
        recordType: 'performance',
        ...rec,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      await loadAffiliateData(workspaceId);
      setActionMsg({ type: 'ok', text: 'Performance record saved.' });
      return true;
    }
    setActionMsg({ type: 'err', text: json.error || 'Failed to save performance record.' });
    return false;
  };

  const handleAddCommissionRecord = async (rec: {
    recordDate: string;
    productId?: string;
    productTitleSnapshot: string;
    affiliateSource: string;
    commissionAmount: number;
    currency: string;
    commissionStatus: AffiliateCommissionRecord['commissionStatus'];
    paymentReceivedDate?: string | null;
    externalReference?: string;
  }): Promise<boolean> => {
    const res = await fetch('/api/affiliates/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workspaceId: workspaceId || undefined,
        recordType: 'commission',
        ...rec,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.data) {
      await loadAffiliateData(workspaceId);
      setActionMsg({ type: 'ok', text: 'User-reported commission saved.' });
      return true;
    }
    setActionMsg({ type: 'err', text: json.error || 'Failed to save commission record.' });
    return false;
  };

  const handleUpdateCommissionStatus = async (
    id: string,
    commissionStatus: AffiliateCommissionRecord['commissionStatus'],
    paymentReceivedDate?: string | null
  ) => {
    const res = await fetch(`/api/affiliates/records/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        commissionStatus,
        ...(paymentReceivedDate ? { paymentReceivedDate } : {}),
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      await loadAffiliateData(workspaceId);
      setActionMsg({ type: 'ok', text: `Commission status updated to ${commissionStatus}.` });
    } else {
      setActionMsg({ type: 'err', text: json.error || 'Failed to update commission status.' });
    }
  };

  const handleMigrateSessionProducts = async () => {
    if (sessionMigrationItems.length === 0) return;
    setMigratingSession(true);
    setMigrationReport(null);
    let imported = 0;
    let duplicates = 0;
    const failed: AffiliateProduct[] = [];

    for (const item of sessionMigrationItems) {
      const res = await fetch('/api/affiliates/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: workspaceId || undefined,
          title: item.title,
          brand: item.brand || '',
          merchant: item.merchant || '',
          category: item.category || 'Other',
          description: item.description || '',
          productUrl: item.productUrl || '',
          imageUrl: item.imageUrl || '',
          affiliateSource: item.affiliateSource || 'Manual Entry',
          price: typeof item.price === 'number' ? item.price : null,
          originalPrice: typeof item.originalPrice === 'number' ? item.originalPrice : null,
          currency: item.currency || 'INR',
          commissionModel: item.commissionModel || 'Percentage',
          commissionPercent: typeof item.commissionPercent === 'number' ? item.commissionPercent : null,
          fixedCommission: typeof item.fixedCommission === 'number' ? item.fixedCommission : null,
          workflowStatus: item.workflowStatus || 'Saved',
          priority: item.priority || 'Medium',
          tags: Array.isArray(item.tags) ? item.tags : [],
          notes: item.notes || '',
          dataOrigin: 'User-Provided',
        }),
      });
      if (res.status === 201) {
        imported += 1;
      } else if (res.status === 409) {
        duplicates += 1;
      } else {
        failed.push(item);
      }
    }

    saveSessionProducts(failed);
    setSessionMigrationItems(failed);
    if (failed.length === 0 && typeof window !== 'undefined') {
      window.sessionStorage.removeItem(SESSION_PRODUCTS_STORAGE_KEY);
    }
    setMigrationReport(
      `Migration complete: ${imported} imported, ${duplicates} skipped (duplicates), ${failed.length} failed.`
    );
    setMigratingSession(false);
    await loadAffiliateData(workspaceId);
  };

  const handleAddToCompare = (product: AffiliateProduct) => {
    const nextCount = compareItems.some((c) => c.id === product.id)
      ? compareItems.length
      : Math.min(4, compareItems.length + 1);
    setCompareItems((prev) => {
      if (prev.some((c) => c.id === product.id)) return prev;
      if (prev.length >= 4) return [...prev.slice(1), product];
      return [...prev, product];
    });
    if (nextCount >= 2) {
      setShowCompareDrawer(true);
    }
  };

  const totalReportedConversions = incrementalPerfSummary.conversions;

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      {/* Header */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Affiliates</h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Discover products, create promotional content and earn commissions.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workspaces.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#121215] px-3 py-1.5">
              <Layers className="w-3.5 h-3.5 text-violet-400" />
              <select
                aria-label="Workspace context"
                value={workspaceId}
                onChange={(e) => {
                  const next = e.target.value;
                  setWorkspaceId(next);
                  Promise.resolve().then(() =>
                    Promise.all([loadWorkspaceProjects(next), loadAffiliateData(next)])
                  );
                }}
                className="bg-transparent text-xs text-zinc-200 focus:outline-none"
              >
                {workspaces.map((ws) => (
                  <option key={ws._id} value={ws._id} className="bg-[#121215]">
                    {ws.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className="rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            Discover Products
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-semibold text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Product
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('links')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <Link2 className="w-3.5 h-3.5 text-violet-400" />
            Add Affiliate Link
          </button>

          <Link
            href={VERIFIED_ROUTES.affiliatesSources}
            className="rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            Manage Sources
          </Link>

          <button
            type="button"
            onClick={() => {
              setCalculatorProduct(null);
              setShowCalculator(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <Calculator className="w-3.5 h-3.5 text-violet-400" />
            Commission Calculator
          </button>

          <button
            type="button"
            onClick={() => setShowCompareDrawer(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <GitCompare className="w-3.5 h-3.5 text-violet-400" />
            Compare ({compareItems.length})
          </button>
        </div>
      </header>

      {/* API Error / Action Feedback / Session Migration Banners */}
      {apiError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-200">
          <span>{apiError}</span>
          <button
            type="button"
            onClick={() => loadAffiliateData(workspaceId)}
            className="rounded-lg border border-rose-400/40 px-3 py-1 font-medium hover:bg-rose-500/20"
          >
            Retry
          </button>
        </div>
      )}

      {actionMsg && (
        <div
          className={`rounded-xl border p-3 text-xs flex items-center justify-between gap-2 ${
            actionMsg.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          <span>{actionMsg.text}</span>
          <button type="button" onClick={() => setActionMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {sessionMigrationItems.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2 text-xs text-amber-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Session Products Detected ({sessionMigrationItems.length}):</strong> You have unsaved session products from before persistence was enabled.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMigrationPreview((p) => !p)}
                className="rounded-lg border border-amber-400/40 px-2.5 py-1 text-[11px] hover:bg-amber-500/20"
              >
                {showMigrationPreview ? 'Hide Preview' : 'Preview'}
              </button>
              <button
                type="button"
                disabled={migratingSession}
                onClick={handleMigrateSessionProducts}
                className="rounded-lg bg-amber-600 hover:bg-amber-500 px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-60"
              >
                {migratingSession ? 'Migrating...' : 'Migrate to Account'}
              </button>
            </div>
          </div>
          {showMigrationPreview && (
            <ul className="list-disc pl-5 text-[11px] text-amber-100/90 space-y-0.5">
              {sessionMigrationItems.map((item) => (
                <li key={item.id}>
                  {item.title} ({item.affiliateSource}) {item.productUrl ? `· ${item.productUrl}` : ''}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {migrationReport && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          {migrationReport}
        </div>
      )}

      {/* 6 Clickable Overview KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('discover')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Available Products</div>
          <div className="text-xl font-bold text-white mt-1">
            {loadingAffiliateData ? '—' : productsTotal}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Persisted catalog</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('my_products')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Saved Products</div>
          <div className="text-xl font-bold text-white mt-1">
            {loadingAffiliateData ? '—' : savedTotal}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Account shortlist</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('links')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Active Affiliate Links</div>
          <div className="text-xl font-bold text-white mt-1">
            {links.filter((l) => l.status === 'Active').length}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">Official portal links</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('content')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Workspace Projects</div>
          <div className="text-xl font-bold text-white mt-1">
            {loadingProjects ? '—' : projects.length}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">From /api/projects</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('performance')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Reported Conversions</div>
          <div className="text-xl font-bold text-white mt-1">{totalReportedConversions}</div>
          <div className="text-[10px] text-zinc-500 mt-1">Manually logged</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('commissions')}
          className="text-left rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/50 p-3.5 transition"
        >
          <div className="text-[11px] text-zinc-400">Approved Commissions</div>
          <div className="text-xl font-bold text-zinc-400 mt-1">Unavailable</div>
          <div className="text-[10px] text-amber-300/80 mt-1">Network sync pending</div>
        </button>
      </section>

      {/* 7 Internal Tabs */}
      <nav className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {(
          [
            { id: 'discover', label: 'Discover Products', icon: Compass },
            { id: 'my_products', label: 'My Products', icon: Bookmark },
            { id: 'links', label: 'Affiliate Links', icon: Link2 },
            { id: 'sources', label: 'Programs & Sources', icon: Globe },
            { id: 'content', label: 'Content & Promotions', icon: Video },
            { id: 'performance', label: 'Performance', icon: BarChart3 },
            { id: 'commissions', label: 'Commissions', icon: DollarSign },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition ${
                active
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#121215] text-zinc-300 border border-white/10 hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: DISCOVER PRODUCTS */}
      {activeTab === 'discover' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex items-start gap-2 text-xs text-violet-200">
            <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
            <span>
              <strong>Persisted to Account — Automated Network Integration Pending.</strong> Automated affiliate network product feeds are not yet connected. Add products manually or via URL inspection to research, estimate commissions, and launch AI UGC videos.
            </span>
          </div>

          <ProductFilterToolbar
            filters={filters}
            onChange={setFilters}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            hasPriceData={hasPriceData}
            hasCommissionRateData={hasCommissionRateData}
            totalMatching={filteredProducts.length}
          />

          {filteredProducts.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-3">
              <ShoppingBag className="w-8 h-8 text-zinc-500 mx-auto" />
              <p className="text-sm font-medium text-zinc-200">No affiliate products added yet</p>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Add a product manually (e.g., from Amazon Associates, Wishlink, Cuelinks, Myntra partners, or SaaS programs) to estimate commissions and build promotional content.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white"
                >
                  + Add Product
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('sources')}
                  className="rounded-lg border border-white/15 bg-[#1a1b21] px-4 py-2 text-xs text-zinc-200"
                >
                  Browse Affiliate Sources
                </button>
              </div>
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                  : 'space-y-3'
              }
            >
              {filteredProducts.map((prod) => {
                const isSaved = Boolean(prod.isSaved);
                const isCompared = compareItems.some((c) => c.id === prod.id);
                const prodLink = links.find((l) => l.productId === prod.id && l.status === 'Active');

                return (
                  <div
                    key={prod.id}
                    className={`rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/40 transition p-4 flex ${
                      viewMode === 'list'
                        ? 'flex-col lg:flex-row lg:items-center justify-between gap-4'
                        : 'flex-col justify-between gap-3'
                    }`}
                  >
                    <div className="space-y-2.5 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
                            {prod.dataOrigin || prod.verificationLabel || 'User-Provided'}
                          </span>
                          <span className="text-[11px] text-zinc-400">{prod.affiliateSource}</span>
                        </div>

                        <button
                          type="button"
                          aria-label="Save product"
                          onClick={() => handleToggleSave(prod.id)}
                          className="p-1.5 rounded-lg border border-white/10 bg-[#0c0e13] text-zinc-400 hover:text-white"
                        >
                          {isSaved ? (
                            <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Bookmark className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div>
                        <Link
                          href={`/affiliates/${prod.id}`}
                          className="text-sm font-semibold text-white hover:text-violet-300 block"
                        >
                          {prod.title}
                        </Link>
                        <p className="text-xs text-zinc-400">
                          {prod.brand} · {prod.merchant} · {prod.category}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[11px]">
                        <div className="rounded bg-[#0c0e13] px-2 py-1.5">
                          <span className="text-zinc-500 block text-[10px]">Price</span>
                          <span className="text-zinc-200 font-medium">
                            {formatMoney(prod.price, prod.currency)}
                          </span>
                        </div>
                        <div className="rounded bg-[#0c0e13] px-2 py-1.5">
                          <span className="text-zinc-500 block text-[10px]">Commission</span>
                          <span className="text-emerald-300 font-medium">
                            {prod.commissionPercent != null
                              ? `${prod.commissionPercent}%`
                              : prod.fixedCommission != null
                                ? formatMoney(prod.fixedCommission, prod.currency)
                                : 'N/A'}
                          </span>
                        </div>
                        <div className="rounded bg-[#0c0e13] px-2 py-1.5">
                          <span className="text-zinc-500 block text-[10px]">Link</span>
                          <span className="text-zinc-300 font-medium">
                            {prodLink ? 'Linked' : 'Needed'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                      <Link
                        href={`/affiliates/${prod.id}`}
                        className="inline-flex items-center gap-1 rounded-md bg-violet-600 hover:bg-violet-500 px-2.5 py-1 text-[11px] font-medium text-white"
                      >
                        <Eye className="w-3 h-3" />
                        Details
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setCalculatorProduct(prod);
                          setShowCalculator(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200"
                      >
                        <Calculator className="w-3 h-3" />
                        Estimate
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAddToCompare(prod)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] ${
                          isCompared
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                            : 'border-white/10 bg-[#0c0e13] text-zinc-300'
                        }`}
                      >
                        <GitCompare className="w-3 h-3" />
                        Compare
                      </button>

                      <Link
                        href={buildSafeHref(VERIFIED_ROUTES.ugc, {
                          productId: prod.id,
                          productTitle: prod.title,
                          workspaceId,
                        })}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2.5 py-1 text-[11px] text-zinc-200"
                      >
                        <Video className="w-3 h-3 text-violet-400" />
                        UGC
                      </Link>

                      <Link
                        href={buildSafeHref(VERIFIED_ROUTES.newProject, {
                          productId: prod.id,
                          workspaceId,
                        })}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 px-2.5 py-1 text-[11px] text-zinc-200"
                      >
                        <FolderPlus className="w-3 h-3 text-violet-400" />
                        Project
                      </Link>

                      <Link
                        href={buildSafeHref(VERIFIED_ROUTES.aiAssistant, {
                          productId: prod.id,
                          workspaceId,
                          task: 'hook_generation',
                        })}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2 py-1 text-[11px] text-violet-300"
                        title="Research with AI"
                      >
                        <Sparkles className="w-3 h-3" />
                      </Link>

                      {prod.productUrl && (
                        <a
                          href={prod.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2 py-1 text-[11px] text-zinc-300"
                          title="Open original merchant URL"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'my_products' && (
        <MyProductsView
          products={products}
          collections={collections}
          workspaceId={workspaceId}
          onUpdateStatus={handleUpdateStatus}
          onCreateCollection={handleCreateCollection}
          onDeleteCollection={handleDeleteCollection}
          onAssignCollection={handleAssignCollection}
          onRemoveProduct={handleArchiveProduct}
          onOpenAddProduct={() => setShowAddModal(true)}
        />
      )}

      {activeTab === 'links' && (
        <AffiliateLinksView
          links={links}
          products={products}
          projects={projects}
          workspaceId={workspaceId}
          onAddLink={handleAddLink}
          onArchiveLink={handleArchiveLink}
        />
      )}

      {activeTab === 'sources' && (
        <ProgramsSourcesView
          onOpenAddProduct={() => setShowAddModal(true)}
          onOpenAddLink={() => setActiveTab('links')}
        />
      )}

      {activeTab === 'content' && (
        <ContentPromotionsView
          products={products}
          projects={projects}
          workspaceId={workspaceId}
        />
      )}

      {activeTab === 'performance' && (
        <PerformanceTabView
          records={performanceRecords}
          products={products}
          incrementalSummary={incrementalPerfSummary}
          onAddRecord={handleAddPerfRecord}
        />
      )}

      {activeTab === 'commissions' && (
        <CommissionsTabView
          records={commissionRecords}
          products={products}
          totalsByCurrency={commissionTotalsByCurrency}
          onAddCommission={handleAddCommissionRecord}
          onUpdateCommissionStatus={handleUpdateCommissionStatus}
        />
      )}

      {/* Modals & Drawers */}
      <AddProductModal
        open={showAddModal}
        workspaceId={workspaceId}
        onClose={() => setShowAddModal(false)}
        onCreated={(prod, createdLink) => {
          setProducts((prev) => [prod, ...prev]);
          setProductsTotal((prev) => prev + 1);
          if (prod.isSaved) setSavedTotal((prev) => prev + 1);
          if (createdLink) {
            setLinks((prev) => [createdLink, ...prev]);
          }
          setActionMsg({
            type: 'ok',
            text: createdLink
              ? `Saved product "${prod.title}" and attached affiliate link.`
              : `Saved product "${prod.title}" to your account.`,
          });
        }}
      />

      <ProductComparisonDrawer
        open={showCompareDrawer}
        items={compareItems}
        workspaceId={workspaceId}
        onClose={() => setShowCompareDrawer(false)}
        onRemoveItem={(id) => setCompareItems((prev) => prev.filter((i) => i.id !== id))}
        onClearAll={() => setCompareItems([])}
        onOpenCalculator={(p) => {
          setShowCompareDrawer(false);
          setCalculatorProduct(p);
          setShowCalculator(true);
        }}
      />

      <CommissionCalculatorModal
        open={showCalculator}
        product={calculatorProduct}
        onClose={() => setShowCalculator(false)}
      />
    </div>
  );
}
