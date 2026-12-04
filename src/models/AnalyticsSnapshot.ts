import mongoose, { Schema, Document, Model } from 'mongoose';

export type AnalyticsScope = 'account' | 'content' | 'campaign' | 'affiliate';
export type AnalyticsGranularity = 'daily' | 'weekly' | 'monthly';
export type AnalyticsMetricType = 'period_delta' | 'cumulative';
export type AnalyticsSource = 'official_api' | 'manual_import';
export type RevenueSource = 'platform_reported' | 'manual_reported' | 'estimated';

export interface IAnalyticsSnapshot extends Document {
  ownerId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  socialAccountId: mongoose.Types.ObjectId | null;
  platform: string;
  scope: AnalyticsScope;
  externalContentId: string | null;
  projectId: mongoose.Types.ObjectId | null;
  campaignId: mongoose.Types.ObjectId | null;
  affiliateLinkId: mongoose.Types.ObjectId | null;
  granularity: AnalyticsGranularity;
  periodStart: Date;
  periodEnd: Date;
  reportingTimezone: string;
  metricType: AnalyticsMetricType;
  source: AnalyticsSource;
  collectedAt: Date;
  metrics: {
    views: number | null;
    likes: number | null;
    comments: number | null;
    shares: number | null;
    followers: number | null;
    subscribers: number | null;
    impressions: number | null;
    reach: number | null;
    watchTimeSeconds: number | null;
    engagementRate: number | null;
  };
  reportedRevenue: {
    amountMinorUnits: number | null;
    currency: string | null;
    revenueSource: RevenueSource | null;
    confirmedReceived: boolean;
  };
  platformExtras?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Retention Strategy (Documented Only — No Automatic TTL Deletion):
 * - Daily snapshots: retain 365 days after historical aggregation is verified.
 * - Weekly & monthly snapshots: retain indefinitely for year-over-year comparisons.
 */
const AnalyticsSnapshotSchema = new Schema<IAnalyticsSnapshot>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    socialAccountId: { type: Schema.Types.ObjectId, ref: 'SocialAccount', default: null },
    platform: { type: String, required: true, trim: true, lowercase: true, maxlength: 32 },
    scope: { type: String, enum: ['account', 'content', 'campaign', 'affiliate'], required: true },
    externalContentId: { type: String, trim: true, maxlength: 128, default: null },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign', default: null },
    affiliateLinkId: { type: Schema.Types.ObjectId, ref: 'AffiliateLink', default: null },
    granularity: { type: String, enum: ['daily', 'weekly', 'monthly'], required: true },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    reportingTimezone: { type: String, trim: true, maxlength: 64, default: 'UTC' },
    metricType: { type: String, enum: ['period_delta', 'cumulative'], required: true },
    source: { type: String, enum: ['official_api', 'manual_import'], required: true },
    collectedAt: { type: Date, required: true, default: Date.now },
    metrics: {
      views: { type: Number, default: null, min: 0 },
      likes: { type: Number, default: null, min: 0 },
      comments: { type: Number, default: null, min: 0 },
      shares: { type: Number, default: null, min: 0 },
      followers: { type: Number, default: null, min: 0 },
      subscribers: { type: Number, default: null, min: 0 },
      impressions: { type: Number, default: null, min: 0 },
      reach: { type: Number, default: null, min: 0 },
      watchTimeSeconds: { type: Number, default: null, min: 0 },
      engagementRate: { type: Number, default: null, min: 0 },
    },
    reportedRevenue: {
      amountMinorUnits: {
        type: Number,
        default: null,
        min: 0,
        validate: {
          validator: (v: number | null) => v === null || Number.isInteger(v),
          message: 'amountMinorUnits must be an integer (e.g. cents)',
        },
      },
      currency: { type: String, trim: true, uppercase: true, maxlength: 8, default: null },
      revenueSource: { type: String, enum: ['platform_reported', 'manual_reported', 'estimated', null], default: null },
      confirmedReceived: { type: Boolean, default: false, immutable: true },
    },
    platformExtras: {
      type: Schema.Types.Mixed,
      validate: {
        validator: (v: unknown) => !v || JSON.stringify(v).length <= 8000,
        message: 'platformExtras cannot exceed 8000 characters',
      },
    },
  },
  { timestamps: true }
);

AnalyticsSnapshotSchema.pre('validate', function () {
  if (this.periodEnd < this.periodStart) {
    throw new Error('periodEnd must be greater than or equal to periodStart');
  }
  if (this.scope === 'content' && !this.externalContentId) {
    throw new Error('content scope requires externalContentId');
  }
  if ((this.scope === 'account' || this.scope === 'content') && !this.socialAccountId) {
    throw new Error(`${this.scope} scope requires socialAccountId`);
  }
  if (this.scope === 'campaign' && !this.campaignId) {
    throw new Error('campaign scope requires campaignId');
  }
  if (this.scope === 'affiliate' && !this.affiliateLinkId) {
    throw new Error('affiliate scope requires affiliateLinkId');
  }
});

AnalyticsSnapshotSchema.index(
  { ownerId: 1, socialAccountId: 1, scope: 1, externalContentId: 1, granularity: 1, periodStart: 1, metricType: 1 },
  { unique: true, partialFilterExpression: { socialAccountId: { $type: 'objectId' } } }
);
AnalyticsSnapshotSchema.index(
  { ownerId: 1, campaignId: 1, platform: 1, granularity: 1, periodStart: 1, metricType: 1 },
  { unique: true, partialFilterExpression: { scope: 'campaign' } }
);
AnalyticsSnapshotSchema.index(
  { ownerId: 1, affiliateLinkId: 1, platform: 1, granularity: 1, periodStart: 1, metricType: 1 },
  { unique: true, partialFilterExpression: { scope: 'affiliate' } }
);
AnalyticsSnapshotSchema.index({ ownerId: 1, platform: 1, granularity: 1, periodStart: -1 });

export const AnalyticsSnapshot: Model<IAnalyticsSnapshot> =
  mongoose.models.AnalyticsSnapshot ||
  mongoose.model<IAnalyticsSnapshot>('AnalyticsSnapshot', AnalyticsSnapshotSchema);
