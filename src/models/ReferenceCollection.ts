import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IReferenceCollection extends Document {
  ownerId: mongoose.Types.ObjectId | string;
  workspaceId?: string;
  sharedWorkspaceIds: string[];
  name: string;
  description: string;
  coverImageUrl?: string;
  isFavorite: boolean;
  archivedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ReferenceCollectionSchema = new Schema<IReferenceCollection>(
  {
    ownerId: { type: Schema.Types.Mixed, required: true, index: true },
    workspaceId: { type: String, trim: true, index: true },
    sharedWorkspaceIds: [{ type: String, trim: true }],
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    coverImageUrl: { type: String },
    isFavorite: { type: Boolean, default: false },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

ReferenceCollectionSchema.index({ ownerId: 1, workspaceId: 1 });

export const ReferenceCollection: Model<IReferenceCollection> =
  mongoose.models.ReferenceCollection ||
  mongoose.model<IReferenceCollection>('ReferenceCollection', ReferenceCollectionSchema);
