import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  SUPPORTED_CURRENCIES,
  INCOME_STATUSES,
  type SupportedCurrency,
} from '@/lib/financeValidation';

export interface IFinancialTransaction extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  type: 'income' | 'expense';
  title: string;
  category: string;
  sourceName: string;
  platform: string;
  projectId: mongoose.Types.ObjectId | null;
  campaignId: mongoose.Types.ObjectId | null;
  affiliateLogId?: mongoose.Types.ObjectId;
  affiliateProduct: string;
  grossAmountMinor: number;
  feesMinor: number | null;
  feesConfirmedZero: boolean;
  currency: SupportedCurrency;
  transactionDate: string;
  expectedPaymentDate: string | null;
  receivedDate: string | null;
  paymentStatus: (typeof INCOME_STATUSES)[number];
  externalRef: string;
  notes: string;
  isCorrectionOrRefund: boolean;
  verification: 'User-Reported — Not Externally Verified';
  sourceOrigin: 'manual_entry' | 'csv_import' | 'json_import';
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const FinancialTransactionSchema = new Schema<IFinancialTransaction>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    type: { type: String, enum: ['income', 'expense'], required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    sourceName: { type: String, default: '', trim: true, maxlength: 120 },
    platform: { type: String, default: '', trim: true, maxlength: 80 },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign', default: null },
    affiliateLogId: { type: Schema.Types.ObjectId, ref: 'AffiliateActivityLog' },
    affiliateProduct: { type: String, default: '', trim: true, maxlength: 200 },
    grossAmountMinor: { type: Number, required: true, min: 0 },
    feesMinor: { type: Number, default: null, min: 0 },
    feesConfirmedZero: { type: Boolean, default: false },
    currency: { type: String, enum: SUPPORTED_CURRENCIES, default: 'USD' },
    transactionDate: { type: String, required: true, trim: true, maxlength: 10 },
    expectedPaymentDate: { type: String, default: null, trim: true, maxlength: 10 },
    receivedDate: { type: String, default: null, trim: true, maxlength: 10 },
    paymentStatus: { type: String, enum: INCOME_STATUSES, default: 'Recorded' },
    externalRef: { type: String, default: '', trim: true, maxlength: 120 },
    notes: { type: String, default: '', trim: true, maxlength: 1500 },
    isCorrectionOrRefund: { type: Boolean, default: false },
    verification: {
      type: String,
      enum: ['User-Reported — Not Externally Verified'],
      default: 'User-Reported — Not Externally Verified',
      immutable: true,
    },
    sourceOrigin: {
      type: String,
      enum: ['manual_entry', 'csv_import', 'json_import'],
      default: 'manual_entry',
    },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

FinancialTransactionSchema.index({ userId: 1, type: 1, transactionDate: -1, _id: -1 });
FinancialTransactionSchema.index({ userId: 1, workspaceId: 1, currency: 1, transactionDate: -1 });
FinancialTransactionSchema.index({ affiliateLogId: 1 }, { unique: true, sparse: true });

export const FinancialTransaction: Model<IFinancialTransaction> =
  mongoose.models.FinancialTransaction ||
  mongoose.model<IFinancialTransaction>('FinancialTransaction', FinancialTransactionSchema);
