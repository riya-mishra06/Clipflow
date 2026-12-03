import mongoose, { Schema, Document, Model } from 'mongoose';
import { isAllowedEnvKey } from '@/lib/integrationSecurity';

export type IntegrationCategory =
  | 'ai_provider'
  | 'campaign_platform'
  | 'affiliate_network'
  | 'media_gen'
  | 'external_api'
  | 'mcp_server'
  | 'other';

export type IntegrationType = 'api' | 'mcp' | 'oauth' | 'external_redirect';
export type IntegrationAuthMethod = 'none' | 'api_key' | 'bearer' | 'oauth2' | 'env_ref' | 'custom_header';
export type CredentialSource = 'none' | 'server_env' | 'encrypted_vault';
export type IntegrationStatus = 'unverified' | 'connected' | 'error' | 'disabled' | 'disconnected';
export type IntegrationPricingTier = 'unknown' | 'free' | 'paid' | 'freemium';

export interface IExternalIntegration extends Document {
  ownerId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  providerKey: string;
  displayName: string;
  category: IntegrationCategory;
  integrationType: IntegrationType;
  authMethod: IntegrationAuthMethod;
  credentialSource: CredentialSource;
  envKeyName?: string;
  encryptedPayload?: string;
  endpointUrl?: string;
  capabilities: string[];
  pricingTier: IntegrationPricingTier;
  isEnabled: boolean;
  status: IntegrationStatus;
  verifiedAt: Date | null;
  lastConnectedAt: Date | null;
  lastError?: string;
  createdAt: Date;
  updatedAt: Date;
}

function stripSecrets(_doc: unknown, ret: Record<string, unknown>) {
  delete ret.encryptedPayload;
  return ret;
}

const ExternalIntegrationSchema = new Schema<IExternalIntegration>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    providerKey: { type: String, required: true, trim: true, lowercase: true, maxlength: 64 },
    displayName: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      enum: ['ai_provider', 'campaign_platform', 'affiliate_network', 'media_gen', 'external_api', 'mcp_server', 'other'],
      required: true,
    },
    integrationType: {
      type: String,
      enum: ['api', 'mcp', 'oauth', 'external_redirect'],
      required: true,
    },
    authMethod: {
      type: String,
      enum: ['none', 'api_key', 'bearer', 'oauth2', 'env_ref', 'custom_header'],
      required: true,
    },
    credentialSource: {
      type: String,
      enum: ['none', 'server_env', 'encrypted_vault'],
      required: true,
      default: 'none',
    },
    envKeyName: {
      type: String,
      trim: true,
      maxlength: 100,
      validate: {
        validator: function (this: IExternalIntegration, val: string | undefined) {
          if (!val) return true;
          return isAllowedEnvKey(this.providerKey, val);
        },
        message: 'envKeyName is not in the server allowlist for this provider',
      },
    },
    encryptedPayload: { type: String, select: false },
    endpointUrl: { type: String, trim: true, maxlength: 512 },
    capabilities: {
      type: [{ type: String, trim: true, maxlength: 64 }],
      default: [],
      validate: {
        validator: (arr: unknown[]) => arr.length <= 50,
        message: 'Capabilities cannot exceed 50 items',
      },
    },
    pricingTier: {
      type: String,
      enum: ['unknown', 'free', 'paid', 'freemium'],
      default: 'unknown',
    },
    isEnabled: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['unverified', 'connected', 'error', 'disabled', 'disconnected'],
      default: 'unverified',
    },
    verifiedAt: { type: Date, default: null },
    lastConnectedAt: { type: Date, default: null },
    lastError: { type: String, maxlength: 500 },
  },
  {
    timestamps: true,
    toJSON: { transform: stripSecrets },
    toObject: { transform: stripSecrets },
  }
);

ExternalIntegrationSchema.index({ ownerId: 1, category: 1, isEnabled: 1 });
ExternalIntegrationSchema.index({ ownerId: 1, providerKey: 1, workspaceId: 1 });
ExternalIntegrationSchema.index({ ownerId: 1, status: 1 });

export const ExternalIntegration: Model<IExternalIntegration> =
  mongoose.models.ExternalIntegration ||
  mongoose.model<IExternalIntegration>('ExternalIntegration', ExternalIntegrationSchema);
