import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { AffiliateLink } from '@/models/AffiliateLink';
import { AffiliateItem } from '@/models/AffiliateItem';
import { AffiliateActivityLog } from '@/models/AffiliateActivityLog';
import { LinkPatchSchema } from '@/lib/affiliateValidation';
import {
  isDuplicateKeyError,
  requireAffiliateAuth,
  serializeLink,
  verifyOwnedProductAndLink,
  verifyOwnedProject,
  verifyOwnedWorkspace,
} from '@/lib/affiliateServer';

export const dynamic = 'force-dynamic';

type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid link ID' }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = LinkPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid link update payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'At least one field is required' }, { status: 400 });
    }

    const existing = await AffiliateLink.findOne({ _id: id, userId: auth.userObjectId });
    if (!existing) {
      return NextResponse.json({ error: 'Affiliate link not found' }, { status: 404 });
    }

    let nextWsId = existing.workspaceId;
    if (data.workspaceId !== undefined) {
      const wsCheck = await verifyOwnedWorkspace(auth.userId, data.workspaceId);
      if (!wsCheck.ok) return wsCheck.response;
      nextWsId = wsCheck.workspaceObjectId;
    }

    const setOps: Record<string, unknown> = {};
    if (data.workspaceId !== undefined) setOps.workspaceId = nextWsId;

    if (data.productId !== undefined) {
      const prodCheck = await verifyOwnedProductAndLink(
        auth.userId,
        nextWsId,
        data.productId,
        null
      );
      if (!prodCheck.ok) return prodCheck.response;
      setOps.productId = prodCheck.product ? prodCheck.product._id : null;
    }

    if (data.projectId !== undefined) {
      const projCheck = await verifyOwnedProject(auth.userId, nextWsId, data.projectId);
      if (!projCheck.ok) return projCheck.response;
      setOps.projectId = projCheck.projectObjectId;
    }

    if (data.nickname !== undefined) setOps.nickname = data.nickname;
    if (data.affiliateSource !== undefined) setOps.affiliateSource = data.affiliateSource;
    if (data.merchant !== undefined) setOps.merchant = data.merchant;
    if (data.originalUrl !== undefined) setOps.originalUrl = data.originalUrl;
    if (data.trackingUrl !== undefined) setOps.trackingUrl = data.trackingUrl;
    if (data.trackingId !== undefined) setOps.trackingId = data.trackingId;
    if (data.platform !== undefined) setOps.platform = data.platform;
    if (data.status !== undefined) setOps.status = data.status;
    if (data.expiresAt !== undefined) {
      setOps.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
    }
    if (data.notes !== undefined) setOps.notes = data.notes;

    const updated = await AffiliateLink.findOneAndUpdate(
      { _id: id, userId: auth.userObjectId },
      { $set: setOps },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Affiliate link not found' }, { status: 404 });
    }

    const product = updated.productId
      ? await AffiliateItem.findOne({ _id: updated.productId, userId: auth.userObjectId })
          .select('title')
          .lean()
      : null;

    return NextResponse.json({
      success: true,
      data: serializeLink(updated, product?.title || ''),
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return NextResponse.json(
        { error: 'This exact affiliate tracking URL is already saved in your account' },
        { status: 409 }
      );
    }
    console.error('PATCH /api/affiliates/links/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update affiliate link' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid link ID' }, { status: 400 });
    }

    const existing = await AffiliateLink.findOne({ _id: id, userId: auth.userObjectId });
    if (!existing) {
      return NextResponse.json({ error: 'Affiliate link not found' }, { status: 404 });
    }

    const mode = new URL(req.url).searchParams.get('mode');
    if (mode === 'hard') {
      const logsCount = await AffiliateActivityLog.countDocuments({
        userId: auth.userObjectId,
        linkId: existing._id,
      });
      if (logsCount > 0) {
        return NextResponse.json(
          {
            error:
              'Cannot permanently delete a link referenced by performance/commission records. Archive it instead.',
          },
          { status: 409 }
        );
      }
      await AffiliateLink.deleteOne({ _id: existing._id, userId: auth.userObjectId });
      return NextResponse.json({ success: true, archived: false, deleted: true, id });
    }

    const archived = await AffiliateLink.findOneAndUpdate(
      { _id: existing._id, userId: auth.userObjectId },
      { $set: { status: 'Archived' } },
      { new: true }
    );
    return NextResponse.json({
      success: true,
      archived: true,
      deleted: false,
      data: archived ? serializeLink(archived) : null,
    });
  } catch (err) {
    console.error('DELETE /api/affiliates/links/[id] error:', err);
    return NextResponse.json({ error: 'Failed to archive affiliate link' }, { status: 500 });
  }
}
