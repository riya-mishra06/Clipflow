import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  SUPPORTED_CURRENCIES,
  GOAL_STATUSES,
  type SupportedCurrency,
} from '@/lib/financeValidation';

export interface IFinanceGoal extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  title: string;
  targetAmountMinor: number;
  currentAmountMinor: number;
  currency: SupportedCurrency;
  targetDate: string | null;
  status: (typeof GOAL_STATUSES)[number];
  notes: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const FinanceGoalSchema = new Schema<IFinanceGoal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    targetAmountMinor: { type: Number, required: true, min: 0 },
    currentAmountMinor: { type: Number, default: 0, min: 0 },
    currency: { type: String, enum: SUPPORTED_CURRENCIES, default: 'USD' },
    targetDate: { type: String, default: null, trim: true, maxlength: 10 },
    status: { type: String, enum: GOAL_STATUSES, default: 'Active' },
    notes: { type: String, default: '', trim: true, maxlength: 1000 },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

FinanceGoalSchema.index({ userId: 1, workspaceId: 1, status: 1, _id: -1 });

export const FinanceGoal: Model<IFinanceGoal> =
  mongoose.models.FinanceGoal ||
  mongoose.model<IFinanceGoal>('FinanceGoal', FinanceGoalSchema);
