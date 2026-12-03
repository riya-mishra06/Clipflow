import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Job } from '@/models/Job';
import { AIBudget } from '@/models/AIBudget';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    await connectDB();
    const existing = await Job.findOne({ _id: id, userId: user.userId });
    if (!existing) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    if (!['FAILED', 'CANCELLED'].includes(existing.status)) {
      return NextResponse.json(
        { error: `Job in ${existing.status} state is not eligible for manual retry` },
        { status: 409 }
      );
    }

    if (existing.approvalStatus === 'PENDING' || existing.approvalStatus === 'REJECTED') {
      return NextResponse.json(
        { error: 'Job cannot be retried until approval is granted' },
        { status: 403 }
      );
    }

    if (Array.isArray(existing.dependencies) && existing.dependencies.length > 0) {
      const incompleteDeps = await Job.countDocuments({
        _id: { $in: existing.dependencies },
        userId: user.userId,
        status: { $ne: 'COMPLETED' },
      });
      if (incompleteDeps > 0) {
        return NextResponse.json(
          { error: 'Dependency jobs are not yet completed' },
          { status: 409 }
        );
      }
    }

    if (typeof existing.estimatedCost === 'number' && existing.estimatedCost > 0) {
      const periodKey = new Date().toISOString().slice(0, 7);
      const budget = await AIBudget.findOne({ userId: user.userId, periodKey });
      if (budget && budget.spentUsd + budget.reservedUsd + existing.estimatedCost > budget.monthlyLimitUsd) {
        return NextResponse.json(
          { error: 'Insufficient remaining AI budget to retry this job' },
          { status: 409 }
        );
      }
    }

    const updated = await Job.findOneAndUpdate(
      { _id: id, userId: user.userId, status: { $in: ['FAILED', 'CANCELLED'] } },
      {
        $set: {
          status: 'QUEUED',
          progress: 0,
          currentStage: 'Re-queued manually',
          attempts: 0,
          nextRunAt: new Date(),
          leaseExpiresAt: null,
          workerId: null,
          error: null,
        },
      },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json(
        { error: 'Job state changed concurrently; retry aborted' },
        { status: 409 }
      );
    }

    return NextResponse.json({ data: updated });
  } catch (err: any) {
    console.error('Retry job error:', err);
    return NextResponse.json({ error: 'Failed to retry job' }, { status: 500 });
  }
}
