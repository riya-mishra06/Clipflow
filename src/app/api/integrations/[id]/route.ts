import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { ExternalIntegration } from '@/models/ExternalIntegration';
import { CustomTool } from '@/models/CustomTool';
import {
  encryptCredential,
  validateExternalEndpointUrl,
} from '@/lib/integrationSecurity';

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
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    await connectDB();
    const doc = await ExternalIntegration.findOne({ _id: id, ownerId: user.userId })
      .select('-__v')
      .lean();

    if (!doc) {
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    return NextResponse.json({ data: doc });
  } catch (err) {
    console.error('Get integration error:', err);
    return NextResponse.json({ error: 'Failed to retrieve integration' }, { status: 500 });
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
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    let resetVerification = false;

    if (typeof body.displayName === 'string' && body.displayName.trim()) {
      updates.displayName = body.displayName.trim().slice(0, 120);
    }
    if (typeof body.isEnabled === 'boolean') {
      updates.isEnabled = body.isEnabled;
      if (!body.isEnabled) {
        updates.status = 'disabled';
      }
    }
    if (typeof body.endpointUrl === 'string' && body.endpointUrl.trim()) {
      try {
        const parsed = await validateExternalEndpointUrl(body.endpointUrl.trim());
        updates.endpointUrl = parsed.toString();
        resetVerification = true;
      } catch (e: unknown) {
        return NextResponse.json(
          { error: e instanceof Error ? e.message : 'Invalid endpointUrl' },
          { status: 400 }
        );
      }
    }
    if (body.credential === null) {
      updates.encryptedPayload = undefined;
      updates.credentialSource = 'none';
      resetVerification = true;
    } else if (typeof body.credential === 'string' && body.credential.trim()) {
      updates.encryptedPayload = encryptCredential(body.credential.trim());
      updates.credentialSource = 'encrypted_vault';
      resetVerification = true;
    }

    if (resetVerification) {
      updates.status = 'unverified';
      updates.verifiedAt = null;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
    }

    await connectDB();
    const updated = await ExternalIntegration.findOneAndUpdate(
      { _id: id, ownerId: user.userId },
      { $set: updates },
      { new: true }
    )
      .select('-__v')
      .lean();

    if (!updated) {
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    return NextResponse.json({ data: updated });
  } catch (err) {
    console.error('Update integration error:', err);
    return NextResponse.json({ error: 'Failed to update integration' }, { status: 500 });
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
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    await connectDB();

    const dependentTool = await CustomTool.findOne({ integrationId: id, ownerId: user.userId })
      .select('_id')
      .lean();
    if (dependentTool) {
      return NextResponse.json(
        { error: 'Cannot delete integration referenced by existing CustomTool records' },
        { status: 409 }
      );
    }

    const deleted = await ExternalIntegration.findOneAndDelete({ _id: id, ownerId: user.userId }).lean();
    if (!deleted) {
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Delete integration error:', err);
    return NextResponse.json({ error: 'Failed to delete integration' }, { status: 500 });
  }
}
