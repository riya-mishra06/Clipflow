import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { validateExternalFeedUrl } from '@/lib/security';
import { inspectExternalUrlMetadata, isValidAuthenticatedUserId } from '../_helpers';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const rawUrl = String(body?.url || '').trim();
    if (!rawUrl) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    try {
      validateExternalFeedUrl(rawUrl);
    } catch (err: any) {
      return NextResponse.json({ error: err?.message || 'Invalid or unsafe URL' }, { status: 400 });
    }

    const metadata = await inspectExternalUrlMetadata(rawUrl);
    return NextResponse.json({ data: metadata });
  } catch (err: any) {
    console.error('Inspect external URL error:', err);
    return NextResponse.json({ error: 'Failed to inspect URL' }, { status: 500 });
  }
}
