import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  PUBLISHING_PLATFORMS,
  SCHEDULED_POST_STATUSES,
  CONTENT_SOURCE_TYPES,
  PRIORITY_LEVELS,
  MEDIA_TYPES,
} from '@/lib/calendarValidation';

export interface IPlatformOverride {
  platform: (typeof PUBLISHING_PLATFORMS)[number];
  title?: string;
  caption?: string;
  description?: string;
  hashtags?: string;
  mentions?: string;
  cta?: string;
  affiliateLink?: string;
  disclosure?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  status: (typeof SCHEDULED_POST_STATUSES)[number];
  publishedUrl?: string;
  publishedAt?: string;
}

export interface IScheduledPost extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  title: string;
  platform: (typeof PUBLISHING_PLATFORMS)[number];
  socialAccountId: mongoose.Types.ObjectId | null;
  socialAccountName: string;
  contentSourceType: (typeof CONTENT_SOURCE_TYPES)[number];
  projectId: mongoose.Types.ObjectId | null;
  projectTitle: string;
  campaignId: mongoose.Types.ObjectId | null;
  campaignTitle: string;
  productId: mongoose.Types.ObjectId | null;
  productTitle: string;
  affiliateLink: string;
  assetId: mongoose.Types.ObjectId | null;
  mediaUrl: string;
  mediaType: (typeof MEDIA_TYPES)[number];
  aspectRatio: string;
  caption: string;
  description: string;
  hashtags: string;
  mentions: string;
  cta: string;
  disclosure: string;
  aiDisclosure: boolean;
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  status: (typeof SCHEDULED_POST_STATUSES)[number];
  priority: (typeof PRIORITY_LEVELS)[number];
  notes: string;
  publishedUrl: string;
  publishedAt: Date | null;
  overrides: IPlatformOverride[];
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const PlatformOverrideSchema = new Schema<IPlatformOverride>(
  {
    platform: { type: String, enum: PUBLISHING_PLATFORMS, required: true },
    title: { type: String, trim: true, maxlength: 200 },
    caption: { type: String, trim: true, maxlength: 3000 },
    description: { type: String, trim: true, maxlength: 5000 },
    hashtags: { type: String, trim: true, maxlength: 500 },
    mentions: { type: String, trim: true, maxlength: 500 },
    cta: { type: String, trim: true, maxlength: 200 },
    affiliateLink: { type: String, trim: true, maxlength: 2000 },
    disclosure: { type: String, trim: true, maxlength: 300 },
    scheduledDate: { type: String, trim: true, maxlength: 10 },
    scheduledTime: { type: String, trim: true, maxlength: 5 },
    status: { type: String, enum: SCHEDULED_POST_STATUSES, default: 'Planned' },
    publishedUrl: { type: String, trim: true, maxlength: 2000 },
    publishedAt: { type: String, trim: true, maxlength: 40 },
  },
  { _id: false }
);

const ScheduledPostSchema = new Schema<IScheduledPost>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    platform: { type: String, enum: PUBLISHING_PLATFORMS, required: true },
    socialAccountId: { type: Schema.Types.ObjectId, ref: 'SocialAccount', default: null },
    socialAccountName: { type: String, default: '', trim: true, maxlength: 120 },
    contentSourceType: { type: String, enum: CONTENT_SOURCE_TYPES, default: 'text' },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    projectTitle: { type: String, default: '', trim: true, maxlength: 200 },
    campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign', default: null },
    campaignTitle: { type: String, default: '', trim: true, maxlength: 200 },
    productId: { type: Schema.Types.ObjectId, ref: 'AffiliateItem', default: null },
    productTitle: { type: String, default: '', trim: true, maxlength: 200 },
    affiliateLink: { type: String, default: '', trim: true, maxlength: 2000 },
    assetId: { type: Schema.Types.ObjectId, ref: 'Asset', default: null },
    mediaUrl: { type: String, default: '', trim: true, maxlength: 2000 },
    mediaType: { type: String, enum: MEDIA_TYPES, default: 'none' },
    aspectRatio: { type: String, default: '', trim: true, maxlength: 20 },
    caption: { type: String, default: '', trim: true, maxlength: 3000 },
    description: { type: String, default: '', trim: true, maxlength: 5000 },
    hashtags: { type: String, default: '', trim: true, maxlength: 500 },
    mentions: { type: String, default: '', trim: true, maxlength: 500 },
    cta: { type: String, default: '', trim: true, maxlength: 200 },
    disclosure: { type: String, default: '', trim: true, maxlength: 300 },
    aiDisclosure: { type: Boolean, default: false },
    scheduledDate: { type: String, required: true, trim: true, maxlength: 10 },
    scheduledTime: { type: String, required: true, trim: true, maxlength: 5, default: '18:00' },
    timezone: { type: String, required: true, trim: true, maxlength: 60, default: 'UTC' },
    status: { type: String, enum: SCHEDULED_POST_STATUSES, default: 'Planned' },
    priority: { type: String, enum: PRIORITY_LEVELS, default: 'Medium' },
    notes: { type: String, default: '', trim: true, maxlength: 2000 },
    publishedUrl: { type: String, default: '', trim: true, maxlength: 2000 },
    publishedAt: { type: Date, default: null },
    overrides: {
      type: [PlatformOverrideSchema],
      default: [],
      validate: [(arr: unknown[]) => arr.length <= 11, 'Maximum 11 platform overrides'],
    },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

ScheduledPostSchema.index({ userId: 1, scheduledDate: 1, scheduledTime: 1, _id: -1 });
ScheduledPostSchema.index({ userId: 1, workspaceId: 1, status: 1, scheduledDate: 1 });

export const ScheduledPost: Model<IScheduledPost> =
  mongoose.models.ScheduledPost ||
  mongoose.model<IScheduledPost>('ScheduledPost', ScheduledPostSchema);
