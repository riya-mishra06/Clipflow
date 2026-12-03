import mongoose, { Schema, Document, Model } from 'mongoose';

export type CustomToolCategory =
  | 'video'
  | 'audio'
  | 'image'
  | 'copywriting'
  | 'research'
  | 'analytics'
  | 'publishing'
  | 'other';

export type CustomToolExecutionMode =
  | 'builtin'
  | 'direct_api'
  | 'mcp'
  | 'smart_redirect'
  | 'manual_import';

export type CustomToolStatus = 'unverified' | 'verified' | 'unsupported' | 'disabled';

export const BUILTIN_TOOL_REGISTRY = new Set<string>([
  'video_trim',
  'video_split',
  'video_concat',
  'smart_crop',
  'extract_audio',
  'transcribe_audio',
  'render_subtitles',
  'generate_storyboard',
  'generate_hooks',
]);

export interface ICustomTool extends Document {
  ownerId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  toolKey: string;
  name: string;
  description: string;
  category: CustomToolCategory;
  executionMode: CustomToolExecutionMode;
  integrationId: mongoose.Types.ObjectId | null;
  mcpToolName?: string;
  endpointUrl?: string;
  httpMethod: 'GET' | 'POST' | 'PUT' | 'PATCH';
  inputSchema: Record<string, unknown>;
  outputSchema: Record<string, unknown>;
  promptTemplate?: string;
  supportedMediaTypes: string[];
  requiredPermissions: string[];
  requiresHumanApproval: boolean;
  estimatedCostUsd: number | null;
  isEnabled: boolean;
  status: CustomToolStatus;
  version: string;
  createdAt: Date;
  updatedAt: Date;
}

function isSafeJsonSchema(val: unknown): boolean {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  const serialized = JSON.stringify(val);
  if (serialized.length > 16000) return false;
  // Block remote $ref and code-injection keys
  if (/"\$ref"\s*:\s*"https?:\/\//i.test(serialized)) return false;
  if (/"(\$where|eval|Function)"\s*:/.test(serialized)) return false;
  return true;
}

const CustomToolSchema = new Schema<ICustomTool>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    toolKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9_-]{2,64}$/,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    category: {
      type: String,
      enum: ['video', 'audio', 'image', 'copywriting', 'research', 'analytics', 'publishing', 'other'],
      required: true,
    },
    executionMode: {
      type: String,
      enum: ['builtin', 'direct_api', 'mcp', 'smart_redirect', 'manual_import'],
      required: true,
    },
    integrationId: { type: Schema.Types.ObjectId, ref: 'ExternalIntegration', default: null },
    mcpToolName: { type: String, trim: true, maxlength: 128 },
    endpointUrl: { type: String, trim: true, maxlength: 512 },
    httpMethod: { type: String, enum: ['GET', 'POST', 'PUT', 'PATCH'], default: 'POST' },
    inputSchema: {
      type: Schema.Types.Mixed,
      default: () => ({ type: 'object', properties: {} }),
      validate: {
        validator: isSafeJsonSchema,
        message: 'inputSchema must be a valid bounded JSON Schema without remote $ref',
      },
    },
    outputSchema: {
      type: Schema.Types.Mixed,
      default: () => ({ type: 'object', properties: {} }),
      validate: {
        validator: isSafeJsonSchema,
        message: 'outputSchema must be a valid bounded JSON Schema without remote $ref',
      },
    },
    promptTemplate: { type: String, maxlength: 8000 },
    supportedMediaTypes: {
      type: [{ type: String, trim: true, maxlength: 64 }],
      default: [],
      validate: {
        validator: (arr: unknown[]) => arr.length <= 20,
        message: 'supportedMediaTypes cannot exceed 20 items',
      },
    },
    requiredPermissions: {
      type: [{ type: String, trim: true, maxlength: 64 }],
      default: [],
      validate: {
        validator: (arr: unknown[]) => arr.length <= 20,
        message: 'requiredPermissions cannot exceed 20 items',
      },
    },
    requiresHumanApproval: { type: Boolean, default: true },
    estimatedCostUsd: { type: Number, default: null, min: 0 },
    isEnabled: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['unverified', 'verified', 'unsupported', 'disabled'],
      default: 'unverified',
    },
    version: { type: String, trim: true, maxlength: 32, default: '1.0.0' },
  },
  { timestamps: true }
);

CustomToolSchema.pre('validate', function () {
  // Enforce mandatory human approval for paid or unknown-cost tools
  if (this.estimatedCostUsd === null || this.estimatedCostUsd > 0) {
    this.requiresHumanApproval = true;
  }

  // Reset verification when version changes on an existing tool
  if (!this.isNew && this.isModified('version')) {
    this.status = 'unverified';
  }

  // Execution-mode-specific validation
  if (this.executionMode === 'builtin' && !BUILTIN_TOOL_REGISTRY.has(this.toolKey)) {
    throw new Error(`Builtin toolKey "${this.toolKey}" is not in the server-approved registry`);
  }
  if (this.executionMode === 'direct_api' && !this.integrationId) {
    throw new Error('direct_api executionMode requires an authorized integrationId');
  }
  if (this.executionMode === 'mcp' && (!this.integrationId || !this.mcpToolName)) {
    throw new Error('mcp executionMode requires both integrationId and mcpToolName');
  }
  if (this.executionMode === 'smart_redirect' && (!this.endpointUrl || !this.promptTemplate)) {
    throw new Error('smart_redirect executionMode requires both endpointUrl and promptTemplate');
  }
  if (
    this.executionMode === 'manual_import' &&
    this.supportedMediaTypes.length === 0 &&
    !this.promptTemplate
  ) {
    throw new Error('manual_import executionMode requires supportedMediaTypes or promptTemplate');
  }
});

CustomToolSchema.index({ ownerId: 1, toolKey: 1, workspaceId: 1 }, { unique: true });
CustomToolSchema.index({ ownerId: 1, isEnabled: 1, status: 1, category: 1 });

export const CustomTool: Model<ICustomTool> =
  mongoose.models.CustomTool ||
  mongoose.model<ICustomTool>('CustomTool', CustomToolSchema);
