import mongoose, { Schema, Document, Model } from 'mongoose';

export type ReferenceType = 'external_url' | 'upload' | 'text';
export type ReferenceAnalysisStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface IReferenceAnalysisEntry {
  analysisId: string;
  mode: string;
  inputModality: 'metadata_only' | 'transcript_only' | 'sampled_frames' | 'multimodal_combined';
  provider: string;
  model: string;
  executiveSummary: string;
  hookBreakdown?: {
    openingStatement?: string;
    openingVisual?: string;
    hookType?: string;
    attentionTechnique?: string;
    improvements?: string;
  };
  scriptBreakdown?: {
    structure?: string;
    tone?: string;
    cta?: string;
  };
  visualBreakdown?: {
    colorPalette?: string;
    composition?: string;
    lighting?: string;
  };
  editingBreakdown?: {
    pacing?: string;
    techniques?: string[];
  };
  audioBreakdown?: {
    observations?: string;
  };
  motionBreakdown?: {
    animations?: string;
  };
  sceneTimeline?: Array<{
    startSec: number;
    endSec: number;
    label: string;
    description: string;
    isEstimate: boolean;
  }>;
  strengths: string[];
  weaknesses: string[];
  originalOpportunities: string[];
  limitations: string;
  estimatedCostUsd?: number;
  durationMs?: number;
  createdAt: Date;
}

export interface IGeneratedConceptEntry {
  conceptId: string;
  kind: string;
  title: string;
  content: string;
  structuredPromptJson?: Record<string, unknown> | null;
  provider: string;
  savedAssetId?: string;
  createdAt: Date;
}

export interface IVerifiedMetrics {
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
  publishedAt?: string | null;
  dataSource: 'youtube_api' | 'manual' | 'unavailable';
  lastFetchedAt?: Date | null;
  verificationStatus: 'verified_api' | 'manual' | 'unavailable';
}

export interface IReference extends Document {
  ownerId: mongoose.Types.ObjectId | string;
  workspaceId?: string;
  sharedWorkspaceIds: string[];
  title: string;
  referenceType: ReferenceType;
  category: string;
  purposes: string[];
  description: string;
  sourcePlatform: string;
  sourceUrl?: string;
  creatorName?: string;
  creatorUrl?: string;
  sourceAssetId?: string;
  thumbnailUrl?: string;
  durationSec?: number;
  textContent?: string;
  transcript?: string;
  personalNotes?: string;
  tags: string[];
  collectionIds: string[];
  linkedProjectIds: string[];
  linkedOutputRefs: Array<{ projectId: string; outputId: string }>;
  linkedCampaignIds: string[];
  linkedProductIds: string[];
  linkedTemplateIds: string[];
  verifiedMetrics: IVerifiedMetrics;
  usageRights: {
    status: string;
    attribution?: string;
    notes?: string;
  };
  analysisStatus: ReferenceAnalysisStatus;
  analysisError?: string;
  analysisHistory: IReferenceAnalysisEntry[];
  generatedConcepts: IGeneratedConceptEntry[];
  isFavorite: boolean;
  usageCount: number;
  lastUsedAt?: Date | null;
  archivedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ReferenceSchema = new Schema<IReference>(
  {
    ownerId: { type: Schema.Types.Mixed, required: true, index: true },
    workspaceId: { type: String, trim: true, index: true },
    sharedWorkspaceIds: [{ type: String, trim: true }],
    title: { type: String, required: true, trim: true },
    referenceType: {
      type: String,
      enum: ['external_url', 'upload', 'text'],
      required: true,
    },
    category: { type: String, required: true, default: 'Video Editing' },
    purposes: { type: [String], required: true, default: ['Opening hook inspiration'] },
    description: { type: String, default: '' },
    sourcePlatform: { type: String, default: 'manual' },
    sourceUrl: { type: String, trim: true },
    creatorName: { type: String, trim: true },
    creatorUrl: { type: String, trim: true },
    sourceAssetId: { type: String },
    thumbnailUrl: { type: String },
    durationSec: { type: Number },
    textContent: { type: String },
    transcript: { type: String },
    personalNotes: { type: String, default: '' },
    tags: [{ type: String }],
    collectionIds: [{ type: String, index: true }],
    linkedProjectIds: [{ type: String }],
    linkedOutputRefs: [{ type: Schema.Types.Mixed }],
    linkedCampaignIds: [{ type: String }],
    linkedProductIds: [{ type: String }],
    linkedTemplateIds: [{ type: String }],
    verifiedMetrics: {
      type: Schema.Types.Mixed,
      default: () => ({
        dataSource: 'unavailable',
        verificationStatus: 'unavailable',
      }),
    },
    usageRights: {
      type: Schema.Types.Mixed,
      default: () => ({ status: 'reference_only' }),
    },
    analysisStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    analysisError: { type: String },
    // Bounded in API to last 5 analyses and last 10 concepts
    analysisHistory: { type: [new Schema({}, { _id: false, strict: false })], default: [] },
    generatedConcepts: { type: [new Schema({}, { _id: false, strict: false })], default: [] },
    isFavorite: { type: Boolean, default: false },
    usageCount: { type: Number, default: 0, min: 0 },
    lastUsedAt: { type: Date, default: null },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

ReferenceSchema.index({ ownerId: 1, workspaceId: 1, category: 1 });
ReferenceSchema.index({ ownerId: 1, createdAt: -1 });

export const Reference: Model<IReference> =
  mongoose.models.Reference || mongoose.model<IReference>('Reference', ReferenceSchema);
