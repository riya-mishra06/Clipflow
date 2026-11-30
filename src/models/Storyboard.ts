import mongoose, { Schema, Document, Model } from 'mongoose';

export type StoryboardApprovalStatus = 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'ARCHIVED';
export type StoryboardSourceMode = 'manual' | 'rule_based' | 'manual_imported' | 'llm_generated';

export interface IStoryboard extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId?: mongoose.Types.ObjectId | null;
  projectId: mongoose.Types.ObjectId;
  title: string;
  concept: string;
  script: string;
  hook: string;
  cta: string;
  totalDuration: number;
  visualStyle: {
    aspectRatio: string;
    tone: string;
    palette: string;
    pacing: string;
  };
  characterProfile: {
    name: string;
    appearance: string;
    wardrobe: string;
    voiceTone: string;
    referenceAssetIds: string[];
  };
  productProfile: {
    name: string;
    category: string;
    keyBenefits: string[];
    ctaText: string;
    referenceAssetIds: string[];
  };
  version: number;
  approvalStatus: StoryboardApprovalStatus;
  sourceMode: StoryboardSourceMode;
  renderJobId?: string;
  renderedAssetId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const StoryboardSchema = new Schema<IStoryboard>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, default: null },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    concept: { type: String, default: '', maxlength: 4000 },
    script: { type: String, default: '', maxlength: 12000 },
    hook: { type: String, default: '', maxlength: 500 },
    cta: { type: String, default: '', maxlength: 500 },
    totalDuration: { type: Number, required: true, default: 30, min: 5, max: 300 },
    visualStyle: {
      aspectRatio: { type: String, default: '9:16 Vertical' },
      tone: { type: String, default: 'High Retention / Authentic UGC' },
      palette: { type: String, default: 'Clean Natural Daylight' },
      pacing: { type: String, default: 'Fast Cut (2-5s beats)' },
    },
    characterProfile: {
      name: { type: String, default: '' },
      appearance: { type: String, default: '' },
      wardrobe: { type: String, default: '' },
      voiceTone: { type: String, default: '' },
      referenceAssetIds: { type: [String], default: [] },
    },
    productProfile: {
      name: { type: String, default: '' },
      category: { type: String, default: '' },
      keyBenefits: { type: [String], default: [] },
      ctaText: { type: String, default: '' },
      referenceAssetIds: { type: [String], default: [] },
    },
    version: { type: Number, required: true, default: 1, min: 1 },
    approvalStatus: {
      type: String,
      enum: ['DRAFT', 'IN_REVIEW', 'APPROVED', 'ARCHIVED'],
      default: 'DRAFT',
    },
    sourceMode: {
      type: String,
      enum: ['manual', 'rule_based', 'manual_imported', 'llm_generated'],
      default: 'manual',
    },
    renderJobId: { type: String, default: '' },
    renderedAssetId: { type: String, default: '' },
  },
  { timestamps: true }
);

StoryboardSchema.index({ projectId: 1, version: 1 }, { unique: true });
StoryboardSchema.index({ userId: 1, createdAt: -1 });

export const Storyboard: Model<IStoryboard> =
  mongoose.models.Storyboard || mongoose.model<IStoryboard>('Storyboard', StoryboardSchema);
