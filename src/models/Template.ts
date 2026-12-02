import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITemplateScene {
  id: string;
  title: string;
  role: string;
  durationSec: number;
  promptOrScript?: string;
  notes?: string;
}

export interface ITemplatePlaceholder {
  id: string;
  name: string;
  expectedAssetType: string;
  required: boolean;
  defaultAssetId?: string;
  instructions?: string;
}

export interface ITemplate extends Document {
  ownerId: mongoose.Types.ObjectId | string;
  workspaceId?: string;
  sharedWorkspaceIds: string[];
  name: string;
  category: string;
  contentType: string;
  purpose: string;
  description: string;
  tags: string[];
  targetPlatform: string;
  defaultDurationSec: number;
  aspectRatio: string;
  scenes: ITemplateScene[];
  placeholders: ITemplatePlaceholder[];
  visualConfig: {
    fontFamily?: string;
    fontSize?: number;
    textColor?: string;
    bgColor?: string;
    captionStyle?: string;
    animation?: string;
    transition?: string;
  };
  audioConfig: {
    duckBackground?: boolean;
    normalizeLufs?: number;
    voiceoverRequired?: boolean;
    musicRequired?: boolean;
  };
  exportConfig: {
    format?: string;
    resolution?: string;
    aspectRatio?: string;
    fps?: number;
    includeSubtitles?: boolean;
  };
  sourceProjectId?: string;
  sourceOutputId?: string;
  linkedReferenceIds: string[];
  version: number;
  configVersion: string;
  usageCount: number;
  lastUsedAt?: Date | null;
  isFavorite: boolean;
  isDraft: boolean;
  isSystemTemplate: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TemplateSceneSchema = new Schema<ITemplateScene>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    role: { type: String, default: 'Main Content' },
    durationSec: { type: Number, default: 5, min: 0.5 },
    promptOrScript: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const TemplatePlaceholderSchema = new Schema<ITemplatePlaceholder>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    expectedAssetType: { type: String, default: 'video' },
    required: { type: Boolean, default: true },
    defaultAssetId: { type: String },
    instructions: { type: String, default: '' },
  },
  { _id: false }
);

const TemplateSchema = new Schema<ITemplate>(
  {
    ownerId: { type: Schema.Types.Mixed, required: true, index: true },
    workspaceId: { type: String, trim: true, index: true },
    sharedWorkspaceIds: [{ type: String, trim: true }],
    name: { type: String, required: true, trim: true },
    category: { type: String, default: 'Video Templates' },
    contentType: { type: String, default: 'Short-Form Video' },
    purpose: { type: String, default: 'Reusable Content Structure' },
    description: { type: String, default: '' },
    tags: [{ type: String }],
    targetPlatform: { type: String, default: 'Instagram Reels' },
    defaultDurationSec: { type: Number, default: 30, min: 1 },
    aspectRatio: { type: String, default: '9:16' },
    scenes: { type: [TemplateSceneSchema], default: [] },
    placeholders: { type: [TemplatePlaceholderSchema], default: [] },
    visualConfig: { type: Schema.Types.Mixed, default: () => ({}) },
    audioConfig: { type: Schema.Types.Mixed, default: () => ({}) },
    exportConfig: { type: Schema.Types.Mixed, default: () => ({}) },
    sourceProjectId: { type: String },
    sourceOutputId: { type: String },
    linkedReferenceIds: [{ type: String }],
    version: { type: Number, default: 1, min: 1 },
    configVersion: { type: String, default: '1.0' },
    usageCount: { type: Number, default: 0, min: 0 },
    lastUsedAt: { type: Date, default: null },
    isFavorite: { type: Boolean, default: false },
    isDraft: { type: Boolean, default: false },
    isSystemTemplate: { type: Boolean, default: false },
  },
  { timestamps: true }
);

TemplateSchema.index({ ownerId: 1, workspaceId: 1, category: 1 });

export const Template: Model<ITemplate> =
  mongoose.models.Template || mongoose.model<ITemplate>('Template', TemplateSchema);
