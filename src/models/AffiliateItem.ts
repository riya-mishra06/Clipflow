import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  SUPPORTED_CURRENCIES,
  COMMISSION_MODELS,
  AVAILABILITY_STATUSES,
  WORKFLOW_STATUSES,
  PRIORITY_LEVELS,
  type SupportedCurrency,
} from '@/lib/affiliateValidation';

export interface IAffiliateItem extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  title: string;
  brand: string;
  merchant: string;
  category: string;
  description: string;
  productUrl: string;
  normalizedProductUrl?: string;
  imageUrl: string;
  affiliateSource: string;
  affiliateProgram: string;
  priceMinor: number | null;
  originalPriceMinor: number | null;
  currency: SupportedCurrency;
  commissionModel: (typeof COMMISSION_MODELS)[number];
  commissionPercent: number | null;
  fixedCommissionMinor: number | null;
  commissionCurrency: SupportedCurrency;
  attributionDays: number | null;
  availability: (typeof AVAILABILITY_STATUSES)[number];
  offerExpiry: Date | null;
  eligibleCountries: string;
  promotionalRestrictions: string;
  workflowStatus: (typeof WORKFLOW_STATUSES)[number];
  priority: (typeof PRIORITY_LEVELS)[number];
  isSaved: boolean;
  collectionIds: mongoose.Types.ObjectId[];
  tags: string[];
  notes: string;
  targetAudience: string;
  plannedPlatform: string;
  dataOrigin: 'User-Provided' | 'URL-Ingested' | 'Manually-Reported';
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const AffiliateItemSchema = new Schema<IAffiliateItem>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    brand: { type: String, default: '', trim: true, maxlength: 100 },
    merchant: { type: String, default: '', trim: true, maxlength: 100 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    productUrl: { type: String, default: '', trim: true, maxlength: 2000 },
    normalizedProductUrl: { type: String, trim: true, maxlength: 2000 },
    imageUrl: { type: String, default: '', trim: true, maxlength: 2000 },
    affiliateSource: { type: String, required: true, trim: true, maxlength: 80 },
    affiliateProgram: { type: String, default: '', trim: true, maxlength: 120 },
    priceMinor: { type: Number, default: null, min: 0 },
    originalPriceMinor: { type: Number, default: null, min: 0 },
    currency: { type: String, enum: SUPPORTED_CURRENCIES, default: 'INR' },
    commissionModel: { type: String, enum: COMMISSION_MODELS, default: 'Percentage' },
    commissionPercent: { type: Number, default: null, min: 0, max: 100 },
    fixedCommissionMinor: { type: Number, default: null, min: 0 },
    commissionCurrency: { type: String, enum: SUPPORTED_CURRENCIES, default: 'INR' },
    attributionDays: { type: Number, default: null, min: 0, max: 3650 },
    availability: { type: String, enum: AVAILABILITY_STATUSES, default: 'Unknown' },
    offerExpiry: { type: Date, default: null },
    eligibleCountries: { type: String, default: '', trim: true, maxlength: 200 },
    promotionalRestrictions: { type: String, default: '', trim: true, maxlength: 500 },
    workflowStatus: { type: String, enum: WORKFLOW_STATUSES, default: 'Saved' },
    priority: { type: String, enum: PRIORITY_LEVELS, default: 'Medium' },
    isSaved: { type: Boolean, default: true },
    collectionIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'AffiliateCollection' }],
      default: [],
      validate: [(arr: unknown[]) => arr.length <= 20, 'Maximum 20 collections per product'],
    },
    tags: {
      type: [{ type: String, trim: true, maxlength: 40 }],
      default: [],
      validate: [(arr: unknown[]) => arr.length <= 20, 'Maximum 20 tags per product'],
    },
    notes: { type: String, default: '', trim: true, maxlength: 3000 },
    targetAudience: { type: String, default: '', trim: true, maxlength: 200 },
    plannedPlatform: { type: String, default: '', trim: true, maxlength: 60 },
    dataOrigin: {
      type: String,
      enum: ['User-Provided', 'URL-Ingested', 'Manually-Reported'],
      default: 'User-Provided',
    },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

AffiliateItemSchema.index({ userId: 1, workflowStatus: 1, updatedAt: -1, _id: -1 });
AffiliateItemSchema.index({ userId: 1, workspaceId: 1, updatedAt: -1, _id: -1 });
AffiliateItemSchema.index(
  { userId: 1, normalizedProductUrl: 1 },
  {
    unique: true,
    partialFilterExpression: { normalizedProductUrl: { $type: 'string', $gt: '' } },
  }
);

export const AffiliateItem: Model<IAffiliateItem> =
  mongoose.models.AffiliateItem ||
  mongoose.model<IAffiliateItem>('AffiliateItem', AffiliateItemSchema);
