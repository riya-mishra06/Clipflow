'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Music,
  Hash,
  Users,
  ShoppingBag,
  Bookmark,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  Trash2,
  Eye,
  Info,
  FolderPlus,
} from 'lucide-react';
import {
  type TrendResearchItem,
  type CampaignRecord,
  type UgcRecord,
  PRODUCT_CATEGORIES,
  VERIFIED_ROUTES,
  buildContextHref,
  formatCompactNumber,
} from './trendConstants';

interface SubTabsProps {
  activeSubTab: 'audio_hashtags' | 'creators' | 'products' | 'saved';
  items: TrendResearchItem[];
  savedItems: TrendResearchItem[];
  watchlistCreators: string[];
  campaigns: CampaignRecord[];
  ugcProjects: UgcRecord[];
  workspaceId: string;
  onSelectDetail: (item: TrendResearchItem) => void;
  onToggleWatchlistCreator: (creatorName: string) => void;
  onRemoveSavedItem: (id: string) => void;
  onOpenAddModal: () => void;
  onOpenCompare: (items: TrendResearchItem[]) => void;
}

export default function TrendSubTabs({
  activeSubTab,
  items,
  savedItems,
  watchlistCreators,
  campaigns,
  ugcProjects,
  workspaceId,
  onSelectDetail,
  onToggleWatchlistCreator,
  onRemoveSavedItem,
  onOpenAddModal,
  onOpenCompare,
}: SubTabsProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedProductCategory, setSelectedProductCategory] = useState('All Categories');
  const [savedFilterType, setSavedFilterType] = useState<'all' | TrendResearchItem['itemType']>('all');

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1800);
    } catch {
      // Clipboard may be restricted
    }
  };

  const audioItems = useMemo(
    () => items.filter((i) => i.itemType === 'audio' || Boolean(i.audioName)),
    [items],
  );

  const hashtagRows = useMemo(() => {
    const map = new Map<string, { tag: string; platform: string; niche: string; count: number }>();
    items.forEach((item) => {
      const allTags = [...(item.hashtags || []), ...(item.tags || []).filter((t) => t.startsWith('#'))];
      allTags.forEach((raw) => {
        const tag = raw.startsWith('#') ? raw : `#${raw}`;
        const existing = map.get(tag.toLowerCase());
        if (existing) {
          existing.count += 1;
        } else {
          map.set(tag.toLowerCase(), {
            tag,
            platform: item.platform,
            niche: item.niche,
            count: 1,
          });
        }
      });
    });
    return Array.from(map.values());
  }, [items]);

  const creatorProfiles = useMemo(() => {
    const map = new Map<
      string,
      { name: string; platform: string; niche: string; items: TrendResearchItem[] }
    >();
    items.forEach((item) => {
      if (!item.creatorName) return;
      const key = item.creatorName.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(key, {
          name: item.creatorName,
          platform: item.platform,
          niche: item.niche,
          items: [item],
        });
      }
    });
    return Array.from(map.values());
  }, [items]);

  const productItems = useMemo(
    () => items.filter((i) => i.itemType === 'product'),
    [items],
  );

  if (activeSubTab === 'audio_hashtags') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Audio Section */}
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Music className="w-4 h-4 text-violet-400" />
              Audio & Sounds ({audioItems.length})
            </h3>
            <Link
              href={buildContextHref(VERIFIED_ROUTES.audio, { workspaceId })}
              className="text-xs text-violet-300 hover:text-violet-200"
            >
              Open Audio Studio →
            </Link>
          </div>

          {audioItems.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-6 text-center space-y-2">
              <p className="text-xs text-zinc-300 font-medium">No audio trends logged yet</p>
              <p className="text-[11px] text-zinc-500">
                Add an audio trend manually or save references with audio notes. Restricted platform audio is never downloaded automatically.
              </p>
              <button
                type="button"
                onClick={onOpenAddModal}
                className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white"
              >
                Add Audio Manually
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {audioItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-white/10 bg-[#0c0e13] p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {item.audioName || item.title}
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {item.platform} · {item.verificationStatus}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectDetail(item)}
                      className="rounded-md border border-white/10 px-2 py-1 text-[11px] text-zinc-200 hover:bg-white/10"
                    >
                      Details
                    </button>
                    <Link
                      href={buildContextHref(VERIFIED_ROUTES.audio, {
                        workspaceId,
                        audio: item.audioName || item.title,
                      })}
                      className="rounded-md bg-violet-600/80 hover:bg-violet-500 px-2 py-1 text-[11px] text-white"
                    >
                      Use Audio
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Hashtags Section */}
        <div className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Hash className="w-4 h-4 text-violet-400" />
              Hashtag Research ({hashtagRows.length})
            </h3>
            {hashtagRows.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    'all-tags',
                    hashtagRows.map((h) => h.tag).join(' '),
                  )
                }
                className="inline-flex items-center gap-1 text-xs text-violet-300 hover:text-violet-200"
              >
                {copiedKey === 'all-tags' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                Copy All
              </button>
            )}
          </div>

          {hashtagRows.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#0c0e13] p-6 text-center space-y-2">
              <p className="text-xs text-zinc-300 font-medium">No hashtags recorded yet</p>
              <p className="text-[11px] text-zinc-500">
                Tags starting with # from saved references or manually added trends will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-zinc-500">
                    <th className="py-2 pr-3 font-medium">Hashtag</th>
                    <th className="py-2 pr-3 font-medium">Platform</th>
                    <th className="py-2 pr-3 font-medium">Mentions</th>
                    <th className="py-2 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {hashtagRows.map((row) => (
                    <tr key={row.tag}>
                      <td className="py-2 pr-3 font-medium text-violet-300">{row.tag}</td>
                      <td className="py-2 pr-3 text-zinc-400">{row.platform}</td>
                      <td className="py-2 pr-3 text-zinc-300">{row.count}</td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleCopy(row.tag, row.tag)}
                          className="text-[11px] text-zinc-300 hover:text-white"
                        >
                          {copiedKey === row.tag ? 'Copied' : 'Copy'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeSubTab === 'creators') {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2 text-xs text-amber-200">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Creator Watchlist (Frontend Session):</strong> Tracked creators are managed as a manual research watchlist. Automated competitor monitoring is pending future backend integration.
          </span>
        </div>

        {creatorProfiles.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
            <Users className="w-7 h-7 text-zinc-500 mx-auto" />
            <p className="text-sm font-medium text-zinc-200">No tracked creators yet</p>
            <p className="text-xs text-zinc-500">
              Add a creator manually or save references with creator attribution to research them here.
            </p>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="mt-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-3.5 py-2 text-xs font-medium text-white"
            >
              Add Creator Manually
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {creatorProfiles.map((c) => {
              const isWatched = watchlistCreators.includes(c.name);
              return (
                <div
                  key={c.name}
                  className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-white">{c.name}</h4>
                      <p className="text-xs text-zinc-400">
                        {c.platform} · {c.niche}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleWatchlistCreator(c.name)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border transition ${
                        isWatched
                          ? 'border-violet-500 bg-violet-500/20 text-violet-200'
                          : 'border-white/15 bg-[#1a1b21] text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {isWatched ? 'In Watchlist' : 'Watchlist'}
                    </button>
                  </div>

                  <p className="text-xs text-zinc-400">
                    {c.items.length} saved {c.items.length === 1 ? 'item' : 'items'} in research
                  </p>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => onSelectDetail(c.items[0])}
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200 hover:border-violet-500/40"
                    >
                      <Eye className="w-3 h-3" />
                      Inspect Latest
                    </button>
                    <Link
                      href={buildContextHref(VERIFIED_ROUTES.aiAssistant, {
                        workspaceId,
                        trendTitle: `Creator analysis: ${c.name}`,
                      })}
                      className="inline-flex items-center gap-1 rounded-md bg-violet-600/80 hover:bg-violet-500 px-2.5 py-1 text-[11px] text-white"
                    >
                      <Sparkles className="w-3 h-3" />
                      Analyze with AI
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (activeSubTab === 'products') {
    return (
      <div className="space-y-5">
        {/* Category Filter */}
        <div className="flex flex-wrap gap-1.5">
          {PRODUCT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedProductCategory(cat)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                selectedProductCategory === cat
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#121215] text-zinc-300 border border-white/10 hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Manual Product Trends */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Product Research Items ({productItems.length})
            </h3>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="rounded-lg border border-white/15 bg-[#121215] hover:bg-white/10 px-3 py-1.5 text-xs text-zinc-200"
            >
              + Add Product Manually
            </button>
          </div>

          {productItems.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#121215] p-6 text-center space-y-1.5">
              <ShoppingBag className="w-6 h-6 text-zinc-500 mx-auto" />
              <p className="text-xs font-medium text-zinc-200">No product trends logged</p>
              <p className="text-[11px] text-zinc-500">
                Automated product trend scraping is not enabled. Add product links manually or explore existing UGC Projects & Open Campaigns below.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {productItems.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-3"
                >
                  <div>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                      {p.verificationStatus}
                    </span>
                    <h4 className="text-sm font-semibold text-white mt-1.5">{p.title}</h4>
                    <p className="text-xs text-zinc-400">{p.platform} · {p.niche}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => onSelectDetail(p)}
                      className="rounded-md border border-white/10 px-2.5 py-1 text-[11px] text-zinc-200"
                    >
                      View Details
                    </button>
                    <Link
                      href={buildContextHref(VERIFIED_ROUTES.ugc, {
                        workspaceId,
                        trendTitle: p.title,
                      })}
                      className="rounded-md bg-violet-600 px-2.5 py-1 text-[11px] text-white"
                    >
                      Create UGC Project
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Existing Open Brand Campaigns (Distinct Classification) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Open Brand Campaigns ({campaigns.length})
              </h3>
              <p className="text-[11px] text-zinc-500">
                Existing studio campaigns from /api/campaigns (not classified as viral trends without evidence).
              </p>
            </div>
            <Link href={VERIFIED_ROUTES.campaigns} className="text-xs text-violet-300">
              All Campaigns →
            </Link>
          </div>

          {campaigns.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#121215] p-5 text-xs text-zinc-400">
              No open brand campaigns returned.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {campaigns.slice(0, 6).map((c) => (
                <div
                  key={c._id}
                  className="rounded-xl border border-white/10 bg-[#121215] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                      Open Campaign
                    </span>
                    <span className="text-[11px] text-zinc-400">{c.brand}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-white">{c.title}</h4>
                  <p className="text-xs text-zinc-400">
                    {c.payoutModel || 'Campaign'} · {c.estPool || 'Pool N/A'}
                  </p>
                  <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                    <Link
                      href={`${VERIFIED_ROUTES.campaigns}/${c._id}`}
                      className="rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200 hover:border-violet-500/40"
                    >
                      Open Campaign
                    </Link>
                    <Link
                      href={buildContextHref(VERIFIED_ROUTES.aiAssistant, {
                        workspaceId,
                        trendTitle: `${c.brand} - ${c.title}`,
                      })}
                      className="rounded-md bg-violet-600/80 px-2.5 py-1 text-[11px] text-white"
                    >
                      UGC Script Idea
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Existing UGC Products (Distinct Classification) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Workspace UGC Products ({ugcProjects.length})
              </h3>
              <p className="text-[11px] text-zinc-500">
                Existing UGC studio records from /api/ugc. Affiliate discovery (/affiliates) is currently unavailable.
              </p>
            </div>
            <Link href={VERIFIED_ROUTES.ugc} className="text-xs text-violet-300">
              Open UGC Studio →
            </Link>
          </div>

          {ugcProjects.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#121215] p-5 text-xs text-zinc-400">
              No UGC product records found for this workspace.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {ugcProjects.slice(0, 6).map((u) => (
                <Link
                  key={u._id}
                  href={`${VERIFIED_ROUTES.ugc}/${u._id}`}
                  className="rounded-xl border border-white/10 bg-[#121215] hover:border-violet-500/40 p-4 transition block"
                >
                  <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                    UGC Project
                  </span>
                  <h4 className="text-sm font-semibold text-white mt-1.5">
                    {u.productName || u.title || 'UGC Product'}
                  </h4>
                  <p className="text-xs text-zinc-400 mt-0.5">{u.brand || u.category || 'Workspace UGC'}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // activeSubTab === 'saved'
  const filteredSaved = savedItems.filter(
    (s) => savedFilterType === 'all' || s.itemType === savedFilterType,
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-violet-200">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
          <span>
            <strong>Session Saved Trends vs Reference Library:</strong> Items saved here are session-scoped unless explicitly persisted to your Reference Library.
          </span>
        </div>
        <Link
          href={VERIFIED_ROUTES.references}
          className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white shrink-0"
        >
          Open Reference Library →
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'video', 'topic', 'audio', 'hashtag', 'creator', 'product'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSavedFilterType(t)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                savedFilterType === t
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#121215] text-zinc-300 border border-white/10 hover:bg-white/10'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {filteredSaved.length >= 2 && (
          <button
            type="button"
            onClick={() => onOpenCompare(filteredSaved.slice(0, 4))}
            className="rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-200"
          >
            Compare Saved ({Math.min(filteredSaved.length, 4)})
          </button>
        )}
      </div>

      {filteredSaved.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121215] p-10 text-center space-y-2">
          <Bookmark className="w-7 h-7 text-zinc-500 mx-auto" />
          <p className="text-sm font-medium text-zinc-200">No saved trends in this filter</p>
          <p className="text-xs text-zinc-500">
            Save items from Trending Videos, Discover, or Add Trend Manually.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSaved.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-white/10 bg-[#121215] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                    {item.verificationStatus}
                  </span>
                  <button
                    type="button"
                    aria-label="Remove saved trend"
                    onClick={() => onRemoveSavedItem(item.id)}
                    className="text-zinc-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                <p className="text-xs text-zinc-400">
                  {item.platform} · {item.niche} · Views: {formatCompactNumber(item.views)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => onSelectDetail(item)}
                  className="rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200"
                >
                  Inspect
                </button>
                {item.sourceUrl && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0c0e13] px-2.5 py-1 text-[11px] text-zinc-200"
                  >
                    Source <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                <Link
                  href={buildContextHref(VERIFIED_ROUTES.newProject, {
                    workspaceId,
                    title: item.title,
                    sourceUrl: item.sourceUrl,
                  })}
                  className="inline-flex items-center gap-1 rounded-md bg-violet-600/80 px-2.5 py-1 text-[11px] text-white"
                >
                  <FolderPlus className="w-3 h-3" />
                  Project
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
