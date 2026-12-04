import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Reference } from '@/models/Reference';
import { Workspace } from '@/models/Workspace';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const platform = searchParams.get('platform')?.trim();
    const category = searchParams.get('category')?.trim();
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 20) || 20));
    const skip = (page - 1) * limit;

    await connectDB();

    const filter: Record<string, unknown> = {
      ownerId: user.userId,
      tags: 'trend-watchlist',
    };
    if (platform) filter.platform = platform;
    if (category) filter.category = category;

    const [items, total] = await Promise.all([
      Reference.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-__v')
        .lean(),
      Reference.countDocuments(filter),
    ]);

    return NextResponse.json({
      data: items,
      pagination: { page, limit, total, hasMore: skip + items.length < total },
    });
  } catch (err) {
    console.error('List trends error:', err);
    return NextResponse.json({ error: 'Failed to list trends' }, { status: 500 });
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

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title || title.length > 200) {
      return NextResponse.json({ error: 'title is required (max 200 chars)' }, { status: 400 });
    }

    await connectDB();

    const tags = Array.isArray(body.tags) ? body.tags.map(String) : [];
    if (!tags.includes('trend-watchlist')) tags.push('trend-watchlist');

    let workspaceId: string | undefined;
    if (body.workspaceId) {
      if (!mongoose.Types.ObjectId.isValid(String(body.workspaceId))) {
        return NextResponse.json({ error: 'Invalid workspaceId' }, { status: 400 });
      }
      const ws = await Workspace.findOne({ _id: body.workspaceId, ownerId: user.userId }).select('_id').lean();
      if (!ws) {
        return NextResponse.json({ error: 'Workspace not found or unauthorized' }, { status: 404 });
      }
      workspaceId = String(body.workspaceId);
    }

    const sourceUrl = typeof body.sourceUrl === 'string' && body.sourceUrl.trim() ? body.sourceUrl.trim() : undefined;
    const created = await Reference.create({
      ownerId: user.userId,
      workspaceId,
      title,
      referenceType: sourceUrl ? 'external_url' : 'text',
      sourcePlatform: typeof body.platform === 'string' ? body.platform.trim() : 'manual',
      category: typeof body.category === 'string' ? body.category.trim() : 'Video Editing',
      sourceUrl,
      personalNotes: typeof body.notes === 'string' ? body.notes.trim() : '',
      tags,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: unknown) {
    if ((err as { name?: string })?.name === 'ValidationError') {
      return NextResponse.json({ error: 'Invalid trend payload' }, { status: 400 });
    }
    console.error('Create trend error:', err);
    return NextResponse.json({ error: 'Failed to save trend' }, { status: 500 });
  }
}
