import { NextResponse } from 'next/server';
import { z } from 'zod';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Workspace } from '@/models/Workspace';
import { Project } from '@/models/Project';
import { Asset } from '@/models/Asset';
import { SocialAccount } from '@/models/SocialAccount';
import { Campaign } from '@/models/Campaign';
import { Submission } from '@/models/Submission';
import { Job } from '@/models/Job';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const UpdateWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  type: z
    .enum([
      'Gaming',
      'UGC',
      'Affiliate Marketing',
      'Faceless Content',
      'Personal Brand',
      'Education',
      'Entertainment',
      'Custom',
    ])
    .optional(),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().max(40).optional(),
  logoUrl: z.string().trim().max(300).optional(),
  accentColor: z.string().trim().max(20).optional(),
  targetPlatforms: z.array(z.string()).optional(),
  primaryGoals: z.array(z.string()).optional(),
  targetAudience: z.string().trim().max(200).optional(),
  contentNiche: z.string().trim().max(120).optional(),
  preferredLanguage: z.string().trim().max(40).optional(),
  preferredFormat: z.string().trim().max(40).optional(),
  defaultCurrency: z.string().trim().max(10).optional(),
  status: z.enum(['active', 'archived']).optional(),
  aiPreferences: z
    .object({
      tone: z.string().max(80).optional(),
      autoGenerateHooks: z.boolean().optional(),
    })
    .optional(),
  notificationPreferences: z
    .object({
      deadlines: z.boolean().optional(),
      failedJobs: z.boolean().optional(),
      payouts: z.boolean().optional(),
    })
    .optional(),
});

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid workspace ID' }, { status: 400 });
    }

    await connectDB();
    const workspace = await Workspace.findOne({ _id: id, ownerId: user.userId }).lean();
    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const wsObjId = new mongoose.Types.ObjectId(id);
    const validObjUser = mongoose.Types.ObjectId.isValid(user.userId);

    const [openCampaigns, projects, assets, channels, submissions, jobs] = await Promise.all([
      Campaign.find({ availability: 'open' }).sort({ createdAt: -1 }).limit(5).lean(),
      validObjUser
        ? Project.find({ ownerId: user.userId, workspaceId: wsObjId }).sort({ updatedAt: -1 }).lean()
        : Promise.resolve([]),
      validObjUser
        ? Asset.find({ ownerId: user.userId, workspaceId: wsObjId, deletedAt: null })
            .sort({ createdAt: -1 })
            .limit(10)
            .lean()
        : Promise.resolve([]),
      validObjUser
        ? SocialAccount.find({ ownerId: user.userId, workspaceId: wsObjId })
            .select('-accessToken -refreshToken')
            .lean()
        : Promise.resolve([]),
      validObjUser
        ? Submission.find({ ownerId: user.userId, workspaceId: wsObjId })
            .sort({ createdAt: -1 })
            .lean()
        : Promise.resolve([]),
      validObjUser
        ? Job.find({ userId: user.userId, workspaceId: wsObjId })
            .sort({ createdAt: -1 })
            .limit(10)
            .lean()
        : Promise.resolve([]),
    ]);

    const totalEarnings = submissions
      .filter((s: { status?: string }) => s.status === 'approved')
      .reduce((sum: number, s: { payoutAmount?: string }) => {
        const num = parseFloat((s.payoutAmount || '0').replace(/[^0-9.]/g, ''));
        return sum + (Number.isNaN(num) ? 0 : num);
      }, 0);

    return NextResponse.json({
      data: {
        ...workspace,
        _id: workspace._id.toString(),
        metrics: {
          activeProjectsCount: projects.filter((p: { status?: string }) => p.status !== 'archived').length,
          availableCampaignsCount: openCampaigns.length,
          totalAssetsCount: assets.length,
          connectedAccountsCount: channels.filter((c: { status?: string }) => c.status === 'connected').length,
          scheduledCount: projects.filter((p: { status?: string }) => p.status === 'planned' || p.status === 'active').length,
          totalEarnings,
        },
        projects,
        assets,
        channels,
        submissions,
        jobs,
        openCampaigns,
      },
    });
  } catch (err: unknown) {
    console.error('Get workspace detail error:', err);
    return NextResponse.json({ error: 'Failed to load workspace details' }, { status: 500 });
  }
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid workspace ID' }, { status: 400 });
    }

    const body = await req.json();
    const parsed = UpdateWorkspaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update data' },
        { status: 400 }
      );
    }

    await connectDB();
    const updated = await Workspace.findOneAndUpdate(
      { _id: id, ownerId: user.userId },
      { $set: { ...parsed.data, lastActivityAt: new Date() } },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    return NextResponse.json({ data: updated });
  } catch (err: unknown) {
    console.error('Update workspace error:', err);
    return NextResponse.json({ error: 'Failed to update workspace' }, { status: 500 });
  }
}

export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid workspace ID' }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    if (searchParams.get('confirm') !== 'true') {
      return NextResponse.json(
        { error: 'Explicit confirmation (?confirm=true) is required to delete a workspace' },
        { status: 400 }
      );
    }

    await connectDB();
    const deleted = await Workspace.findOneAndDelete({ _id: id, ownerId: user.userId });
    if (!deleted) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    // Safe deletion policy: unlink workspaceId on associated records rather than permanently destroying user projects/assets
    const wsObjId = new mongoose.Types.ObjectId(id);
    if (mongoose.Types.ObjectId.isValid(user.userId)) {
      await Promise.all([
        Project.updateMany({ ownerId: user.userId, workspaceId: wsObjId }, { $set: { workspaceId: null } }),
        Asset.updateMany({ ownerId: user.userId, workspaceId: wsObjId }, { $set: { workspaceId: null } }),
        SocialAccount.updateMany({ ownerId: user.userId, workspaceId: wsObjId }, { $set: { workspaceId: null } }),
      ]);
    }

    return NextResponse.json({ deleted: true, id });
  } catch (err: unknown) {
    console.error('Delete workspace error:', err);
    return NextResponse.json({ error: 'Failed to delete workspace' }, { status: 500 });
  }
}
