import mongoose, { Schema, Document, Model } from 'mongoose';

export const UGC_CATEGORIES = [
  'Clothing',
  'Fashion accessories',
  'Makeup',
  'Skincare',
  'Jewellery',
  'Gadgets',
  'Lifestyle products',
  'Affiliate products',
] as const;

export type UgcCategory = (typeof UGC_CATEGORIES)[number];

export type UgcProjectStatus =
  | 'DRAFT'
  | 'CONCEPT_READY'
  | 'STORYBOARD_READY'
  | 'RENDERING'
  | 'COMPLETED';

export interface IUgcProject extends Document {
  userId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  storyboardId?: mongoose.Types.ObjectId | null;
  title: string;
  category: UgcCategory;
  productInfo: {
    name: string;
    brand: string;
    description: string;
    price: string;
    keyBenefits: string[];
    productUrl: string;
    referenceImageIds: string[];
  };
  audience: {
    targetDemographic: string;
    painPoints: string[];
    tone: string;
    platform: string;
  };
  productAnalysis?: {
    summary: string;
    sellingPoints: string[];
    visualAngles: string[];
    hookIdeas: string[];
  } | null;
  concept?: {
    title: string;
    angle: string;
    hook: string;
    cta: string;
    adFormat: string;
    script: string;
    variations: Array<{
      label: string;
      hook: string;
      angle: string;
      cta: string;
    }>;
  } | null;
  characterProfile: {
    name: string;
    ageRange: string;
    appearance: string;
    wardrobe: string;
    voiceTone: string;
    referenceAssetIds: string[];
  };
  productProfile: {
    name: string;
    category: string;
    visualDetails: string;
    packagingNotes: string;
    referenceAssetIds: string[];
  };
  captionsConfig: {
    enabled: boolean;
    fontSize: number;
    primaryColor: string;
    position: 'bottom' | 'center' | 'top';
  };
  renderJobId?: string;
  renderedAssetId?: string;
  status: UgcProjectStatus;
  createdAt: Date;
  updatedAt: Date;
}

const UgcProjectSchema = new Schema<IUgcProject>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    storyboardId: { type: Schema.Types.ObjectId, ref: 'Storyboard', default: null },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    category: {
      type: String,
      enum: UGC_CATEGORIES,
      default: 'Skincare',
    },
    productInfo: {
      name: { type: String, default: '' },
      brand: { type: String, default: '' },
      description: { type: String, default: '' },
      price: { type: String, default: '' },
      keyBenefits: { type: [String], default: [] },
      productUrl: { type: String, default: '' },
      referenceImageIds: { type: [String], default: [] },
    },
    audience: {
      targetDemographic: { type: String, default: 'Gen Z & Millennials (18-34)' },
      painPoints: { type: [String], default: [] },
      tone: { type: String, default: 'Authentic, relatable, energetic' },
      platform: { type: String, default: 'Instagram Reels & TikTok' },
    },
    productAnalysis: { type: Schema.Types.Mixed, default: null },
    concept: { type: Schema.Types.Mixed, default: null },
    characterProfile: {
      name: { type: String, default: 'Maya' },
      ageRange: { type: String, default: '24-29' },
      appearance: { type: String, default: 'Natural daylight look, warm smile' },
      wardrobe: { type: String, default: 'Clean casual neutral outfit' },
      voiceTone: { type: String, default: 'Conversational, trustworthy' },
      referenceAssetIds: { type: [String], default: [] },
    },
    productProfile: {
      name: { type: String, default: '' },
      category: { type: String, default: 'Skincare' },
      visualDetails: { type: String, default: '' },
      packagingNotes: { type: String, default: '' },
      referenceAssetIds: { type: [String], default: [] },
    },
    captionsConfig: {
      enabled: { type: Boolean, default: true },
      fontSize: { type: Number, default: 18, min: 12, max: 36 },
      primaryColor: { type: String, default: '#FFFFFF' },
      position: { type: String, enum: ['bottom', 'center', 'top'], default: 'bottom' },
    },
    renderJobId: { type: String, default: '' },
    renderedAssetId: { type: String, default: '' },
    status: {
      type: String,
      enum: ['DRAFT', 'CONCEPT_READY', 'STORYBOARD_READY', 'RENDERING', 'COMPLETED'],
      default: 'DRAFT',
    },
  },
  { timestamps: true }
);

UgcProjectSchema.index({ userId: 1, createdAt: -1 });
UgcProjectSchema.index({ projectId: 1 });

export const UgcProject: Model<IUgcProject> =
  mongoose.models.UgcProject || mongoose.model<IUgcProject>('UgcProject', UgcProjectSchema);
