import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  SUPPORTED_CURRENCIES,
  SUBSCRIPTION_CYCLES,
  SUBSCRIPTION_STATUSES,
  type SupportedCurrency,
} from '@/lib/financeValidation';

export interface IFinanceSubscription extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  name: string;
  vendor: string;
  category: string;
  amountMinor: number;
  currency: SupportedCurrency;
  billingCycle: (typeof SUBSCRIPTION_CYCLES)[number];
  nextRenewalDate: string | null;
  status: (typeof SUBSCRIPTION_STATUSES)[number];
  notes: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const FinanceSubscriptionSchema = new Schema<IFinanceSubscription>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    vendor: { type: String, default: '', trim: true, maxlength: 120 },
    category: { type: String, default: 'AI Tool Subscriptions', trim: true, maxlength: 80 },
    amountMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: SUPPORTED_CURRENCIES, default: 'USD' },
    billingCycle: { type: String, enum: SUBSCRIPTION_CYCLES, default: 'Monthly' },
    nextRenewalDate: { type: String, default: null, trim: true, maxlength: 10 },
    status: { type: String, enum: SUBSCRIPTION_STATUSES, default: 'Active' },
    notes: { type: String, default: '', trim: true, maxlength: 1000 },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

FinanceSubscriptionSchema.index({ userId: 1, workspaceId: 1, status: 1, _id: -1 });

export const FinanceSubscription: Model<IFinanceSubscription> =
  mongoose.models.FinanceSubscription ||
  mongoose.model<IFinanceSubscription>('FinanceSubscription', FinanceSubscriptionSchema);
