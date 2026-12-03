import { z } from 'zod';
import mongoose from 'mongoose';

export const PUBLISHING_PLATFORMS = [
  'Instagram Reels',
  'Instagram Posts',
  'Instagram Stories',
  'YouTube Shorts',
  'YouTube Videos',
  'Facebook Posts',
  'Facebook Reels',
  'TikTok',
  'Pinterest',
  'X',
  'LinkedIn',
] as const;

export const SCHEDULED_POST_STATUSES = [
  'Draft',
  'Ready for Review',
  'Ready for Manual Publishing',
  'Planned',
  'Manually Published — User-Reported',
  'Cancelled',
] as const;

export const PLANNER_STATUSES = [
  'Idea',
  'Researching',
  'Script Ready',
  'In Production',
  'Editing',
  'Ready for Export',
  'Ready to Publish',
  'Planned',
  'Published',
] as const;

export const CONTENT_SOURCE_TYPES = [
  'project',
  'asset',
  'ugc',
  'clipping',
  'campaign',
  'affiliate',
  'text',
] as const;

export const REMINDER_MODULES = ['Project', 'Campaign', 'Affiliate', 'Personal'] as const;
export const PRIORITY_LEVELS = ['Low', 'Medium', 'High'] as const;
export const MEDIA_TYPES = ['video', 'image', 'none'] as const;

export const MAX_URL_LENGTH = 2000;

export function isValidIanaTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function isSafeHttpUrl(raw: string): boolean {
  if (!raw || raw.length > MAX_URL_LENGTH) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    return Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const DateYmdSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), 'Invalid calendar date');

const TimeHmSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be valid 00:00–23:59');

const TimezoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .refine(isValidIanaTimeZone, 'Invalid IANA timezone');

const OptionalSafeUrlSchema = z
  .string()
  .trim()
  .max(MAX_URL_LENGTH)
  .refine((v) => v === '' || isSafeHttpUrl(v), {
    message: 'Must be a valid http:// or https:// URL without embedded credentials',
  });

const OptionalObjectIdSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || mongoose.Types.ObjectId.isValid(v), {
    message: 'Invalid ObjectId',
  });

const OptionalIsoDateTimeSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || !Number.isNaN(Date.parse(v)), {
    message: 'Invalid ISO datetime',
  });

export const PlatformOverrideSchema = z
  .object({
    platform: z.enum(PUBLISHING_PLATFORMS),
    title: z.string().trim().max(200).optional(),
    caption: z.string().trim().max(3000).optional(),
    description: z.string().trim().max(5000).optional(),
    hashtags: z.string().trim().max(500).optional(),
    mentions: z.string().trim().max(500).optional(),
    cta: z.string().trim().max(200).optional(),
    affiliateLink: OptionalSafeUrlSchema.optional(),
    disclosure: z.string().trim().max(300).optional(),
    scheduledDate: DateYmdSchema.optional(),
    scheduledTime: TimeHmSchema.optional(),
    status: z.enum(SCHEDULED_POST_STATUSES).default('Planned'),
    publishedUrl: OptionalSafeUrlSchema.optional(),
    publishedAt: OptionalIsoDateTimeSchema.optional(),
  })
  .strict();

const ScheduledPostBaseShape = {
  workspaceId: OptionalObjectIdSchema.optional().nullable(),
  title: z.string().trim().min(1, 'Title is required').max(200),
  platform: z.enum(PUBLISHING_PLATFORMS),
  socialAccountId: OptionalObjectIdSchema.optional().nullable(),
  socialAccountName: z.string().trim().max(120),
  contentSourceType: z.enum(CONTENT_SOURCE_TYPES),
  projectId: OptionalObjectIdSchema.optional().nullable(),
  projectTitle: z.string().trim().max(200),
  campaignId: OptionalObjectIdSchema.optional().nullable(),
  campaignTitle: z.string().trim().max(200),
  productId: OptionalObjectIdSchema.optional().nullable(),
  productTitle: z.string().trim().max(200),
  affiliateLink: OptionalSafeUrlSchema,
  assetId: OptionalObjectIdSchema.optional().nullable(),
  mediaUrl: OptionalSafeUrlSchema,
  mediaType: z.enum(MEDIA_TYPES),
  aspectRatio: z.string().trim().max(20),
  caption: z.string().trim().max(3000),
  description: z.string().trim().max(5000),
  hashtags: z.string().trim().max(500),
  mentions: z.string().trim().max(500),
  cta: z.string().trim().max(200),
  disclosure: z.string().trim().max(300),
  aiDisclosure: z.boolean(),
  scheduledDate: DateYmdSchema,
  scheduledTime: TimeHmSchema,
  timezone: TimezoneSchema,
  status: z.enum(SCHEDULED_POST_STATUSES),
  priority: z.enum(PRIORITY_LEVELS),
  notes: z.string().trim().max(2000),
  publishedUrl: OptionalSafeUrlSchema,
  publishedAt: OptionalIsoDateTimeSchema.nullable().optional(),
  overrides: z.array(PlatformOverrideSchema).max(11),
};

