import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { AIConversation } from '@/models/AIConversation';
import { AIMessage } from '@/models/AIMessage';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') || 50) || 50));
    const afterSeq = Math.max(0, Number(searchParams.get('afterSequence') || 0) || 0);

    await connectDB();
    const conv = await AIConversation.findOne({
      _id: id,
      ownerId: user.userId,
      deletedAt: null,
    })
      .select('_id')
      .lean();

    if (!conv) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    const filter: Record<string, unknown> = {
      conversationId: id,
      ownerId: user.userId,
    };
    if (afterSeq > 0) {
      filter.sequence = { $gt: afterSeq };
    }

    const messages = await AIMessage.find(filter)
      .sort({ sequence: 1 })
      .limit(limit)
      .select('-__v')
      .lean();

    return NextResponse.json({ data: messages });
  } catch (err) {
    console.error('List AI messages error:', err);
    return NextResponse.json({ error: 'Failed to retrieve messages' }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const content = typeof body.content === 'string' ? body.content.trim() : '';
    if (!content || content.length > 100000) {
      return NextResponse.json({ error: 'Message content must be 1 to 100000 characters' }, { status: 400 });
    }

    // Prevent clients from impersonating assistant, system, or tool roles
    if (body.role !== undefined && body.role !== 'user') {
      return NextResponse.json({ error: 'Clients can only submit user role messages' }, { status: 403 });
    }

    await connectDB();

    // Atomic sequence allocation on owned, non-deleted conversation
    const conv = await AIConversation.findOneAndUpdate(
      { _id: id, ownerId: user.userId, deletedAt: null },
      { $inc: { nextSequence: 1, messageCount: 1 }, $set: { lastMessageAt: new Date() } },
      { new: false }
    );

    if (!conv) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    const message = await AIMessage.create({
      conversationId: id,
      ownerId: user.userId,
      sequence: conv.nextSequence,
      role: 'user',
      content,
      status: 'completed',
    });

    return NextResponse.json({ data: message }, { status: 201 });
  } catch (err) {
    console.error('Create AI message error:', err);
    return NextResponse.json({ error: 'Failed to store message' }, { status: 500 });
  }
}
