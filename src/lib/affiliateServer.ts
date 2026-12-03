import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { User } from '@/models/User';
import { Workspace } from '@/models/Workspace';
import { Project } from '@/models/Project';
import { AffiliateItem, type IAffiliateItem } from '@/models/AffiliateItem';
import { AffiliateLink, type IAffiliateLink } from '@/models/AffiliateLink';
import { AffiliateCollection, type IAffiliateCollection } from '@/models/AffiliateCollection';
import { type IAffiliateActivityLog } from '@/models/AffiliateActivityLog';
import { minorToDecimal } from '@/lib/affiliateValidation';

export type AuthContext =
  | { ok: true; userId: string; userObjectId: mongoose.Types.ObjectId }
  | { ok: false; response: NextResponse };

export async function requireAffiliateAuth(): Promise<AuthContext> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
  await connectDB();
  const exists = await User.exists({ _id: user.userId });
  if (!exists) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Authenticated user not found' }, { status: 401 }),
    };
  }
  return {
    ok: true,
    userId: user.userId,
    userObjectId: new mongoose.Types.ObjectId(user.userId),
  };
}

export function isDuplicateKeyError(err: unknown): boolean {
  return Boolean(
    err &&
      typeof err === 'object' &&
      'code' in err &&
      (err as { code?: number }).code === 11000
  );
}

export function toOptionalObjectId(val?: string | null): mongoose.Types.ObjectId | null {
  if (!val || !val.trim()) return null;
  return new mongoose.Types.ObjectId(val.trim());
}

export async function verifyOwnedWorkspace(
  userId: string,
  workspaceId?: string | null
): Promise<{ ok: true; workspaceObjectId: mongoose.Types.ObjectId | null } | { ok: false; response: NextResponse }> {
  if (!workspaceId || !workspaceId.trim()) {
    return { ok: true, workspaceObjectId: null };
  }
  if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 }),
    };
  }
  const owned = await Workspace.exists({ _id: workspaceId, ownerId: String(userId) });
  if (!owned) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Workspace not found or unauthorized' }, { status: 403 }),
    };
  }
  return { ok: true, workspaceObjectId: new mongoose.Types.ObjectId(workspaceId) };
}

export async function verifyOwnedCollections(
  userId: string,
  workspaceObjectId: mongoose.Types.ObjectId | null,
  collectionIds: string[]
): Promise<{ ok: true; objectIds: mongoose.Types.ObjectId[] } | { ok: false; response: NextResponse }> {
  const uniqueIds = Array.from(new Set(collectionIds.filter(Boolean)));
  if (uniqueIds.length === 0) return { ok: true, objectIds: [] };

  const docs = await AffiliateCollection.find({
    _id: { $in: uniqueIds },
    userId,
  })
    .select('_id workspaceId')
    .lean();

  if (docs.length !== uniqueIds.length) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'One or more collections not found or unauthorized' },
        { status: 403 }
      ),
    };
  }

  if (workspaceObjectId) {
    const incompatible = docs.some(
      (d) => d.workspaceId && String(d.workspaceId) !== String(workspaceObjectId)
    );
    if (incompatible) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Collection workspace does not match product workspace' },
          { status: 400 }
        ),
      };
    }
  }

  return { ok: true, objectIds: uniqueIds.map((id) => new mongoose.Types.ObjectId(id)) };
}

export async function verifyOwnedProject(
  userId: string,
  workspaceObjectId: mongoose.Types.ObjectId | null,
  projectId?: string | null
): Promise<{ ok: true; projectObjectId: mongoose.Types.ObjectId | null } | { ok: false; response: NextResponse }> {
  if (!projectId || !projectId.trim()) return { ok: true, projectObjectId: null };
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Invalid projectId' }, { status: 400 }),
    };
  }
  const proj = await Project.findOne({
    _id: projectId,
    $or: [{ ownerId: userId }, { ownerId: String(userId) }],
  })
    .select('_id workspaceId')
    .lean();

  if (!proj) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Project not found or unauthorized' }, { status: 403 }),
    };
  }
  if (workspaceObjectId && proj.workspaceId && String(proj.workspaceId) !== String(workspaceObjectId)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Project workspace does not match link workspace' },
        { status: 400 }
      ),
    };
  }
  return { ok: true, projectObjectId: new mongoose.Types.ObjectId(projectId) };
}

export async function verifyOwnedProductAndLink(
  userId: string,
  workspaceObjectId: mongoose.Types.ObjectId | null,
  productId?: string | null,
  linkId?: string | null
): Promise<
  | {
      ok: true;
      product: IAffiliateItem | null;
      link: IAffiliateLink | null;
    }
  | { ok: false; response: NextResponse }
> {
  let product: IAffiliateItem | null = null;
  let link: IAffiliateLink | null = null;

  if (productId && productId.trim()) {
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return {
        ok: false,
        response: NextResponse.json({ error: 'Invalid productId' }, { status: 400 }),
      };
    }
    product = await AffiliateItem.findOne({ _id: productId, userId });
    if (!product) {
      return {
        ok: false,
        response: NextResponse.json({ error: 'Product not found or unauthorized' }, { status: 403 }),
      };
    }
    if (
      workspaceObjectId &&
      product.workspaceId &&
      String(product.workspaceId) !== String(workspaceObjectId)
    ) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Product workspace does not match record workspace' },
          { status: 400 }
        ),
      };
    }
  }

  if (linkId && linkId.trim()) {
    if (!mongoose.Types.ObjectId.isValid(linkId)) {
      return {
        ok: false,
        response: NextResponse.json({ error: 'Invalid linkId' }, { status: 400 }),
      };
    }
    link = await AffiliateLink.findOne({ _id: linkId, userId });
    if (!link) {
      return {
        ok: false,
        response: NextResponse.json({ error: 'Affiliate link not found or unauthorized' }, { status: 403 }),
      };
    }
    if (
      workspaceObjectId &&
      link.workspaceId &&
      String(link.workspaceId) !== String(workspaceObjectId)
    ) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Link workspace does not match record workspace' },
          { status: 400 }
        ),
      };
    }
    if (product && link.productId && String(link.productId) !== String(product._id)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Affiliate link does not belong to the specified product' },
          { status: 400 }
        ),
      };
    }
  }

  return { ok: true, product, link };
}