export const ScheduledPostCreateSchema = z
  .object({
    ...ScheduledPostBaseShape,
    socialAccountName: ScheduledPostBaseShape.socialAccountName.default(''),
    contentSourceType: ScheduledPostBaseShape.contentSourceType.default('text'),
    projectTitle: ScheduledPostBaseShape.projectTitle.default(''),
    campaignTitle: ScheduledPostBaseShape.campaignTitle.default(''),
    productTitle: ScheduledPostBaseShape.productTitle.default(''),
    affiliateLink: ScheduledPostBaseShape.affiliateLink.default(''),
    mediaUrl: ScheduledPostBaseShape.mediaUrl.default(''),
    mediaType: ScheduledPostBaseShape.mediaType.default('none'),
    aspectRatio: ScheduledPostBaseShape.aspectRatio.default(''),
    caption: ScheduledPostBaseShape.caption.default(''),
    description: ScheduledPostBaseShape.description.default(''),
    hashtags: ScheduledPostBaseShape.hashtags.default(''),
    mentions: ScheduledPostBaseShape.mentions.default(''),
    cta: ScheduledPostBaseShape.cta.default(''),
    disclosure: ScheduledPostBaseShape.disclosure.default(''),
    aiDisclosure: ScheduledPostBaseShape.aiDisclosure.default(false),
    scheduledTime: ScheduledPostBaseShape.scheduledTime.default('18:00'),
    timezone: ScheduledPostBaseShape.timezone.default('UTC'),
    status: ScheduledPostBaseShape.status.default('Planned'),
    priority: ScheduledPostBaseShape.priority.default('Medium'),
    notes: ScheduledPostBaseShape.notes.default(''),
    publishedUrl: ScheduledPostBaseShape.publishedUrl.default(''),
    overrides: ScheduledPostBaseShape.overrides.default([]),
  })
  .strict();

export const BulkScheduledPostCreateSchema = z
  .object({
    items: z.array(ScheduledPostCreateSchema).min(1).max(30),
  })
  .strict();

export const ScheduledPostPatchSchema = z.object(ScheduledPostBaseShape).partial().strict();

const ContentPlanBaseShape = {
  workspaceId: OptionalObjectIdSchema.optional().nullable(),
  title: z.string().trim().min(1, 'Plan title is required').max(200),
  category: z.string().trim().max(80),
  format: z.string().trim().max(80),
  platform: z.enum(PUBLISHING_PLATFORMS),
  targetDate: DateYmdSchema,
  status: z.enum(PLANNER_STATUSES),
  priority: z.enum(PRIORITY_LEVELS),
  projectId: OptionalObjectIdSchema.optional().nullable(),
  campaignId: OptionalObjectIdSchema.optional().nullable(),
  productId: OptionalObjectIdSchema.optional().nullable(),
  notes: z.string().trim().max(2000),
};

export const ContentPlanCreateSchema = z
  .object({
    ...ContentPlanBaseShape,
    category: ContentPlanBaseShape.category.default('General'),
    format: ContentPlanBaseShape.format.default('Short Video'),
    platform: ContentPlanBaseShape.platform.default('Instagram Reels'),
    status: ContentPlanBaseShape.status.default('Idea'),
    priority: ContentPlanBaseShape.priority.default('Medium'),
    notes: ContentPlanBaseShape.notes.default(''),
  })
  .strict();

export const ContentPlanPatchSchema = z.object(ContentPlanBaseShape).partial().strict();

const CalendarReminderBaseShape = {
  workspaceId: OptionalObjectIdSchema.optional().nullable(),
  title: z.string().trim().min(1, 'Reminder title is required').max(200),
  dueDate: DateYmdSchema,
  dueTime: TimeHmSchema,
  module: z.enum(REMINDER_MODULES),
  priority: z.enum(PRIORITY_LEVELS),
  completed: z.boolean(),
};

export const CalendarReminderCreateSchema = z
  .object({
    ...CalendarReminderBaseShape,
    dueTime: CalendarReminderBaseShape.dueTime.default('09:00'),
    module: CalendarReminderBaseShape.module.default('Personal'),
    priority: CalendarReminderBaseShape.priority.default('Medium'),
    completed: CalendarReminderBaseShape.completed.default(false),
  })
  .strict();

export const CalendarReminderPatchSchema = z.object(CalendarReminderBaseShape).partial().strict();
