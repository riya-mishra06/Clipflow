import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { AIConversation } from '@/models/AIConversation';
import { Workspace } from '@/models/Workspace';
import { Project } from '@/models/Project';

export const dynamic = 'force-dynamic';

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get('status') || 'active';
    const status = statusParam === 'archived' ? 'archived' : 'active';
    const q = (searchParams.get('q') || '').trim().slice(0, 100);
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 20) || 20));
    const skip = (page - 1) * limit;

    await connectDB();

    const filter: Record<string, unknown> = {
      ownerId: user.userId,
      status,
      deletedAt: null,
    };
    if (q) {
      filter.title = { $regex: escapeRegex(q), $options: 'i' };
    }

    const [items, total] = await Promise.all([
      AIConversation.find(filter)
        .sort({ lastMessageAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-__v')
        .lean(),
      AIConversation.countDocuments(filter),
    ]);

    return NextResponse.json({
      data: items,
      pagination: { page, limit, total, hasMore: skip + items.length < total },
    });
  } catch (err) {
    console.error('List AI conversations error:', err);
    return NextResponse.json({ error: 'Failed to list conversations' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const rawTitle = typeof body.title === 'string' ? body.title.trim() : '';
    const title = rawTitle ? rawTitle.slice(0, 160) : 'New Conversation';

    await connectDB();

    let workspaceId: mongoose.Types.ObjectId | null = null;
    if (body.workspaceId) {
      if (!mongoose.Types.ObjectId.isValid(String(body.workspaceId))) {
        return NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 });
      }
      const ws = await Workspace.findOne({ _id: body.workspaceId, ownerId: user.userId }).select('_id').lean();
      if (!ws) {
        return NextResponse.json({ error: 'Workspace not found or unauthorized' }, { status: 404 });
      }
      workspaceId = new mongoose.Types.ObjectId(String(body.workspaceId));
    }

    let projectId: mongoose.Types.ObjectId | null = null;
    if (body.projectId) {
      if (!mongoose.Types.ObjectId.isValid(String(body.projectId))) {
        return NextResponse.json({ error: 'Invalid projectId' }, { status: 400 });
      }
      const proj = await Project.findOne({ _id: body.projectId, ownerId: user.userId }).select('_id').lean();
      if (!proj) {
        return NextResponse.json({ error: 'Project not found or unauthorized' }, { status: 404 });
      }
      projectId = new mongoose.Types.ObjectId(String(body.projectId));
    }

    const created = await AIConversation.create({
      ownerId: user.userId,
      workspaceId,
      projectId,
      title,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    console.error('Create AI conversation error:', err);
    return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 });
  }
}
