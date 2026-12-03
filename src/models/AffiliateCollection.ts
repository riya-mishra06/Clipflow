import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAffiliateCollection extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  name: string;
  normalizedName: string;
  description: string;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const AffiliateCollectionSchema = new Schema<IAffiliateCollection>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    normalizedName: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', trim: true, maxlength: 300 },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

AffiliateCollectionSchema.index(
  { userId: 1, workspaceId: 1, normalizedName: 1 },
  { unique: true }
);

export const AffiliateCollection: Model<IAffiliateCollection> =
  mongoose.models.AffiliateCollection ||
  mongoose.model<IAffiliateCollection>('AffiliateCollection', AffiliateCollectionSchema);
