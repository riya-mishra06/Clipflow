import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Workspace } from '@/models/Workspace';
import { Project } from '@/models/Project';
import { Campaign } from '@/models/Campaign';
import { UgcProject } from '@/models/UgcProject';
import { Job } from '@/models/Job';
import { isValidAuthenticatedUserId, ownerIdFilter } from '../_helpers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId');
    const ownerFilter = ownerIdFilter(user.userId);

    const projectFilter: Record<string, any> = {
      ownerId: ownerFilter,
      status: { $ne: 'archived' },
    };
    if (workspaceId && workspaceId !== 'all') {
      projectFilter.$or = [
        { workspaceId },
        { workspaceId: { $exists: false } },
        { workspaceId: null },
        { workspaceId: '' },
      ];
    }

    const isValidObjId = mongoose.Types.ObjectId.isValid(user.userId);

    const [workspaces, projects, campaigns, products, jobs] = await Promise.all([
      Workspace.find({ ownerId: ownerFilter, status: 'active' })
        .select('_id name type accentColor')
        .sort({ updatedAt: -1 })
        .lean(),
      Project.find(projectFilter)
        .select('_id title projectType platform workspaceId outputs')
        .sort({ updatedAt: -1 })
        .limit(100)
        .lean(),
      Campaign.find({ availability: 'open' })
        .select('_id title brand category')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      isValidObjId
        ? UgcProject.find({ userId: new mongoose.Types.ObjectId(user.userId) })
            .select('_id title category productInfo.name productInfo.brand')
            .sort({ updatedAt: -1 })
            .limit(50)
            .lean()
        : Promise.resolve([]),
      isValidObjId
        ? Job.find({
            userId: new mongoose.Types.ObjectId(user.userId),
            status: 'COMPLETED',
          })
            .select('_id type result projectId createdAt')
            .sort({ createdAt: -1 })
            .limit(30)
            .lean()
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      data: {
        workspaces,
        projects,
        campaigns,
        products,
        jobs,
      },
    });
  } catch (err: any) {
    console.error('Load asset sources error:', err);
    return NextResponse.json({ error: 'Failed to load studio associations' }, { status: 500 });
  }
}
