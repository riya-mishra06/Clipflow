import mongoose, { Schema, Document, Model } from 'mongoose';

export type AIMessageRole = 'user' | 'assistant' | 'system' | 'tool';
export type AIMessageStatus = 'pending' | 'streaming' | 'completed' | 'failed';
export type AIResponseOrigin = 'rule_based' | 'llm_generated' | 'manual_imported';

export interface IAIMessageAttachment {
  kind: 'asset' | 'campaign' | 'product' | 'project';
  refId: mongoose.Types.ObjectId;
  label?: string;
}

export interface IAIMessageToolCall {
  callId: string;
  toolName: string;
  source: 'builtin' | 'mcp' | 'custom_tool';
  integrationId?: mongoose.Types.ObjectId | null;
  arguments?: Record<string, unknown>;
  resultSummary?: string;
  status: 'pending' | 'completed' | 'failed';
}

export interface IAIMessage extends Document {
  conversationId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  sequence: number;
  role: AIMessageRole;
  content: string;
  status: AIMessageStatus;
  responseOrigin?: AIResponseOrigin;
  provider?: string;
  aiModel?: string;
  generationId: mongoose.Types.ObjectId | null;
  attachments: IAIMessageAttachment[];
  toolCalls: IAIMessageToolCall[];
  usage: {
    inputTokens: number | null;
    outputTokens: number | null;
    costUsd: number | null;
  };
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AttachmentSchema = new Schema<IAIMessageAttachment>(
  {
    kind: { type: String, enum: ['asset', 'campaign', 'product', 'project'], required: true },
    refId: { type: Schema.Types.ObjectId, required: true },
    label: { type: String, trim: true, maxlength: 160 },
  },
  { _id: false }
);

const ToolCallSchema = new Schema<IAIMessageToolCall>(
  {
    callId: { type: String, required: true, trim: true, maxlength: 128 },
    toolName: { type: String, required: true, trim: true, maxlength: 128 },
    source: { type: String, enum: ['builtin', 'mcp', 'custom_tool'], required: true },
    integrationId: { type: Schema.Types.ObjectId, default: null },
    arguments: {
      type: Schema.Types.Mixed,
      validate: {
        validator: (val: unknown) => !val || JSON.stringify(val).length <= 8000,
        message: 'Tool arguments exceed 8000 characters',
      },
    },
    resultSummary: { type: String, maxlength: 8000 },
    status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  },
  { _id: false }
);

const AIMessageSchema = new Schema<IAIMessage>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'AIConversation', required: true, immutable: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    sequence: { type: Number, required: true, min: 1 },
    role: { type: String, enum: ['user', 'assistant', 'system', 'tool'], required: true },
    content: { type: String, required: true, maxlength: 100000 },
    status: { type: String, enum: ['pending', 'streaming', 'completed', 'failed'], default: 'completed' },
    responseOrigin: { type: String, enum: ['rule_based', 'llm_generated', 'manual_imported'] },
    provider: { type: String, trim: true, maxlength: 64 },
    aiModel: { type: String, trim: true, maxlength: 128 },
    generationId: { type: Schema.Types.ObjectId, ref: 'AIGeneration', default: null },
    attachments: {
      type: [AttachmentSchema],
      default: [],
      validate: {
        validator: (arr: unknown[]) => arr.length <= 20,
        message: 'A message cannot have more than 20 attachments',
      },
    },
    toolCalls: {
      type: [ToolCallSchema],
      default: [],
      validate: {
        validator: (arr: unknown[]) => arr.length <= 20,
        message: 'A message cannot have more than 20 tool calls',
      },
    },
    usage: {
      inputTokens: { type: Number, default: null, min: 0 },
      outputTokens: { type: Number, default: null, min: 0 },
      costUsd: { type: Number, default: null, min: 0 },
    },
    error: { type: String, maxlength: 2000 },
  },
  { timestamps: true }
);

AIMessageSchema.index({ conversationId: 1, sequence: 1 }, { unique: true });
AIMessageSchema.index({ ownerId: 1, conversationId: 1, createdAt: -1 });

export const AIMessage: Model<IAIMessage> =
  mongoose.models.AIMessage ||
  mongoose.model<IAIMessage>('AIMessage', AIMessageSchema);
