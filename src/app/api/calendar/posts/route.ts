import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { ScheduledPost } from '@/models/ScheduledPost';
import {
  BulkScheduledPostCreateSchema,
  ScheduledPostCreateSchema,
  escapeRegex,
} from '@/lib/calendarValidation';
import {
  requireCalendarAuth,
  serializeScheduledPost,
  verifyCalendarReferences,
} from '@/lib/calendarServer';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(searchParams.get('limit') || '50', 10) || 50));
    const workspaceId = (searchParams.get('workspaceId') || '').trim();
    const platform = (searchParams.get('platform') || '').trim();
    const status = (searchParams.get('status') || '').trim();
    const from = (searchParams.get('from') || '').trim();
    const to = (searchParams.get('to') || '').trim();
    const search = (searchParams.get('search') || '').trim();

    const query: Record<string, unknown> = { userId: auth.userObjectId };
    if (workspaceId) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
        return NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 });
      }
      query.workspaceId = new mongoose.Types.ObjectId(workspaceId);
    }
    if (platform && platform !== 'All') query.platform = platform;
    if (status && status !== 'All') query.status = status;

    if (from || to) {
      const dateFilter: Record<string, string> = {};
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) dateFilter.$gte = from;
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) dateFilter.$lte = to;
      if (Object.keys(dateFilter).length > 0) query.scheduledDate = dateFilter;
    }

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ title: rx }, { caption: rx }, { hashtags: rx }, { notes: rx }];
    }

    const [total, posts] = await Promise.all([
      ScheduledPost.countDocuments(query),
      ScheduledPost.find(query)
        .sort({ scheduledDate: 1, scheduledTime: 1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    return NextResponse.json({
      success: true,
      data: posts.map((p) => serializeScheduledPost(p)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error('GET /api/calendar/posts error:', err);
    return NextResponse.json({ error: 'Failed to load scheduled posts' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => null);
    const isBulk = Boolean(body && typeof body === 'object' && Array.isArray((body as { items?: unknown }).items));

    if (isBulk) {
      const parsedBulk = BulkScheduledPostCreateSchema.safeParse(body);
      if (!parsedBulk.success) {
        return NextResponse.json(
          { error: parsedBulk.error.issues[0]?.message || 'Invalid bulk schedule payload' },
          { status: 400 }
        );
      }

      const docsToInsert = [];
      for (const item of parsedBulk.data.items) {
        const refCheck = await verifyCalendarReferences(auth.userId, item);
        if (!refCheck.ok) return refCheck.response;
        docsToInsert.push({
          userId: auth.userObjectId,
          workspaceId: refCheck.workspaceObjectId,
          title: item.title,
          platform: item.platform,
          socialAccountId: refCheck.socialAccountObjectId,
          socialAccountName: item.socialAccountName,
          contentSourceType: item.contentSourceType,
          projectId: refCheck.projectObjectId,
          projectTitle: item.projectTitle,
          campaignId: refCheck.campaignObjectId,
          campaignTitle: item.campaignTitle,
          productId: refCheck.productObjectId,
          productTitle: item.productTitle,
          affiliateLink: item.affiliateLink,
          assetId: refCheck.assetObjectId,
          mediaUrl: item.mediaUrl,
          mediaType: item.mediaType,
          aspectRatio: item.aspectRatio,
          caption: item.caption,
          description: item.description,
          hashtags: item.hashtags,
          mentions: item.mentions,
          cta: item.cta,
          disclosure: item.disclosure,
          aiDisclosure: item.aiDisclosure,
          scheduledDate: item.scheduledDate,
          scheduledTime: item.scheduledTime,
          timezone: item.timezone,
          status: item.status,
          priority: item.priority,
          notes: item.notes,
          publishedUrl: item.publishedUrl,
          publishedAt: item.publishedAt ? new Date(item.publishedAt) : null,
          overrides: item.overrides,
          schemaVersion: 1,
        });
      }

      const createdMany = await ScheduledPost.insertMany(docsToInsert);
      return NextResponse.json(
        { success: true, data: createdMany.map((d) => serializeScheduledPost(d)) },
        { status: 201 }
      );
    }

    const parsed = ScheduledPostCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid scheduled post payload' },
        { status: 400 }
      );
    }

    const item = parsed.data;
    const refCheck = await verifyCalendarReferences(auth.userId, item);
    if (!refCheck.ok) return refCheck.response;

    const created = await ScheduledPost.create({
      userId: auth.userObjectId,
      workspaceId: refCheck.workspaceObjectId,
      title: item.title,
      platform: item.platform,
      socialAccountId: refCheck.socialAccountObjectId,
      socialAccountName: item.socialAccountName,
      contentSourceType: item.contentSourceType,
      projectId: refCheck.projectObjectId,
      projectTitle: item.projectTitle,
      campaignId: refCheck.campaignObjectId,
      campaignTitle: item.campaignTitle,
      productId: refCheck.productObjectId,
      productTitle: item.productTitle,
      affiliateLink: item.affiliateLink,
      assetId: refCheck.assetObjectId,
      mediaUrl: item.mediaUrl,
      mediaType: item.mediaType,
      aspectRatio: item.aspectRatio,
      caption: item.caption,
      description: item.description,
      hashtags: item.hashtags,
      mentions: item.mentions,
      cta: item.cta,
      disclosure: item.disclosure,
      aiDisclosure: item.aiDisclosure,
      scheduledDate: item.scheduledDate,
      scheduledTime: item.scheduledTime,
      timezone: item.timezone,
      status: item.status,
      priority: item.priority,
      notes: item.notes,
      publishedUrl: item.publishedUrl,
      publishedAt: item.publishedAt ? new Date(item.publishedAt) : null,
      overrides: item.overrides,
      schemaVersion: 1,
    });

    return NextResponse.json(
      { success: true, data: serializeScheduledPost(created) },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/calendar/posts error:', err);
    return NextResponse.json({ error: 'Failed to create scheduled post' }, { status: 500 });
  }
}
