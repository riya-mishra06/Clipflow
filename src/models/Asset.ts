import mongoose, { Schema, Document, Model } from 'mongoose';

export type AssetKind = 'upload' | 'link' | 'text' | 'generated' | 'project_output';
export type AssetCategory = 'video' | 'audio' | 'image' | 'document' | 'transcript' | 'other';
export type AssetType =
  | 'video'
  | 'image'
  | 'audio'
  | 'external_link'
  | 'document'
  | 'text'
  | 'subtitle'
  | 'brand'
  | 'motion'
  | 'template'
  | 'other';

export type AssetSourceType =
  | 'manual_upload'
  | 'external_url'
  | 'cloud_import'
  | 'ai_generation'
  | 'project_output'
  | 'campaign_resource'
  | 'affiliate_product'
  | 'reference_library'
  | 'other';

export type AssetStatus = 'uploading' | 'queued' | 'processing' | 'pending' | 'ready' | 'failed' | 'cancelled';

export type UsageRightsStatus =
  | 'self_owned'
  | 'licensed'
  | 'royalty_free'
  | 'permission_granted'
  | 'reference_only'
  | 'unknown';

export interface IConfirmedOutputRef {
  projectId: string;
  outputId: string;
  projectTitle?: string;
  outputTitle?: string;
  confirmedAt?: Date;
}

export interface IAssetTechnicalMetadata {
  originalFilename?: string;
  fileFormat?: string;
  width?: number;
  height?: number;
  resolution?: string;
  aspectRatio?: string;
  frameRate?: number;
  audioFormat?: string;
  sampleRate?: number;
  bitrate?: number;
  channels?: number;
  language?: string;
  voiceProvider?: string;
  voiceId?: string;
  generationCostUsd?: number;
  sourceAssetId?: string;
  hasAlpha?: boolean;
  codec?: string;
  renderStatus?: 'draft' | 'preset' | 'queued' | 'processing' | 'rendered' | 'failed';
  platform?: string;
  thumbnailUrl?: string;
}

export interface IAssetUsageRights {
  status: UsageRightsStatus;
  originalCreator?: string;
  sourceUrl?: string;
  licenseInfo?: string;
  attributionRequired?: boolean;
  restrictions?: string;
  expiresAt?: Date | null;
}

