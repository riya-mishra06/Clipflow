import mongoose, { Schema, Document, Model } from 'mongoose';

export type AIConversationStatus = 'active' | 'archived';

export interface IAIConversation extends Document {
  ownerId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  projectId: mongoose.Types.ObjectId | null;
  title: string;
  contextRefs: {
    campaignId?: mongoose.Types.ObjectId | null;
    affiliateItemId?: mongoose.Types.ObjectId | null;
    assetIds: mongoose.Types.ObjectId[];
  };
  defaultProvider: string;
  defaultModel: string;
  nextSequence: number;
  messageCount: number;
  lastMessageAt: Date;
  totalTokens: {
    input: number | null;
    output: number | null;
  };
  totalCostUsd: number | null;
  status: AIConversationStatus;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const AIConversationSchema = new Schema<IAIConversation>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    title: { type: String, required: true, trim: true, maxlength: 160, default: 'New Conversation' },
    contextRefs: {
      campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign', default: null },
      affiliateItemId: { type: Schema.Types.ObjectId, ref: 'AffiliateItem', default: null },
      assetIds: {
        type: [{ type: Schema.Types.ObjectId, ref: 'Asset' }],
        default: [],
        validate: {
          validator: (arr: unknown[]) => arr.length <= 50,
          message: 'A conversation cannot reference more than 50 assets',
        },
      },
    },
    defaultProvider: { type: String, required: true, trim: true, maxlength: 64, default: 'local-heuristic' },
    defaultModel: { type: String, required: true, trim: true, maxlength: 128, default: 'rule-based' },
    nextSequence: { type: Number, required: true, default: 1, min: 1 },
    messageCount: { type: Number, required: true, default: 0, min: 0 },
    lastMessageAt: { type: Date, required: true, default: Date.now },
    totalTokens: {
      input: { type: Number, default: null, min: 0 },
      output: { type: Number, default: null, min: 0 },
    },
    totalCostUsd: { type: Number, default: null, min: 0 },
    status: { type: String, enum: ['active', 'archived'], default: 'active' },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

AIConversationSchema.index({ ownerId: 1, status: 1, deletedAt: 1, lastMessageAt: -1 });
AIConversationSchema.index({ ownerId: 1, workspaceId: 1, lastMessageAt: -1 });
AIConversationSchema.index({ ownerId: 1, projectId: 1, lastMessageAt: -1 });

export const AIConversation: Model<IAIConversation> =
  mongoose.models.AIConversation ||
  mongoose.model<IAIConversation>('AIConversation', AIConversationSchema);