export function serializeProduct(doc: IAffiliateItem | (Record<string, unknown> & { _id: unknown })) {
  const d = doc as unknown as IAffiliateItem;
  return {
    id: String(d._id),
    workspaceId: d.workspaceId ? String(d.workspaceId) : '',
    title: d.title,
    brand: d.brand || '',
    merchant: d.merchant || '',
    category: d.category,
    description: d.description || '',
    productUrl: d.productUrl || '',
    imageUrl: d.imageUrl || '',
    affiliateSource: d.affiliateSource,
    affiliateProgram: d.affiliateProgram || '',
    price: minorToDecimal(d.priceMinor, d.currency),
    originalPrice: minorToDecimal(d.originalPriceMinor, d.currency),
    currency: d.currency,
    commissionModel: d.commissionModel,
    commissionPercent: d.commissionPercent ?? null,
    fixedCommission: minorToDecimal(d.fixedCommissionMinor, d.commissionCurrency || d.currency),
    commissionCurrency: d.commissionCurrency || d.currency,
    attributionDays: d.attributionDays ?? null,
    availability: d.availability,
    offerExpiry: d.offerExpiry ? new Date(d.offerExpiry).toISOString().slice(0, 10) : null,
    eligibleCountries: d.eligibleCountries || '',
    promotionalRestrictions: d.promotionalRestrictions || '',
    workflowStatus: d.workflowStatus,
    priority: d.priority,
    isSaved: Boolean(d.isSaved),
    collectionIds: Array.isArray(d.collectionIds) ? d.collectionIds.map((c) => String(c)) : [],
    tags: Array.isArray(d.tags) ? d.tags : [],
    notes: d.notes || '',
    targetAudience: d.targetAudience || '',
    plannedPlatform: d.plannedPlatform || '',
    dataOrigin: d.dataOrigin,
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    lastUpdatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export function serializeLink(
  doc: IAffiliateLink | (Record<string, unknown> & { _id: unknown }),
  productTitle = ''
) {
  const d = doc as unknown as IAffiliateLink;
  return {
    id: String(d._id),
    workspaceId: d.workspaceId ? String(d.workspaceId) : '',
    productId: d.productId ? String(d.productId) : '',
    productTitle,
    projectId: d.projectId ? String(d.projectId) : '',
    nickname: d.nickname,
    affiliateSource: d.affiliateSource,
    merchant: d.merchant || '',
    originalUrl: d.originalUrl || '',
    trackingUrl: d.trackingUrl,
    trackingId: d.trackingId || '',
    platform: d.platform,
    status: d.status,
    expiresAt: d.expiresAt ? new Date(d.expiresAt).toISOString().slice(0, 10) : null,
    verificationState: d.verificationState || 'User-Entered (Unverified)',
    notes: d.notes || '',
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export function serializeCollection(
  doc: IAffiliateCollection | (Record<string, unknown> & { _id: unknown }),
  productCount = 0
) {
  const d = doc as unknown as IAffiliateCollection;
  return {
    id: String(d._id),
    workspaceId: d.workspaceId ? String(d.workspaceId) : '',
    name: d.name,
    description: d.description || '',
    productCount,
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export function serializeActivityLog(doc: IAffiliateActivityLog | (Record<string, unknown> & { _id: unknown })) {
  const d = doc as unknown as IAffiliateActivityLog;
  return {
    id: String(d._id),
    workspaceId: d.workspaceId ? String(d.workspaceId) : '',
    productId: d.productId ? String(d.productId) : '',
    linkId: d.linkId ? String(d.linkId) : '',
    recordType: d.recordType,
    reportingMode: d.reportingMode,
    recordDate: new Date(d.recordDate).toISOString().slice(0, 10),
    periodEndDate: d.periodEndDate ? new Date(d.periodEndDate).toISOString().slice(0, 10) : null,
    paymentReceivedDate: d.paymentReceivedDate
      ? new Date(d.paymentReceivedDate).toISOString().slice(0, 10)
      : null,
    externalReference: d.externalReference || '',
    productTitleSnapshot: d.productTitleSnapshot,
    affiliateSource: d.affiliateSource,
    platform: d.platform || '',
    views: d.views ?? null,
    clicks: d.clicks ?? null,
    conversions: d.conversions ?? null,
    orders: d.orders ?? null,
    returnedOrders: d.returnedOrders ?? null,
    orderValue: minorToDecimal(d.orderValueMinor, d.currency),
    commissionAmount: minorToDecimal(d.commissionAmountMinor, d.currency),
    currency: d.currency,
    commissionStatus: d.commissionStatus,
    correctionHistory: Array.isArray(d.correctionHistory)
      ? d.correctionHistory.map((c) => ({
          changedAt: new Date(c.changedAt).toISOString(),
          previousStatus: c.previousStatus,
          nextStatus: c.nextStatus,
          previousAmount: minorToDecimal(c.previousAmountMinor, d.currency),
          nextAmount: minorToDecimal(c.nextAmountMinor, d.currency),
          reason: c.reason || '',
        }))
      : [],
    dataOrigin: d.dataOrigin,
    notes: d.notes || '',
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
  };
}
