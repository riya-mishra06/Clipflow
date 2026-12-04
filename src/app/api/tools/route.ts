import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { CustomTool } from '@/models/CustomTool';
import { ExternalIntegration } from '@/models/ExternalIntegration';
import { Workspace } from '@/models/Workspace';
import { validateExternalEndpointUrl } from '@/lib/integrationSecurity';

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
    const category = searchParams.get('category')?.trim();
    const q = (searchParams.get('q') || '').trim().slice(0, 100);
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 20) || 20));
    const skip = (page - 1) * limit;

    await connectDB();

    const filter: Record<string, unknown> = { ownerId: user.userId };
    if (category) filter.category = category;
    if (q) {
      filter.name = { $regex: escapeRegex(q), $options: 'i' };
    }

    const [items, total] = await Promise.all([
      CustomTool.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-__v')
        .lean(),
      CustomTool.countDocuments(filter),
    ]);

    return NextResponse.json({
      data: items,
      pagination: { page, limit, total, hasMore: skip + items.length < total },
    });
  } catch (err) {
    console.error('List custom tools error:', err);
    return NextResponse.json({ error: 'Failed to list tools' }, { status: 500 });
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

    let integrationId: mongoose.Types.ObjectId | null = null;
    if (body.integrationId) {
      if (!mongoose.Types.ObjectId.isValid(String(body.integrationId))) {
        return NextResponse.json({ error: 'Invalid integrationId' }, { status: 400 });
      }
      const integration = await ExternalIntegration.findOne({
        _id: body.integrationId,
        ownerId: user.userId,
      })
        .select('_id')
        .lean();
      if (!integration) {
        return NextResponse.json({ error: 'Integration not found or unauthorized' }, { status: 404 });
      }
      integrationId = new mongoose.Types.ObjectId(String(body.integrationId));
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

    const created = await CustomTool.create({
      ownerId: user.userId,
      workspaceId,
      toolKey: body.toolKey,
      name: body.name,
      description: body.description,
      category: body.category,
      executionMode: body.executionMode,
      integrationId,
      mcpToolName: body.mcpToolName,
      endpointUrl,
      httpMethod: body.httpMethod || 'POST',
      inputSchema: body.inputSchema,
      outputSchema: body.outputSchema,
      promptTemplate: body.promptTemplate,
      supportedMediaTypes: Array.isArray(body.supportedMediaTypes) ? body.supportedMediaTypes : [],
      requiredPermissions: Array.isArray(body.requiredPermissions) ? body.requiredPermissions : [],
      requiresHumanApproval: body.requiresHumanApproval !== false,
      estimatedCostUsd: body.estimatedCostUsd ?? null,
      isEnabled: body.isEnabled !== false,
      status: 'unverified',
      version: typeof body.version === 'string' ? body.version : '1.0.0',
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: unknown) {
    if ((err as { code?: number })?.code === 11000) {
      return NextResponse.json({ error: 'Duplicate toolKey in this workspace' }, { status: 409 });
    }
    if ((err as { name?: string })?.name === 'ValidationError' || err instanceof Error) {
      const msg = err instanceof Error ? err.message : 'Invalid tool configuration';
      if (msg.includes('Builtin') || msg.includes('executionMode') || msg.includes('Schema') || (err as { name?: string })?.name === 'ValidationError') {
        return NextResponse.json({ error: msg }, { status: 400 });
      }
    }
    console.error('Create custom tool error:', err);
    return NextResponse.json({ error: 'Failed to create tool' }, { status: 500 });
  }
}
