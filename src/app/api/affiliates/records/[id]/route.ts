import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { AffiliateActivityLog } from '@/models/AffiliateActivityLog';
import {
  RecordPatchSchema,
  decimalToMinor,
  isValidMonetaryValue,
} from '@/lib/affiliateValidation';
import { requireAffiliateAuth, serializeActivityLog } from '@/lib/affiliateServer';

export const dynamic = 'force-dynamic';

type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid record ID' }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = RecordPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid record update payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'At least one field is required' }, { status: 400 });
    }

    const existing = await AffiliateActivityLog.findOne({ _id: id, userId: auth.userObjectId });
    if (!existing) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    const nextStatus = data.commissionStatus ?? existing.commissionStatus;
    const nextPaymentDate =
      data.paymentReceivedDate !== undefined
        ? data.paymentReceivedDate
          ? new Date(data.paymentReceivedDate)
          : null
        : existing.paymentReceivedDate;

    if (
      existing.recordType === 'commission' &&
      nextStatus === 'Payment Received' &&
      !nextPaymentDate
    ) {
      return NextResponse.json(
        { error: 'paymentReceivedDate is required when status is Payment Received' },
        { status: 400 }
      );
    }

    let nextAmountMinor = existing.commissionAmountMinor;
    if (data.commissionAmount !== undefined) {
      if (!isValidMonetaryValue(data.commissionAmount, existing.currency)) {
        return NextResponse.json(
          { error: `Invalid precision for ${existing.currency}` },
          { status: 400 }
        );
      }
      nextAmountMinor = decimalToMinor(data.commissionAmount, existing.currency);
    }

    const statusChanged =
      data.commissionStatus !== undefined && data.commissionStatus !== existing.commissionStatus;
    const amountChanged =
      data.commissionAmount !== undefined && nextAmountMinor !== existing.commissionAmountMinor;

    const setOps: Record<string, unknown> = {};
    if (data.commissionStatus !== undefined) setOps.commissionStatus = nextStatus;
    if (data.commissionAmount !== undefined) setOps.commissionAmountMinor = nextAmountMinor;
    if (data.paymentReceivedDate !== undefined) setOps.paymentReceivedDate = nextPaymentDate;
    if (data.externalReference !== undefined) setOps.externalReference = data.externalReference;
    if (data.notes !== undefined) setOps.notes = data.notes;

    const updateDoc: Record<string, unknown> = { $set: setOps };
    if (statusChanged || amountChanged) {
      updateDoc.$push = {
        correctionHistory: {
          $each: [
            {
              changedAt: new Date(),
              previousStatus: existing.commissionStatus,
              nextStatus,
              previousAmountMinor: existing.commissionAmountMinor,
              nextAmountMinor,
              reason: data.reason || 'User-reported update',
            },
          ],
          $slice: -50,
        },
      };
    }

    const updated = await AffiliateActivityLog.findOneAndUpdate(
      { _id: id, userId: auth.userObjectId },
      updateDoc,
      { new: true, runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: serializeActivityLog(updated) });
  } catch (err) {
    console.error('PATCH /api/affiliates/records/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update record' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteCtx) {
  try {
    const auth = await requireAffiliateAuth();
    if (!auth.ok) return auth.response;

    const { id } = await ctx.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid record ID' }, { status: 400 });
    }

    const deleted = await AffiliateActivityLog.findOneAndDelete({
      _id: id,
      userId: auth.userObjectId,
    });
    if (!deleted) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/affiliates/records/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500 });
  }
}
