import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { User } from '@/models/User';
import { Workspace } from '@/models/Workspace';
import { SocialAccount } from '@/models/SocialAccount';
import { Project } from '@/models/Project';
import { Campaign } from '@/models/Campaign';
import { AffiliateItem } from '@/models/AffiliateItem';
import { Asset } from '@/models/Asset';
import { type IScheduledPost } from '@/models/ScheduledPost';
import { type IContentPlan } from '@/models/ContentPlan';
import { type ICalendarReminder } from '@/models/CalendarReminder';

export async function requireCalendarAuth(): Promise<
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

export async function verifyCalendarReferences(
  userId: string,
  refs: {
    workspaceId?: string | null;
    socialAccountId?: string | null;
    projectId?: string | null;
    campaignId?: string | null;
    productId?: string | null;
    assetId?: string | null;
  }
): Promise<
  | {
      ok: true;
      workspaceObjectId: mongoose.Types.ObjectId | null;
      socialAccountObjectId: mongoose.Types.ObjectId | null;
      projectObjectId: mongoose.Types.ObjectId | null;
      campaignObjectId: mongoose.Types.ObjectId | null;
      productObjectId: mongoose.Types.ObjectId | null;
      assetObjectId: mongoose.Types.ObjectId | null;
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

  let socialAccountObjectId: mongoose.Types.ObjectId | null = null;
  if (refs.socialAccountId && refs.socialAccountId.trim()) {
    if (!mongoose.Types.ObjectId.isValid(refs.socialAccountId)) {
      return { ok: false, response: NextResponse.json({ error: 'Invalid socialAccountId' }, { status: 400 }) };
    }
    const owned = await SocialAccount.exists({ _id: refs.socialAccountId, ownerId: userId });
    if (!owned) {
      return { ok: false, response: NextResponse.json({ error: 'Social account not found or unauthorized' }, { status: 403 }) };
    }
    socialAccountObjectId = new mongoose.Types.ObjectId(refs.socialAccountId);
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

  let productObjectId: mongoose.Types.ObjectId | null = null;
  if (refs.productId && refs.productId.trim()) {
    if (!mongoose.Types.ObjectId.isValid(refs.productId)) {
      return { ok: false, response: NextResponse.json({ error: 'Invalid productId' }, { status: 400 }) };
    }
    const owned = await AffiliateItem.exists({ _id: refs.productId, userId });
    if (!owned) {
      return { ok: false, response: NextResponse.json({ error: 'Affiliate product not found or unauthorized' }, { status: 403 }) };
    }
    productObjectId = new mongoose.Types.ObjectId(refs.productId);
  }

  let assetObjectId: mongoose.Types.ObjectId | null = null;
  if (refs.assetId && refs.assetId.trim()) {
    if (!mongoose.Types.ObjectId.isValid(refs.assetId)) {
      return { ok: false, response: NextResponse.json({ error: 'Invalid assetId' }, { status: 400 }) };
    }
    const owned = await Asset.exists({
      _id: refs.assetId,
      $or: [{ ownerId: userId }, { ownerId: String(userId) }],
    });
    if (!owned) {
      return { ok: false, response: NextResponse.json({ error: 'Asset not found or unauthorized' }, { status: 403 }) };
    }
    assetObjectId = new mongoose.Types.ObjectId(refs.assetId);
  }

  return {
    ok: true,
    workspaceObjectId,
    socialAccountObjectId,
    projectObjectId,
    campaignObjectId,
    productObjectId,
    assetObjectId,
  };
}

export function serializeScheduledPost(doc: IScheduledPost | (Record<string, unknown> & { _id: unknown })) {
  const d = doc as unknown as IScheduledPost;
  return {
    id: String(d._id),
    workspaceId: d.workspaceId ? String(d.workspaceId) : '',
    title: d.title,
    platform: d.platform,
    socialAccountId: d.socialAccountId ? String(d.socialAccountId) : '',
    socialAccountName: d.socialAccountName || '',
    contentSourceType: d.contentSourceType,
    projectId: d.projectId ? String(d.projectId) : '',
    projectTitle: d.projectTitle || '',
    campaignId: d.campaignId ? String(d.campaignId) : '',
    campaignTitle: d.campaignTitle || '',
    productId: d.productId ? String(d.productId) : '',
    productTitle: d.productTitle || '',
    affiliateLink: d.affiliateLink || '',
    assetId: d.assetId ? String(d.assetId) : '',
    mediaUrl: d.mediaUrl || '',
    mediaType: d.mediaType || 'none',
    aspectRatio: d.aspectRatio || '',
    caption: d.caption || '',
    description: d.description || '',
    hashtags: d.hashtags || '',
    mentions: d.mentions || '',
    cta: d.cta || '',
    disclosure: d.disclosure || '',
    aiDisclosure: Boolean(d.aiDisclosure),
    scheduledDate: d.scheduledDate,
    scheduledTime: d.scheduledTime,
    timezone: d.timezone,
    status: d.status,
    priority: d.priority,
    notes: d.notes || '',
    publishedUrl: d.publishedUrl || '',
    publishedAt: d.publishedAt ? new Date(d.publishedAt).toISOString() : '',
    overrides: Array.isArray(d.overrides) ? d.overrides : [],
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
    isSessionOnly: false as const,
  };
}

export function serializeContentPlan(doc: IContentPlan | (Record<string, unknown> & { _id: unknown })) {
  const d = doc as unknown as IContentPlan;
  return {
    id: String(d._id),
    workspaceId: d.workspaceId ? String(d.workspaceId) : '',
    title: d.title,
    category: d.category || 'General',
    format: d.format || 'Short Video',
    platform: d.platform,
    targetDate: d.targetDate,
    status: d.status,
    priority: d.priority,
    projectId: d.projectId ? String(d.projectId) : '',
    campaignId: d.campaignId ? String(d.campaignId) : '',
    productId: d.productId ? String(d.productId) : '',
    notes: d.notes || '',
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export function serializeCalendarReminder(doc: ICalendarReminder | (Record<string, unknown> & { _id: unknown })) {
  const d = doc as unknown as ICalendarReminder;
  return {
    id: String(d._id),
    workspaceId: d.workspaceId ? String(d.workspaceId) : '',
    title: d.title,
    dueDate: d.dueDate,
    dueTime: d.dueTime,
    module: d.module,
    priority: d.priority,
    completed: Boolean(d.completed),
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
  };
}
