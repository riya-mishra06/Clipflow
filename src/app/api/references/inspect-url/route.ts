import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Reference } from '@/models/Reference';
import { validateExternalFeedUrl } from '@/lib/security';
import { inspectReferenceUrl, isValidAuthenticatedUserId, ownerIdFilter } from '../_helpers';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    await connectDB();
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

    const existing = await Reference.findOne({
      ownerId: ownerIdFilter(user.userId),
      sourceUrl: rawUrl,
      archivedAt: null,
    })
      .select('_id title')
      .lean();

    const metadata = await inspectReferenceUrl(rawUrl);
    return NextResponse.json({
      data: metadata,
      duplicateReference: existing ? { _id: String(existing._id), title: existing.title } : null,
    });
  } catch (err: any) {
    console.error('Inspect reference URL error:', err);
    return NextResponse.json({ error: 'Failed to inspect URL' }, { status: 500 });
  }
}
