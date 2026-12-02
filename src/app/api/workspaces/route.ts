import { NextResponse } from 'next/server';
import { z } from 'zod';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { Workspace } from '@/models/Workspace';
import { Project } from '@/models/Project';
import { SocialAccount } from '@/models/SocialAccount';
import { Campaign } from '@/models/Campaign';
import { Submission } from '@/models/Submission';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const CreateWorkspaceSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(80),
  type: z.enum([
    'Gaming',
    'UGC',
    'Affiliate Marketing',
    'Faceless Content',
    'Personal Brand',
    'Education',
    'Entertainment',
    'Custom',
  ]),
  description: z.string().trim().max(500).optional().default(''),
  icon: z.string().trim().max(40).optional().default('layers'),
  logoUrl: z.string().trim().max(300).optional().default(''),
  accentColor: z.string().trim().max(20).optional().default('#8b5cf6'),
  targetPlatforms: z.array(z.string()).optional().default([]),
  primaryGoals: z.array(z.string()).optional().default([]),
  targetAudience: z.string().trim().max(200).optional().default(''),
  contentNiche: z.string().trim().max(120).optional().default(''),
  preferredLanguage: z.string().trim().max(40).optional().default('English'),
  preferredFormat: z.string().trim().max(40).optional().default('9:16 Vertical'),
  defaultCurrency: z.string().trim().max(10).optional().default('USD'),
});

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required', data: [] }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const search = searchParams.get('search')?.trim();

    const filter: Record<string, unknown> = { ownerId: user.userId };
    if (status && status !== 'all') filter.status = status;
    if (type && type !== 'all') filter.type = type;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { contentNiche: { $regex: search, $options: 'i' } },
      ];
    }

    const workspaces = await Workspace.find(filter).sort({ updatedAt: -1 }).lean();
    const openCampaignsCount = await Campaign.countDocuments({ availability: 'open' });

    const validObjUser = mongoose.Types.ObjectId.isValid(user.userId);
    const [projects, channels, submissions] = (validObjUser
      ? await Promise.all([
          Project.find({ ownerId: user.userId }).select('workspaceId status').lean(),
          SocialAccount.find({ ownerId: user.userId }).select('workspaceId status').lean(),
          Submission.find({ ownerId: user.userId }).select('workspaceId status payoutAmount').lean(),
        ])
      : [[], [], []]) as [
      Array<Record<string, unknown>>,
      Array<Record<string, unknown>>,
      Array<Record<string, unknown>>,
    ];

    const enriched = workspaces.map((ws) => {
      const wsIdStr = ws._id.toString();
      const wsProjects = projects.filter(
        (p) => p.workspaceId && String(p.workspaceId) === wsIdStr
      );
      const wsAccounts = channels.filter(
        (c) => c.workspaceId && String(c.workspaceId) === wsIdStr && c.status === 'connected'
      );
      const wsSubs = submissions.filter(
        (s) => s.workspaceId && String(s.workspaceId) === wsIdStr && s.status === 'approved'
      );
      const totalEarnings = wsSubs.reduce((sum: number, s) => {
        const val = parseFloat((String(s.payoutAmount || '0')).replace(/[^0-9.]/g, ''));
        return sum + (Number.isNaN(val) ? 0 : val);
      }, 0);

      return {
        ...ws,
        _id: wsIdStr,
        metrics: {
          activeProjectsCount: wsProjects.filter((p: { status?: string }) => p.status !== 'archived').length,
          connectedAccountsCount: wsAccounts.length,
          activeCampaignsCount: openCampaignsCount,
          totalEarnings,
        },
      };
    });

    return NextResponse.json({ data: enriched });
  } catch (err: unknown) {
    console.error('Fetch workspaces error:', err);
    return NextResponse.json({ error: 'Failed to load workspaces', data: [] }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreateWorkspaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid workspace input' },
        { status: 400 }
      );
    }

    await connectDB();

    const created = await Workspace.create({
      ...parsed.data,
      ownerId: user.userId,
      lastActivityAt: new Date(),
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: unknown) {
    console.error('Create workspace error:', err);
    return NextResponse.json({ error: 'Failed to create workspace' }, { status: 500 });
  }
}
