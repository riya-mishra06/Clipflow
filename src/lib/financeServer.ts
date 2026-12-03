import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { User } from '@/models/User';
import { Workspace } from '@/models/Workspace';
import { Project } from '@/models/Project';
import { Campaign } from '@/models/Campaign';
import { AffiliateActivityLog } from '@/models/AffiliateActivityLog';
import { type IFinancialTransaction } from '@/models/FinancialTransaction';
import { type IFinanceBudget } from '@/models/FinanceBudget';
import { type IFinanceSubscription } from '@/models/FinanceSubscription';
import { type IFinanceGoal } from '@/models/FinanceGoal';
import { minorToDecimal } from '@/lib/financeValidation';

export async function requireFinanceAuth(): Promise<
  | { ok: true; userId: string; userObjectId: mongoose.Types.ObjectId }
  | { ok: false; response: NextResponse }
> {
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

export async function verifyFinanceRefs(
  userId: string,
  refs: {
    workspaceId?: string | null;
    projectId?: string | null;
    campaignId?: string | null;
    affiliateLogId?: string | null;
  }
): Promise<
  | {
      ok: true;
      workspaceObjectId: mongoose.Types.ObjectId | null;
      projectObjectId: mongoose.Types.ObjectId | null;
      campaignObjectId: mongoose.Types.ObjectId | null;
      affiliateLogObjectId: mongoose.Types.ObjectId | undefined;
    }
  | { ok: false; response: NextResponse }
> {
  let workspaceObjectId: mongoose.Types.ObjectId | null = null;
  if (refs.workspaceId && refs.workspaceId.trim()) {
    if (!mongoose.Types.ObjectId.isValid(refs.workspaceId)) {
      return { ok: false, response: NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 }) };
    }
    const owned = await Workspace.exists({ _id: refs.workspaceId, ownerId: String(userId) });
    if (!owned) {
      return { ok: false, response: NextResponse.json({ error: 'Workspace not found or unauthorized' }, { status: 403 }) };
    }
    workspaceObjectId = new mongoose.Types.ObjectId(refs.workspaceId);
  }

  let projectObjectId: mongoose.Types.ObjectId | null = null;
  if (refs.projectId && refs.projectId.trim()) {
    if (!mongoose.Types.ObjectId.isValid(refs.projectId)) {
      return { ok: false, response: NextResponse.json({ error: 'Invalid projectId' }, { status: 400 }) };
    }
    const owned = await Project.exists({
      _id: refs.projectId,
      $or: [{ ownerId: userId }, { ownerId: String(userId) }],
    });
    if (!owned) {
      return { ok: false, response: NextResponse.json({ error: 'Project not found or unauthorized' }, { status: 403 }) };
    }
    projectObjectId = new mongoose.Types.ObjectId(refs.projectId);
  }

  let campaignObjectId: mongoose.Types.ObjectId | null = null;
  if (refs.campaignId && refs.campaignId.trim()) {
    if (!mongoose.Types.ObjectId.isValid(refs.campaignId)) {
      return { ok: false, response: NextResponse.json({ error: 'Invalid campaignId' }, { status: 400 }) };
    }
    const exists = await Campaign.exists({ _id: refs.campaignId });
    if (!exists) {
      return { ok: false, response: NextResponse.json({ error: 'Campaign not found' }, { status: 404 }) };
    }
    campaignObjectId = new mongoose.Types.ObjectId(refs.campaignId);
  }

  let affiliateLogObjectId: mongoose.Types.ObjectId | undefined;
  if (refs.affiliateLogId && refs.affiliateLogId.trim()) {
    if (!mongoose.Types.ObjectId.isValid(refs.affiliateLogId)) {
      return { ok: false, response: NextResponse.json({ error: 'Invalid affiliateLogId' }, { status: 400 }) };
    }
    const owned = await AffiliateActivityLog.exists({ _id: refs.affiliateLogId, userId });
    if (!owned) {
      return { ok: false, response: NextResponse.json({ error: 'Affiliate log not found or unauthorized' }, { status: 403 }) };
    }
    affiliateLogObjectId = new mongoose.Types.ObjectId(refs.affiliateLogId);
  }

  return {
    ok: true,
    workspaceObjectId,
    projectObjectId,
    campaignObjectId,
    affiliateLogObjectId,
  };
}

export function serializeTransaction(doc: IFinancialTransaction | (Record<string, unknown> & { _id: unknown })) {
  const d = doc as unknown as IFinancialTransaction;
  return {
    id: String(d._id),
    workspaceId: d.workspaceId ? String(d.workspaceId) : '',
    type: d.type,
    title: d.title,
    category: d.category,
    sourceName: d.sourceName || '',
    platform: d.platform || '',
    projectId: d.projectId ? String(d.projectId) : '',
    campaignId: d.campaignId ? String(d.campaignId) : '',
    affiliateLogId: d.affiliateLogId ? String(d.affiliateLogId) : '',
    affiliateProduct: d.affiliateProduct || '',
    grossAmount: minorToDecimal(d.grossAmountMinor, d.currency) ?? 0,
    fees: minorToDecimal(d.feesMinor, d.currency),
    feesConfirmedZero: Boolean(d.feesConfirmedZero),
    currency: d.currency,
    transactionDate: d.transactionDate,
    expectedPaymentDate: d.expectedPaymentDate || '',
    receivedDate: d.receivedDate || '',
    paymentStatus: d.paymentStatus,
    externalRef: d.externalRef || '',
    notes: d.notes || '',
    isCorrectionOrRefund: Boolean(d.isCorrectionOrRefund),
    verification: d.verification || 'User-Reported — Not Externally Verified',
    sourceOrigin: d.sourceOrigin || 'manual_entry',
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
  };
}

export function serializeBudget(doc: IFinanceBudget | (Record<string, unknown> & { _id: unknown })) {
  const d = doc as unknown as IFinanceBudget;
  return {
    id: String(d._id),
    workspaceId: d.workspaceId ? String(d.workspaceId) : '',
    name: d.name,
    category: d.category,
    limitAmount: minorToDecimal(d.limitMinor, d.currency) ?? 0,
    currency: d.currency,
    period: d.period,
    alertThresholdPercent: d.alertThresholdPercent,
    notes: d.notes || '',
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
  };
}

export function serializeSubscription(doc: IFinanceSubscription | (Record<string, unknown> & { _id: unknown })) {
  const d = doc as unknown as IFinanceSubscription;
  return {
    id: String(d._id),
    workspaceId: d.workspaceId ? String(d.workspaceId) : '',
    name: d.name,
    vendor: d.vendor || '',
    category: d.category,
    amount: minorToDecimal(d.amountMinor, d.currency) ?? 0,
    currency: d.currency,
    billingCycle: d.billingCycle,
    nextRenewalDate: d.nextRenewalDate || '',
    status: d.status,
    notes: d.notes || '',
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
  };
}

export function serializeGoal(doc: IFinanceGoal | (Record<string, unknown> & { _id: unknown })) {
  const d = doc as unknown as IFinanceGoal;
  return {
    id: String(d._id),
    workspaceId: d.workspaceId ? String(d.workspaceId) : '',
    title: d.title,
    targetAmount: minorToDecimal(d.targetAmountMinor, d.currency) ?? 0,
    currentAmount: minorToDecimal(d.currentAmountMinor, d.currency) ?? 0,
    currency: d.currency,
    targetDate: d.targetDate || '',
    status: d.status,
    notes: d.notes || '',
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
  };
}
