import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { ScheduledPost } from '@/models/ScheduledPost';
import { ScheduledPostPatchSchema } from '@/lib/calendarValidation';
import {
  requireCalendarAuth,
  serializeScheduledPost,
  verifyCalendarReferences,
} from '@/lib/calendarServer';

export const dynamic = 'force-dynamic';

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid post ID' }, { status: 400 });
    }

    const post = await ScheduledPost.findOne({ _id: id, userId: auth.userObjectId }).lean();
    if (!post) {
      return NextResponse.json({ error: 'Scheduled post not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: serializeScheduledPost(post) });
  } catch (err) {
    console.error('GET /api/calendar/posts/[id] error:', err);
    return NextResponse.json({ error: 'Failed to load scheduled post' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid post ID' }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = ScheduledPostPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'At least one field is required' }, { status: 400 });
    }

    const existing = await ScheduledPost.findOne({ _id: id, userId: auth.userObjectId });
    if (!existing) {
      return NextResponse.json({ error: 'Scheduled post not found' }, { status: 404 });
    }

    const refCheck = await verifyCalendarReferences(auth.userId, {
      workspaceId: data.workspaceId,
      socialAccountId: data.socialAccountId,
      projectId: data.projectId,
      campaignId: data.campaignId,
      productId: data.productId,
      assetId: data.assetId,
    });
    if (!refCheck.ok) return refCheck.response;

    const setOps: Record<string, unknown> = {};
    if (data.workspaceId !== undefined) setOps.workspaceId = refCheck.workspaceObjectId;
    if (data.socialAccountId !== undefined) setOps.socialAccountId = refCheck.socialAccountObjectId;
    if (data.projectId !== undefined) setOps.projectId = refCheck.projectObjectId;
    if (data.campaignId !== undefined) setOps.campaignId = refCheck.campaignObjectId;
    if (data.productId !== undefined) setOps.productId = refCheck.productObjectId;
    if (data.assetId !== undefined) setOps.assetId = refCheck.assetObjectId;

    for (const key of [
      'title',
      'platform',
      'socialAccountName',
      'contentSourceType',
      'projectTitle',
      'campaignTitle',
      'productTitle',
      'affiliateLink',
      'mediaUrl',
      'mediaType',
      'aspectRatio',
      'caption',
      'description',
      'hashtags',
      'mentions',
      'cta',
      'disclosure',
      'aiDisclosure',
      'scheduledDate',
      'scheduledTime',
      'timezone',
      'status',
      'priority',
      'notes',
      'publishedUrl',
      'overrides',
    ] as const) {
      if (data[key] !== undefined) setOps[key] = data[key];
    }

    if (data.publishedAt !== undefined) {
      setOps.publishedAt = data.publishedAt ? new Date(data.publishedAt) : null;
    }

    const updated = await ScheduledPost.findOneAndUpdate(
      { _id: id, userId: auth.userObjectId },
      { $set: setOps },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Scheduled post not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: serializeScheduledPost(updated) });
  } catch (err) {
    console.error('PATCH /api/calendar/posts/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update scheduled post' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireCalendarAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid post ID' }, { status: 400 });
    }

    const mode = new URL(req.url).searchParams.get('mode');
    if (mode === 'hard') {
      const deleted = await ScheduledPost.findOneAndDelete({
        _id: id,
        userId: auth.userObjectId,
      });
      if (!deleted) {
        return NextResponse.json({ error: 'Scheduled post not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, deleted: true, cancelled: false, id });
    }

    const cancelled = await ScheduledPost.findOneAndUpdate(
      { _id: id, userId: auth.userObjectId },
      { $set: { status: 'Cancelled' } },
      { new: true }
    );
    if (!cancelled) {
      return NextResponse.json({ error: 'Scheduled post not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      deleted: false,
      cancelled: true,
      data: serializeScheduledPost(cancelled),
    });
  } catch (err) {
    console.error('DELETE /api/calendar/posts/[id] error:', err);
    return NextResponse.json({ error: 'Failed to cancel scheduled post' }, { status: 500 });
  }
}
