import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { DEV_LOCAL_USER_ID, signSessionToken } from '@/lib/auth';

const DEV_EMAIL = 'dev-local@clipflow.local';
const DEV_DISPLAY_NAME = 'Local Creator (Dev)';

export async function POST() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 });
  }

  try {
    await connectDB();

    let devDoc: { _id: { toString(): string }; email: string; displayName: string } | null =
      await User.findById(DEV_LOCAL_USER_ID).select('_id email displayName').lean();

    if (!devDoc) {
      const emailOwner = await User.findOne({ email: DEV_EMAIL }).select('_id').lean();
      if (emailOwner && emailOwner._id.toString() !== DEV_LOCAL_USER_ID) {
        return NextResponse.json(
          { error: 'Development email conflicts with an existing user record' },
          { status: 409 }
        );
      }

      try {
        const created = await User.create({
          _id: DEV_LOCAL_USER_ID,
          email: DEV_EMAIL,
          displayName: DEV_DISPLAY_NAME,
          passwordHash: 'dev-local-non-loginable-hash',
          role: 'creator',
          timeZone: 'UTC',
        });
        devDoc = {
          _id: created._id,
          email: created.email,
          displayName: created.displayName,
        };
      } catch (createErr: unknown) {
        // Handle concurrent dev-login race on _id; fail on unexpected errors or email conflict
        const errCode = (createErr as { code?: number })?.code;
        if (errCode === 11000) {
          devDoc = await User.findById(DEV_LOCAL_USER_ID).select('_id email displayName').lean();
          if (!devDoc) {
            return NextResponse.json(
              { error: 'Development user creation conflicted with an existing record' },
              { status: 409 }
            );
          }
        } else {
          throw createErr;
        }
      }
    }

    if (!devDoc) {
      return NextResponse.json(
        { error: 'Failed to verify development user record' },
        { status: 500 }
      );
    }

    const devUser = {
      userId: devDoc._id.toString(),
      email: devDoc.email,
      displayName: devDoc.displayName,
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
  } catch (err) {
    console.error('Dev login error:', err);
    return NextResponse.json(
      { error: 'Failed to initialize development session' },
      { status: 500 }
    );
  }
}
