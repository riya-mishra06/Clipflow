import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  PUBLISHING_PLATFORMS,
  PLANNER_STATUSES,
  PRIORITY_LEVELS,
} from '@/lib/calendarValidation';

export interface IContentPlan extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  title: string;
  category: string;
  format: string;
  platform: (typeof PUBLISHING_PLATFORMS)[number];
  targetDate: string;
  status: (typeof PLANNER_STATUSES)[number];
  priority: (typeof PRIORITY_LEVELS)[number];
  projectId: mongoose.Types.ObjectId | null;
  campaignId: mongoose.Types.ObjectId | null;
  productId: mongoose.Types.ObjectId | null;
  notes: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const ContentPlanSchema = new Schema<IContentPlan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, default: 'General', trim: true, maxlength: 80 },
    format: { type: String, default: 'Short Video', trim: true, maxlength: 80 },
    platform: { type: String, enum: PUBLISHING_PLATFORMS, default: 'Instagram Reels' },
    targetDate: { type: String, required: true, trim: true, maxlength: 10 },
    status: { type: String, enum: PLANNER_STATUSES, default: 'Idea' },
    priority: { type: String, enum: PRIORITY_LEVELS, default: 'Medium' },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign', default: null },
    productId: { type: Schema.Types.ObjectId, ref: 'AffiliateItem', default: null },
    notes: { type: String, default: '', trim: true, maxlength: 2000 },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

ContentPlanSchema.index({ userId: 1, workspaceId: 1, status: 1, targetDate: 1, _id: -1 });

export const ContentPlan: Model<IContentPlan> =
  mongoose.models.ContentPlan ||
  mongoose.model<IContentPlan>('ContentPlan', ContentPlanSchema);
