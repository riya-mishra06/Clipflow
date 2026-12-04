import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { CustomTool } from '@/models/CustomTool';
import { validateExternalEndpointUrl } from '@/lib/integrationSecurity';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Tool not found' }, { status: 404 });
    }

    await connectDB();
    const doc = await CustomTool.findOne({ _id: id, ownerId: user.userId }).select('-__v').lean();
    if (!doc) {
      return NextResponse.json({ error: 'Tool not found' }, { status: 404 });
    }

    return NextResponse.json({ data: doc });
  } catch (err) {
    console.error('Get custom tool error:', err);
    return NextResponse.json({ error: 'Failed to retrieve tool' }, { status: 500 });
  }
}

export async function PATCH(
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
      return NextResponse.json({ error: 'Tool not found' }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    await connectDB();
    const tool = await CustomTool.findOne({ _id: id, ownerId: user.userId });
    if (!tool) {
      return NextResponse.json({ error: 'Tool not found' }, { status: 404 });
    }

    if (typeof body.name === 'string' && body.name.trim()) tool.name = body.name.trim();
    if (typeof body.description === 'string' && body.description.trim()) tool.description = body.description.trim();
    if (typeof body.isEnabled === 'boolean') tool.isEnabled = body.isEnabled;
    if (typeof body.version === 'string' && body.version.trim()) tool.version = body.version.trim();
    if (typeof body.endpointUrl === 'string' && body.endpointUrl.trim()) {
      try {
        const parsed = await validateExternalEndpointUrl(body.endpointUrl.trim());
        tool.endpointUrl = parsed.toString();
        tool.status = 'unverified';
      } catch (e: unknown) {
        return NextResponse.json(
          { error: e instanceof Error ? e.message : 'Invalid endpointUrl' },
          { status: 400 }
        );
      }
    }

    await tool.save();
    return NextResponse.json({ data: tool });
  } catch (err) {
    console.error('Update custom tool error:', err);
    return NextResponse.json({ error: 'Failed to update tool' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Tool not found' }, { status: 404 });
    }

    await connectDB();
    const deleted = await CustomTool.findOneAndDelete({ _id: id, ownerId: user.userId }).lean();
    if (!deleted) {
      return NextResponse.json({ error: 'Tool not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Delete custom tool error:', err);
    return NextResponse.json({ error: 'Failed to delete tool' }, { status: 500 });
  }
}
