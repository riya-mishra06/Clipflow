import mongoose, { Schema, Document, Model } from 'mongoose';
import { LINK_STATUSES } from '@/lib/affiliateValidation';

export interface IAffiliateLink extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  productId: mongoose.Types.ObjectId | null;
  projectId: mongoose.Types.ObjectId | null;
  nickname: string;
  affiliateSource: string;
  merchant: string;
  originalUrl: string;
  trackingUrl: string;
  trackingId: string;
  platform: string;
  status: (typeof LINK_STATUSES)[number];
  expiresAt: Date | null;
  verificationState: 'User-Entered (Unverified)';
  notes: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const AffiliateLinkSchema = new Schema<IAffiliateLink>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    productId: { type: Schema.Types.ObjectId, ref: 'AffiliateItem', default: null },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    nickname: { type: String, required: true, trim: true, maxlength: 120 },
    affiliateSource: { type: String, required: true, trim: true, maxlength: 80 },
    merchant: { type: String, default: '', trim: true, maxlength: 100 },
    originalUrl: { type: String, default: '', trim: true, maxlength: 2000 },
    trackingUrl: { type: String, required: true, trim: true, maxlength: 2000 },
    trackingId: { type: String, default: '', trim: true, maxlength: 120 },
    platform: { type: String, default: 'Instagram', trim: true, maxlength: 60 },
    status: { type: String, enum: LINK_STATUSES, default: 'Active' },
    expiresAt: { type: Date, default: null },
    verificationState: {
      type: String,
      enum: ['User-Entered (Unverified)'],
      default: 'User-Entered (Unverified)',
      immutable: true,
    },
    notes: { type: String, default: '', trim: true, maxlength: 1000 },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

AffiliateLinkSchema.index({ userId: 1, productId: 1, status: 1, createdAt: -1, _id: -1 });
AffiliateLinkSchema.index({ userId: 1, workspaceId: 1, status: 1, createdAt: -1, _id: -1 });
AffiliateLinkSchema.index({ userId: 1, trackingUrl: 1 }, { unique: true });

export const AffiliateLink: Model<IAffiliateLink> =
  mongoose.models.AffiliateLink ||
  mongoose.model<IAffiliateLink>('AffiliateLink', AffiliateLinkSchema);
