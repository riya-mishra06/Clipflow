import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  SUPPORTED_CURRENCIES,
  COMMISSION_STATUSES,
  type SupportedCurrency,
} from '@/lib/affiliateValidation';

export interface ICorrectionHistoryEntry {
  changedAt: Date;
  previousStatus: string;
  nextStatus: string;
  previousAmountMinor: number | null;
  nextAmountMinor: number | null;
  reason: string;
}

export interface IAffiliateActivityLog extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  productId: mongoose.Types.ObjectId | null;
  linkId: mongoose.Types.ObjectId | null;
  recordType: 'performance' | 'commission';
  reportingMode: 'incremental' | 'cumulative_snapshot';
  recordDate: Date;
  periodEndDate: Date | null;
  paymentReceivedDate: Date | null;
  externalReference: string;
  productTitleSnapshot: string;
  affiliateSource: string;
  platform: string;
  views: number | null;
  clicks: number | null;
  conversions: number | null;
  orders: number | null;
  returnedOrders: number | null;
  orderValueMinor: number | null;
  commissionAmountMinor: number | null;
  currency: SupportedCurrency;
  commissionStatus: (typeof COMMISSION_STATUSES)[number];
  correctionHistory: ICorrectionHistoryEntry[];
  dataOrigin: 'Manually Reported' | 'User-Reported';
  notes: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const CorrectionHistorySchema = new Schema<ICorrectionHistoryEntry>(
  {
    changedAt: { type: Date, required: true, default: Date.now },
    previousStatus: { type: String, required: true, maxlength: 60 },
    nextStatus: { type: String, required: true, maxlength: 60 },
    previousAmountMinor: { type: Number, default: null },
    nextAmountMinor: { type: Number, default: null },
    reason: { type: String, default: '', trim: true, maxlength: 240 },
  },
  { _id: false }
);

const AffiliateActivityLogSchema = new Schema<IAffiliateActivityLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    productId: { type: Schema.Types.ObjectId, ref: 'AffiliateItem', default: null },
    linkId: { type: Schema.Types.ObjectId, ref: 'AffiliateLink', default: null },
    recordType: { type: String, enum: ['performance', 'commission'], required: true },
    reportingMode: {
      type: String,
      enum: ['incremental', 'cumulative_snapshot'],
      default: 'incremental',
    },
    recordDate: { type: Date, required: true },
    periodEndDate: { type: Date, default: null },
    paymentReceivedDate: { type: Date, default: null },
    externalReference: { type: String, default: '', trim: true, maxlength: 120 },
    productTitleSnapshot: { type: String, required: true, trim: true, maxlength: 200 },
    affiliateSource: { type: String, required: true, trim: true, maxlength: 80 },
    platform: { type: String, default: '', trim: true, maxlength: 60 },
    views: { type: Number, default: null, min: 0 },
    clicks: { type: Number, default: null, min: 0 },
    conversions: { type: Number, default: null, min: 0 },
    orders: { type: Number, default: null, min: 0 },
    returnedOrders: { type: Number, default: null, min: 0 },
    orderValueMinor: { type: Number, default: null, min: 0 },
    commissionAmountMinor: { type: Number, default: null, min: 0 },
    currency: { type: String, enum: SUPPORTED_CURRENCIES, default: 'INR' },
    commissionStatus: { type: String, enum: COMMISSION_STATUSES, default: 'User-Reported' },
    correctionHistory: {
      type: [CorrectionHistorySchema],
      default: [],
      validate: [(arr: unknown[]) => arr.length <= 50, 'Maximum 50 correction entries'],
    },
    dataOrigin: {
      type: String,
      enum: ['Manually Reported', 'User-Reported'],
      default: 'Manually Reported',
    },
    notes: { type: String, default: '', trim: true, maxlength: 1000 },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

AffiliateActivityLogSchema.index({ userId: 1, recordType: 1, recordDate: -1, _id: -1 });
AffiliateActivityLogSchema.index({ userId: 1, productId: 1, recordDate: -1, _id: -1 });
AffiliateActivityLogSchema.index({ userId: 1, linkId: 1, recordDate: -1, _id: -1 });

export const AffiliateActivityLog: Model<IAffiliateActivityLog> =
  mongoose.models.AffiliateActivityLog ||
  mongoose.model<IAffiliateActivityLog>('AffiliateActivityLog', AffiliateActivityLogSchema);
