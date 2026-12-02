import mongoose, { Schema, Document, Model } from 'mongoose';

export type WorkspaceType =
  | 'Gaming'
  | 'UGC'
  | 'Affiliate Marketing'
  | 'Faceless Content'
  | 'Personal Brand'
  | 'Education'
  | 'Entertainment'
  | 'Custom';

export type WorkspaceStatus = 'active' | 'archived';

export interface IWorkspace extends Document {
  ownerId: string;
  name: string;
  type: WorkspaceType;
  description: string;
  icon: string;
  logoUrl?: string;
  accentColor: string;
  targetPlatforms: string[];
  primaryGoals: string[];
  targetAudience: string;
  contentNiche: string;
  preferredLanguage: string;
  preferredFormat: string;
  defaultCurrency: string;
  aiPreferences: {
    tone: string;
    autoGenerateHooks: boolean;
  };
  notificationPreferences: {
    deadlines: boolean;
    failedJobs: boolean;
    payouts: boolean;
  };
  status: WorkspaceStatus;
  lastActivityAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const WorkspaceSchema = new Schema<IWorkspace>(
  {
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: {
      type: String,
      enum: [
        'Gaming',
        'UGC',
        'Affiliate Marketing',
        'Faceless Content',
        'Personal Brand',
        'Education',
        'Entertainment',
        'Custom',
      ],
      default: 'Custom',
    },
    description: { type: String, default: '', maxlength: 500 },
    icon: { type: String, default: 'layers' },
    logoUrl: { type: String, default: '' },
    accentColor: { type: String, default: '#8b5cf6' },
    targetPlatforms: [{ type: String }],
    primaryGoals: [{ type: String }],
    targetAudience: { type: String, default: '' },
    contentNiche: { type: String, default: '' },
    preferredLanguage: { type: String, default: 'English' },
    preferredFormat: { type: String, default: '9:16 Vertical' },
    defaultCurrency: { type: String, default: 'USD' },
    aiPreferences: {
      tone: { type: String, default: 'Engaging & Direct' },
      autoGenerateHooks: { type: Boolean, default: true },
    },
    notificationPreferences: {
      deadlines: { type: Boolean, default: true },
      failedJobs: { type: Boolean, default: true },
      payouts: { type: Boolean, default: true },
    },
    status: { type: String, enum: ['active', 'archived'], default: 'active', index: true },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

WorkspaceSchema.index({ ownerId: 1, status: 1, updatedAt: -1 });

export const Workspace: Model<IWorkspace> =
  mongoose.models.Workspace || mongoose.model<IWorkspace>('Workspace', WorkspaceSchema);
