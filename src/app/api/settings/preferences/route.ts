import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { User } from '@/models/User';
import { UserSettings, type IUserSettings } from '@/models/UserSettings';
import { Workspace } from '@/models/Workspace';
import { SocialAccount } from '@/models/SocialAccount';

export const dynamic = 'force-dynamic';

const ALLOWED_LANDING_PAGES = [
  '/',
  '/projects',
  '/ai-assistant',
  '/clipping',
  '/ugc',
  '/calendar',
  '/analytics',
  '/earnings',
  '/jobs',
  '/learning',
  '/settings',
] as const;

const ALLOWED_PLATFORMS = ['YouTube', 'Instagram', 'TikTok', 'Facebook', 'LinkedIn', 'X'] as const;
const ALLOWED_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

function isValidIanaTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const GeneralSchema = z
  .object({
    language: z.enum(['English', 'Hindi', 'Spanish']),
    dateFormat: z.enum(['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY']),
    timeFormat: z.enum(['24-hour', '12-hour']),
    preferredCurrency: z.enum(['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY']),
    defaultLandingPage: z.enum(ALLOWED_LANDING_PAGES),
    preferredWorkspaceId: z.string().trim().max(40),
    appearanceLabel: z.string().trim().min(1).max(60),
    layoutDensity: z.enum(['Comfortable', 'Compact']),
    reducedMotionPref: z.boolean(),
  })
  .partial()
  .strict();

const ContentDefaultsSchema = z
  .object({
    aspectRatio: z.enum(['9:16', '16:9', '1:1', '4:5']),
    resolution: z.enum(['1080p', '720p', '4K']),
    frameRate: z.enum(['30fps', '60fps']),
    defaultDurationSec: z.number().int().min(5).max(3600),
    exportFormat: z.enum(['MP4', 'MOV']),
    captionStyle: z.string().trim().min(1).max(60),
    subtitleLanguage: z.string().trim().min(1).max(40),
    contentLanguage: z.string().trim().min(1).max(40),
    aiWritingTone: z.string().trim().min(1).max(60),
    scriptFormat: z.string().trim().min(1).max(60),
    thumbnailPreference: z.string().trim().min(1).max(60),
    audioPreference: z.string().trim().min(1).max(60),
    brandPrimaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color'),
    contentCategory: z.string().trim().min(1).max(60),
  })
  .partial()
  .strict();

const PublishingDefaultsSchema = z
  .object({
    preferredPlatforms: z
      .array(z.enum(ALLOWED_PLATFORMS))
      .max(6)
      .refine((arr) => new Set(arr).size === arr.length, 'Duplicate platforms are not allowed'),
    defaultSocialAccountId: z.string().trim().max(40),
    postingTimezone: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .refine(isValidIanaTimeZone, 'Invalid IANA timezone'),
    preferredPostingDays: z
      .array(z.enum(ALLOWED_DAYS))
      .max(7)
      .refine((arr) => new Set(arr).size === arr.length, 'Duplicate posting days are not allowed'),
    preferredPostingTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Posting time must be valid 00:00–23:59'),
    defaultCaptionTemplate: z.string().trim().max(500),
    defaultHashtags: z.string().trim().max(300),
    defaultDisclosureText: z.string().trim().max(120),
    defaultVisibility: z.enum(['Public', 'Unlisted', 'Private']),
    manualPublishOnly: z.boolean(),
  })
  .partial()
  .strict();

const ExtendedNotificationsSchema = z
  .object({
    notifyJobComplete: z.boolean(),
    notifyJobFailed: z.boolean(),
    notifyBudgetAlert: z.boolean(),
    notifySocialIssue: z.boolean(),
    notifyCampaignReminders: z.boolean(),
    notifyPublishingReminders: z.boolean(),
    notifyLearningReminders: z.boolean(),
    notifySubscriptionReminders: z.boolean(),
    notifyChannelInApp: z.boolean(),
  })
  .partial()
  .strict();

const PrivacySchema = z
  .object({
    profileVisibility: z.enum(['Private', 'Workspace']),
    aiProcessingNoteAccepted: z.boolean(),
  })
  .partial()
  .strict();

