import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { BUILTIN_TOOL_REGISTRY } from '@/models/CustomTool';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  return NextResponse.json({
    data: {
      builtinTools: Array.from(BUILTIN_TOOL_REGISTRY),
      executionModes: ['builtin', 'direct_api', 'mcp', 'smart_redirect', 'manual_import'],
      categories: ['video', 'audio', 'image', 'copywriting', 'research', 'analytics', 'publishing', 'other'],
    },
  });
}
