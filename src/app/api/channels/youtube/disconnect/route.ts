import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { SocialAccount } from '@/models/SocialAccount';
import { decryptCredential } from '@/lib/integrationSecurity';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const id = body?.accountId;
    if (!id || !mongoose.Types.ObjectId.isValid(String(id))) {
      return NextResponse.json({ error: 'Valid accountId is required' }, { status: 400 });
    }

    await connectDB();
    const account = await SocialAccount.findOne({ _id: id, ownerId: user.userId, platform: 'youtube' });
    if (!account) {
      return NextResponse.json({ error: 'YouTube account not found' }, { status: 404 });
    }

    const tokenToRevoke = account.refreshToken || account.accessToken;
    if (tokenToRevoke && tokenToRevoke.startsWith('v1:')) {
      try {
        const plain = decryptCredential(tokenToRevoke);
        await fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(plain), {
          method: 'POST',
        });
      } catch {
        // Proceed with local revocation even if Google revoke fails
      }
    }

    account.status = 'revoked';
    account.accessToken = 'revoked';
    account.refreshToken = undefined;
    account.tokenExpiresAt = undefined;
    await account.save();

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('YouTube disconnect error:', err instanceof Error ? err.message : 'Unknown');
    return NextResponse.json({ error: 'Failed to disconnect account' }, { status: 500 });
  }
}
