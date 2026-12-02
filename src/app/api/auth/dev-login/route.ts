import { NextResponse } from 'next/server';
import { signSessionToken } from '@/lib/auth';

export async function POST() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 });
  }

  const devUser = {
    userId: 'dev-local-user',
    email: 'creator@clipflow.local',
    displayName: 'Local Creator (Dev)',
  };

  const token = signSessionToken(devUser);
  const response = NextResponse.json({ user: devUser });

  response.cookies.set('clipflow_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
