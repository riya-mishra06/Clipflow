import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { SocialAccount } from '@/models/SocialAccount';
import { encryptCredential } from '@/lib/integrationSecurity';

export const dynamic = 'force-dynamic';

const OAUTH_COOKIE = 'yt_oauth_state';

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const oauthError = searchParams.get('error');

  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(OAUTH_COOKIE)?.value;

  const clearCookie = (res: NextResponse) => {
    res.cookies.set(OAUTH_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
    return res;
  };

  if (oauthError) {
    return clearCookie(NextResponse.redirect(new URL('/channels?error=oauth_denied', req.url)));
  }

  if (!code || !state || !rawCookie) {
    return clearCookie(NextResponse.json({ error: 'Invalid or missing OAuth state' }, { status: 400 }));
  }

  let parsedCookie: { state: string; codeVerifier: string; userId: string; exp: number };
  try {
    parsedCookie = JSON.parse(rawCookie);
  } catch {
    return clearCookie(NextResponse.json({ error: 'Malformed OAuth state' }, { status: 400 }));
  }

  if (
    parsedCookie.state !== state ||
    parsedCookie.userId !== user.userId ||
    Date.now() > parsedCookie.exp
  ) {
    return clearCookie(NextResponse.json({ error: 'Expired or invalid OAuth state' }, { status: 400 }));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    return clearCookie(NextResponse.json({ error: 'Google OAuth is not configured' }, { status: 500 }));
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        code_verifier: parsedCookie.codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      return clearCookie(NextResponse.json({ error: 'Failed to exchange authorization code' }, { status: 400 }));
    }

    const tokenJson = (await tokenRes.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
    };

    const ytRes = await fetch(
      'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true',
      { headers: { Authorization: `Bearer ${tokenJson.access_token}` } }
    );
    if (!ytRes.ok) {
      return clearCookie(NextResponse.json({ error: 'Failed to retrieve YouTube channel' }, { status: 400 }));
    }

    const ytJson = (await ytRes.json()) as {
      items?: Array<{
        id: string;
        snippet?: { title?: string; customUrl?: string };
        statistics?: { subscriberCount?: string; viewCount?: string; videoCount?: string };
      }>;
    };

    const channel = ytJson.items?.[0];
    if (!channel) {
      return clearCookie(NextResponse.redirect(new URL('/channels?error=no_youtube_channel', req.url)));
    }

    await connectDB();

    const encryptedAccess = encryptCredential(tokenJson.access_token);
    const encryptedRefresh = tokenJson.refresh_token ? encryptCredential(tokenJson.refresh_token) : undefined;
    const tokenExpiresAt = tokenJson.expires_in
      ? new Date(Date.now() + tokenJson.expires_in * 1000)
      : undefined;
    const grantedScopes = typeof tokenJson.scope === 'string'
      ? tokenJson.scope.split(/\s+/).filter(Boolean)
      : ['https://www.googleapis.com/auth/youtube.readonly'];

    await SocialAccount.findOneAndUpdate(
      { ownerId: user.userId, platform: 'youtube', channelOrPageId: channel.id },
      {
        $set: {
          accountName: channel.snippet?.title || 'YouTube Channel',
          accessToken: encryptedAccess,
          ...(encryptedRefresh ? { refreshToken: encryptedRefresh } : {}),
          tokenExpiresAt,
          grantedScopes,
          status: 'connected',
          stats: {
            subscribers: channel.statistics?.subscriberCount || '',
            totalViews: channel.statistics?.viewCount || '',
            videoCount: channel.statistics?.videoCount || '',
            lastSyncedAt: new Date(),
          },
        },
      },
      { upsert: true, new: true }
    );

    return clearCookie(NextResponse.redirect(new URL('/channels?connected=youtube', req.url)));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('YouTube OAuth callback failed:', msg);
    return clearCookie(NextResponse.json({ error: 'YouTube OAuth callback failed' }, { status: 500 }));
  }
}