export interface IAsset extends Document {
  ownerId: mongoose.Types.ObjectId | string;
  workspaceId?: string;
  sharedWorkspaceIds: string[];
  name: string;
  kind: AssetKind;
  category: AssetCategory;
  assetType: AssetType;
  purpose: string;
  sourceType: AssetSourceType;
  description?: string;
  folder: string;
  isFavorite: boolean;
  mimeType?: string;
  sizeBytes?: number;
  durationMs?: number;
  externalUrl?: string;
  objectKey?: string;
  sha256?: string;
  textContent?: string;
  configJson?: Record<string, unknown> | null;
  status: AssetStatus;
  tags: string[];
  projectTitle?: string;
  attachedProjectIds: mongoose.Types.ObjectId[];
  linkedCampaignIds: mongoose.Types.ObjectId[];
  linkedProductIds: mongoose.Types.ObjectId[];
  linkedReferenceIds: string[];
  sourceJobId?: mongoose.Types.ObjectId | null;
  sourceProjectId?: mongoose.Types.ObjectId | null;
  sourceOutputId?: string;
  confirmedOutputRefs: IConfirmedOutputRef[];
  usageCount: number;
  lastUsedAt?: Date | null;
  technicalMetadata?: IAssetTechnicalMetadata;
  usageRights?: IAssetUsageRights;
  archivedAt?: Date | null;
  deletedAt?: Date | null;
  expireAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ConfirmedOutputRefSchema = new Schema<IConfirmedOutputRef>(
  {
    projectId: { type: String, required: true },
    outputId: { type: String, required: true },
    projectTitle: { type: String },
    outputTitle: { type: String },
    confirmedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const TechnicalMetadataSchema = new Schema<IAssetTechnicalMetadata>(
  {
    originalFilename: { type: String },
    fileFormat: { type: String },
    width: { type: Number },
    height: { type: Number },
    resolution: { type: String },
    aspectRatio: { type: String },
    frameRate: { type: Number },
    audioFormat: { type: String },
    sampleRate: { type: Number },
    bitrate: { type: Number },
    channels: { type: Number },
    language: { type: String },
    voiceProvider: { type: String },
    voiceId: { type: String },
    generationCostUsd: { type: Number },
    sourceAssetId: { type: String },
    hasAlpha: { type: Boolean, default: false },
    codec: { type: String },
    renderStatus: {
      type: String,
      enum: ['draft', 'preset', 'queued', 'processing', 'rendered', 'failed'],
    },
    platform: { type: String },
    thumbnailUrl: { type: String },
  },
  { _id: false }
);

const UsageRightsSchema = new Schema<IAssetUsageRights>(
  {
    status: {
      type: String,
      enum: ['self_owned', 'licensed', 'royalty_free', 'permission_granted', 'reference_only', 'unknown'],
      default: 'unknown',
    },
    originalCreator: { type: String, trim: true },
    sourceUrl: { type: String, trim: true },
    licenseInfo: { type: String, trim: true },
    attributionRequired: { type: Boolean, default: false },
    restrictions: { type: String, trim: true },
    expiresAt: { type: Date, default: null },
  },
  { _id: false }
);

const AssetSchema = new Schema<IAsset>(
  {
    ownerId: { type: Schema.Types.Mixed, required: true, index: true },
    workspaceId: { type: String, trim: true, index: true },
    sharedWorkspaceIds: [{ type: String, trim: true }],
    name: { type: String, required: true, trim: true },
    kind: {
      type: String,
      enum: ['upload', 'link', 'text', 'generated', 'project_output'],
      required: true,
    },
    category: {
      type: String,
      enum: ['video', 'audio', 'image', 'document', 'transcript', 'other'],
      default: 'video',
    },
    assetType: {
      type: String,
      enum: [
        'video',
        'image',
        'audio',
        'external_link',
        'document',
        'text',
        'subtitle',
        'brand',
        'motion',
        'template',
        'other',
      ],
      default: 'video',
    },
    purpose: { type: String, trim: true, default: 'Reusable Resource' },
    sourceType: {
      type: String,
      enum: [
        'manual_upload',
        'external_url',
        'cloud_import',
        'ai_generation',
        'project_output',
        'campaign_resource',
        'affiliate_product',
        'reference_library',
        'other',
      ],
      default: 'manual_upload',
    },
    description: { type: String, trim: true, default: '' },
    folder: { type: String, trim: true, default: 'General' },
    isFavorite: { type: Boolean, default: false },
    mimeType: { type: String },
    sizeBytes: { type: Number, default: 0, min: 0 },
    durationMs: { type: Number },
    externalUrl: { type: String, trim: true },
    objectKey: { type: String },
    sha256: { type: String, index: true },
    textContent: { type: String },
    configJson: { type: Schema.Types.Mixed, default: null },
    status: {
      type: String,
      enum: ['uploading', 'queued', 'processing', 'pending', 'ready', 'failed', 'cancelled'],
      default: 'ready',
    },
    tags: [{ type: String }],
    projectTitle: { type: String },
    attachedProjectIds: [{ type: Schema.Types.ObjectId, ref: 'Project' }],
    linkedCampaignIds: [{ type: Schema.Types.ObjectId, ref: 'Campaign' }],
    linkedProductIds: [{ type: Schema.Types.ObjectId, ref: 'UgcProject' }],
    linkedReferenceIds: [{ type: String }],
    sourceJobId: { type: Schema.Types.ObjectId, ref: 'Job', default: null },
    sourceProjectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    sourceOutputId: { type: String },
    confirmedOutputRefs: { type: [ConfirmedOutputRefSchema], default: [] },
    usageCount: { type: Number, default: 0, min: 0 },
    lastUsedAt: { type: Date, default: null },
    technicalMetadata: { type: TechnicalMetadataSchema, default: () => ({}) },
    usageRights: { type: UsageRightsSchema, default: () => ({ status: 'unknown' }) },
    archivedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    expireAt: { type: Date, default: null },
  },
  { timestamps: true }
);

AssetSchema.index({ ownerId: 1, workspaceId: 1, category: 1 });
AssetSchema.index({ ownerId: 1, sha256: 1 });
AssetSchema.index({ createdAt: -1 });
// MongoDB TTL Index: automatically permanently deletes documents once expireAt time is reached
AssetSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

// Ensure hot-reload picks up new schema fields
if (
  mongoose.models.Asset &&
  (!mongoose.models.Asset.schema.path('workspaceId') ||
    !mongoose.models.Asset.schema.path('technicalMetadata.bitrate') ||
    !mongoose.models.Asset.schema.path('configJson'))
) {
  delete mongoose.models.Asset;
}

export const Asset: Model<IAsset> =
  mongoose.models.Asset || mongoose.model<IAsset>('Asset', AssetSchema);
