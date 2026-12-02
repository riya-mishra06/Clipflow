import mongoose, { Schema, Document, Model } from 'mongoose';

export type ExportJobStatus =
  | 'queued'
  | 'preparing'
  | 'processing'
  | 'validating'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface IExportRecord extends Document {
  ownerId: mongoose.Types.ObjectId | string;
  workspaceId?: string;
  name: string;
  purpose: string;
  projectId?: string;
  outputId?: string;
  outputTitle?: string;
  sourceAssetId?: string;
  templateId?: string;
  templateVersion?: number;
  presetId?: string;
  batchId?: string;
  targetPlatform: string;
  format: string;
  exportConfig: {
    resolution?: string;
    aspectRatio?: string;
    fps?: number;
    crf?: number;
    removeAudio?: boolean;
    transparent?: boolean;
    startSec?: number;
    durationSec?: number;
  };
  technicalMetadata: {
    width?: number;
    height?: number;
    resolution?: string;
    durationSec?: number;
    sizeBytes?: number;
    videoCodec?: string;
    audioCodec?: string;
    hasAlpha?: boolean;
  };
  status: ExportJobStatus;
  error?: string;
  generatedAssetId?: string;
  startedAt?: Date | null;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ExportRecordSchema = new Schema<IExportRecord>(
  {
    ownerId: { type: Schema.Types.Mixed, required: true, index: true },
    workspaceId: { type: String, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    purpose: { type: String, default: 'Final Export' },
    projectId: { type: String, index: true },
    outputId: { type: String },
    outputTitle: { type: String },
    sourceAssetId: { type: String },
    templateId: { type: String },
    templateVersion: { type: Number },
    presetId: { type: String },
    batchId: { type: String, index: true },
    targetPlatform: { type: String, default: 'Instagram Reels' },
    format: { type: String, default: 'mp4' },
    exportConfig: { type: Schema.Types.Mixed, default: () => ({}) },
    technicalMetadata: { type: Schema.Types.Mixed, default: () => ({}) },
    status: {
      type: String,
      enum: ['queued', 'preparing', 'processing', 'validating', 'completed', 'failed', 'cancelled'],
      default: 'queued',
      index: true,
    },
    error: { type: String },
    generatedAssetId: { type: String },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

ExportRecordSchema.index({ ownerId: 1, createdAt: -1 });

export const ExportRecord: Model<IExportRecord> =
  mongoose.models.ExportRecord || mongoose.model<IExportRecord>('ExportRecord', ExportRecordSchema);