const PatchPreferencesSchema = z
  .object({
    general: GeneralSchema.optional(),
    contentDefaults: ContentDefaultsSchema.optional(),
    publishingDefaults: PublishingDefaultsSchema.optional(),
    extendedNotifications: ExtendedNotificationsSchema.optional(),
    privacy: PrivacySchema.optional(),
  })
  .strict();

function toSafeResponse(doc: IUserSettings) {
  return {
    schemaVersion: doc.schemaVersion,
    general: doc.general,
    contentDefaults: doc.contentDefaults,
    publishingDefaults: doc.publishingDefaults,
    extendedNotifications: doc.extendedNotifications,
    privacy: doc.privacy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function getOrInitUserSettings(userId: string) {
  try {
    return await UserSettings.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId, schemaVersion: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (err: unknown) {
    if ((err as { code?: number })?.code === 11000) {
      return await UserSettings.findOne({ userId });
    }
    throw err;
  }
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || !mongoose.Types.ObjectId.isValid(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    await connectDB();
    const userExists = await User.exists({ _id: user.userId });
    if (!userExists) {
      return NextResponse.json({ error: 'Authenticated user not found' }, { status: 401 });
    }

    const doc = await getOrInitUserSettings(user.userId);
    if (!doc) {
      return NextResponse.json({ error: 'Failed to initialize preferences' }, { status: 500 });
    }
    return NextResponse.json({ data: toSafeResponse(doc) });
  } catch (err) {
    console.error('Fetch preferences error:', err);
    return NextResponse.json({ error: 'Failed to load preferences' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !mongoose.Types.ObjectId.isValid(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = PatchPreferencesSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Invalid preferences payload';
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const setOps: Record<string, unknown> = {};
    const addNested = (prefix: string, obj?: Record<string, unknown>) => {
      if (!obj) return;
      for (const [k, v] of Object.entries(obj)) {
        if (v !== undefined) setOps[`${prefix}.${k}`] = v;
      }
    };

    addNested('general', parsed.data.general as Record<string, unknown> | undefined);
    addNested('contentDefaults', parsed.data.contentDefaults as Record<string, unknown> | undefined);
    addNested('publishingDefaults', parsed.data.publishingDefaults as Record<string, unknown> | undefined);
    addNested('extendedNotifications', parsed.data.extendedNotifications as Record<string, unknown> | undefined);
    addNested('privacy', parsed.data.privacy as Record<string, unknown> | undefined);

    if (Object.keys(setOps).length === 0) {
      return NextResponse.json(
        { error: 'At least one preference field is required' },
        { status: 400 }
      );
    }

    await connectDB();
    const userExists = await User.exists({ _id: user.userId });
    if (!userExists) {
      return NextResponse.json({ error: 'Authenticated user not found' }, { status: 401 });
    }

    const wsId = parsed.data.general?.preferredWorkspaceId;
    if (wsId) {
      if (!mongoose.Types.ObjectId.isValid(wsId)) {
        return NextResponse.json({ error: 'Invalid workspace ID' }, { status: 400 });
      }
      const ownedWs = await Workspace.exists({ _id: wsId, ownerId: user.userId });
      if (!ownedWs) {
        return NextResponse.json({ error: 'Workspace not found or unauthorized' }, { status: 403 });
      }
    }

    const accId = parsed.data.publishingDefaults?.defaultSocialAccountId;
    if (accId) {
      if (!mongoose.Types.ObjectId.isValid(accId)) {
        return NextResponse.json({ error: 'Invalid social account ID' }, { status: 400 });
      }
      const ownedAcc = await SocialAccount.exists({ _id: accId, ownerId: user.userId });
      if (!ownedAcc) {
        return NextResponse.json({ error: 'Social account not found or unauthorized' }, { status: 403 });
      }
    }

    await getOrInitUserSettings(user.userId);
    const updated = await UserSettings.findOneAndUpdate(
      { userId: user.userId },
      { $set: setOps },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json({ error: 'Preferences record not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: toSafeResponse(updated) });
  } catch (err) {
    console.error('Update preferences error:', err);
    return NextResponse.json({ error: 'Failed to save preferences' }, { status: 500 });
  }
}
