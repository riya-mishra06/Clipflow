import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { ExternalIntegration } from '@/models/ExternalIntegration';
import { Workspace } from '@/models/Workspace';
import {
  encryptCredential,
  isAllowedEnvKey,
  validateExternalEndpointUrl,
} from '@/lib/integrationSecurity';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category')?.trim();
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 20) || 20));
    const skip = (page - 1) * limit;

    await connectDB();

    const filter: Record<string, unknown> = { ownerId: user.userId };
    if (category) filter.category = category;

    const [items, total] = await Promise.all([
      ExternalIntegration.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-__v')
        .lean(),
      ExternalIntegration.countDocuments(filter),
    ]);

    return NextResponse.json({
      data: items,
      pagination: { page, limit, total, hasMore: skip + items.length < total },
    });
  } catch (err) {
    console.error('List integrations error:', err);
    return NextResponse.json({ error: 'Failed to list integrations' }, { status: 500 });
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

    let endpointUrl: string | undefined;
    if (typeof body.endpointUrl === 'string' && body.endpointUrl.trim()) {
      try {
        const parsed = await validateExternalEndpointUrl(body.endpointUrl.trim());
        endpointUrl = parsed.toString();
      } catch (e: unknown) {
        return NextResponse.json(
          { error: e instanceof Error ? e.message : 'Invalid endpointUrl' },
          { status: 400 }
        );
      }
    }

    const providerKey = typeof body.providerKey === 'string' ? body.providerKey.trim().toLowerCase() : '';
    const credentialSource = body.credentialSource || 'none';

    if (credentialSource === 'server_env') {
      if (!body.envKeyName || !isAllowedEnvKey(providerKey, String(body.envKeyName))) {
        return NextResponse.json({ error: 'envKeyName is not in the server allowlist' }, { status: 400 });
      }
    }

    let encryptedPayload: string | undefined;
    if (credentialSource === 'encrypted_vault') {
      if (typeof body.credential !== 'string' || !body.credential.trim()) {
        return NextResponse.json({ error: 'credential is required for encrypted_vault' }, { status: 400 });
      }
      encryptedPayload = encryptCredential(body.credential.trim());
    }

    const created = await ExternalIntegration.create({
      ownerId: user.userId,
      workspaceId,
      providerKey,
      displayName: body.displayName,
      category: body.category,
      integrationType: body.integrationType,
      authMethod: body.authMethod,
      credentialSource,
      envKeyName: credentialSource === 'server_env' ? String(body.envKeyName) : undefined,
      encryptedPayload,
      endpointUrl,
      capabilities: Array.isArray(body.capabilities) ? body.capabilities : [],
      pricingTier: 'unknown',
      isEnabled: body.isEnabled !== false,
      status: 'unverified',
      verifiedAt: null,
    });

    return NextResponse.json({ data: created.toJSON() }, { status: 201 });
  } catch (err: unknown) {
    if ((err as { name?: string })?.name === 'ValidationError') {
      return NextResponse.json({ error: 'Invalid integration configuration' }, { status: 400 });
    }
    console.error('Create integration error:', err);
    return NextResponse.json({ error: 'Failed to create integration' }, { status: 500 });
  }
}
