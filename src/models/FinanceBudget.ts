import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  SUPPORTED_CURRENCIES,
  BUDGET_PERIODS,
  type SupportedCurrency,
} from '@/lib/financeValidation';

export interface IFinanceBudget extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  name: string;
  category: string;
  limitMinor: number;
  currency: SupportedCurrency;
  period: (typeof BUDGET_PERIODS)[number];
  alertThresholdPercent: number;
  notes: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const FinanceBudgetSchema = new Schema<IFinanceBudget>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    limitMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: SUPPORTED_CURRENCIES, default: 'USD' },
    period: { type: String, enum: BUDGET_PERIODS, default: 'Monthly' },
    alertThresholdPercent: { type: Number, default: 80, min: 1, max: 100 },
    notes: { type: String, default: '', trim: true, maxlength: 1000 },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

FinanceBudgetSchema.index({ userId: 1, workspaceId: 1, category: 1, _id: -1 });

export const FinanceBudget: Model<IFinanceBudget> =
  mongoose.models.FinanceBudget ||
  mongoose.model<IFinanceBudget>('FinanceBudget', FinanceBudgetSchema);
