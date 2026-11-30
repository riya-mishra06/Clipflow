import mongoose, { Schema, Document, Model } from 'mongoose';

export type SceneStatus = 'PENDING' | 'GENERATING' | 'READY' | 'APPROVED' | 'FAILED';

export interface IScene extends Document {
  projectId: mongoose.Types.ObjectId;
  storyboardId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  workspaceId?: mongoose.Types.ObjectId | null;
  sceneNumber: number;
  startTime: number;
  endTime: number;
  duration: number;
  purpose: string;
  script: string;
  visualDescription: string;
  generationPrompt: string;
  cameraMovement: string;
  characterReferenceIds: string[];
  productReferenceIds: string[];
  generatedAssetId?: mongoose.Types.ObjectId | null;
  voiceoverAssetId?: mongoose.Types.ObjectId | null;
  motionGraphics: {
    overlayText: string;
    style: string;
  };
  transition: {
    type: string;
    durationSec: number;
  };
  status: SceneStatus;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const SceneSchema = new Schema<IScene>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    storyboardId: { type: Schema.Types.ObjectId, ref: 'Storyboard', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, default: null },
    sceneNumber: { type: Number, required: true, min: 1 },
    startTime: { type: Number, required: true, min: 0 },
    endTime: { type: Number, required: true, min: 0.5 },
    duration: { type: Number, required: true, min: 1, max: 120 },
    purpose: { type: String, default: 'Scene', trim: true, maxlength: 120 },
    script: { type: String, default: '', maxlength: 2000 },
    visualDescription: { type: String, default: '', maxlength: 2000 },
    generationPrompt: { type: String, default: '', maxlength: 3000 },
    cameraMovement: { type: String, default: 'Static', maxlength: 120 },
    characterReferenceIds: { type: [String], default: [] },
    productReferenceIds: { type: [String], default: [] },
    generatedAssetId: { type: Schema.Types.ObjectId, ref: 'Asset', default: null },
    voiceoverAssetId: { type: Schema.Types.ObjectId, ref: 'Asset', default: null },
    motionGraphics: {
      overlayText: { type: String, default: '' },
      style: { type: String, default: 'bold-caption' },
    },
    transition: {
      type: { type: String, default: 'cut' },
      durationSec: { type: Number, default: 0.3, min: 0, max: 3 },
    },
    status: {
      type: String,
      enum: ['PENDING', 'GENERATING', 'READY', 'APPROVED', 'FAILED'],
      default: 'PENDING',
    },
    version: { type: Number, required: true, default: 1, min: 1 },
  },
  { timestamps: true }
);

SceneSchema.index({ storyboardId: 1, sceneNumber: 1 });
SceneSchema.index({ userId: 1, storyboardId: 1 });

export const Scene: Model<IScene> =
  mongoose.models.Scene || mongoose.model<IScene>('Scene', SceneSchema);
