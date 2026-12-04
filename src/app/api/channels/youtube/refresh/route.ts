import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { SocialAccount } from '@/models/SocialAccount';
import { decryptCredential, encryptCredential } from '@/lib/integrationSecurity';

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
    if (!account.refreshToken) {
      return NextResponse.json({ error: 'No refresh token available; please reconnect' }, { status: 400 });
    }

    const refreshToken = decryptCredential(account.refreshToken);
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID || '',
        client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });

    if (!tokenRes.ok) {
      account.status = 'expired';
      await account.save();
      return NextResponse.json({ error: 'Token refresh failed; please reconnect' }, { status: 401 });
    }

    const tokenJson = (await tokenRes.json()) as { access_token: string; expires_in?: number };
    account.accessToken = encryptCredential(tokenJson.access_token);
    account.tokenExpiresAt = tokenJson.expires_in
      ? new Date(Date.now() + tokenJson.expires_in * 1000)
      : undefined;
    account.status = 'connected';
    await account.save();

    return NextResponse.json({
      data: { id: account._id, status: account.status, tokenExpiresAt: account.tokenExpiresAt },
    });
  } catch (err) {
    console.error('YouTube token refresh error:', err instanceof Error ? err.message : 'Unknown');
    return NextResponse.json({ error: 'Failed to refresh token' }, { status: 500 });
  }
}
