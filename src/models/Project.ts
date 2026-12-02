import mongoose, { Schema, Document, Model } from 'mongoose';

export type ProjectKind = 'campaign' | 'practice' | 'original';
export type ProjectType =
  | 'clipping'
  | 'ai_video'
  | 'ugc'
  | 'affiliate'
  | 'reference'
  | 'manual';

export type ProjectStatus =
  | 'draft'
  | 'researching'
  | 'planning'
  | 'in_production'
  | 'editing'
  | 'in_review'
  | 'ready_to_export'
  | 'ready_to_publish'
  | 'scheduled'
  | 'published'
  | 'completed'
  | 'archived'
  | 'planned'
  | 'active';

export interface IProjectTask {
  id: string;
  label: string;
  category: string;
  completed: boolean;
}

export interface IProjectDraft {
  id: string;
  version: string;
  filename: string;
  videoUrl: string;
  notes?: string;
  status: 'Ready' | 'In Review' | 'Approved';
  createdAt: string;
}

export interface IProjectOutput {
  id: string;
  title: string;
  timestamps?: string;
  duration?: string;
  aspectRatio: string;
  hook?: string;
  script?: string;
  subtitles?: string;
  thumbnailUrl?: string;
  caption?: string;
  hashtags?: string;
  editingStatus: 'pending' | 'editing' | 'ready';
  reviewStatus: 'pending' | 'approved' | 'changes_requested';
  exportStatus: 'not_exported' | 'exported';
  publishingStatus: 'unpublished' | 'scheduled' | 'published';
  estEarnings?: string;
  createdAt: string;
}

export interface IProject extends Document {
  title: string;
  kind: ProjectKind;
  projectType: ProjectType;
  status: ProjectStatus;
  workspaceId?: string | null;
  campaignId?: mongoose.Types.ObjectId;
  campaignTitle?: string;
  ownerId: string | mongoose.Types.ObjectId;
  description?: string;
  brief?: string;
  sourceType?: string;
  sourceUrl?: string;
  targetPlatform: string;
  targetAudience?: string;
  contentLanguage?: string;
  aspectRatio: string;
  targetDuration?: string;
  resolution?: string;
  expectedOutputsCount?: number;
  conceptHook?: string;
  scriptNotes?: string;
  researchNotes?: string;
  additionalInstructions?: string;
  referenceIds?: string[];
  linkedAssetIds?: string[];
  tasks?: IProjectTask[];
  drafts?: IProjectDraft[];
  outputs?: IProjectOutput[];
  estPayout?: string;
  deadlineDays?: number;
  deadlineDate?: string;
  lastSavedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    title: { type: String, required: true, trim: true },
    kind: { type: String, enum: ['campaign', 'practice', 'original'], default: 'original' },
    projectType: {
      type: String,
      enum: ['clipping', 'ai_video', 'ugc', 'affiliate', 'reference', 'manual'],
      default: 'manual',
    },
    status: {
      type: String,
      enum: [
        'draft',
        'researching',
        'planning',
        'in_production',
        'editing',
        'in_review',
        'ready_to_export',
        'ready_to_publish',
        'scheduled',
        'published',
        'completed',
        'archived',
        'planned',
        'active',
      ],
      default: 'draft',
    },
    workspaceId: { type: Schema.Types.Mixed, default: null, index: true },
    campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign' },
    campaignTitle: { type: String, default: '' },
    ownerId: { type: Schema.Types.Mixed, required: true, index: true },
    description: { type: String, default: '' },
    brief: { type: String, default: '' },
    sourceType: { type: String, default: '' },
    sourceUrl: { type: String, default: '' },
    targetPlatform: { type: String, default: 'YouTube & Instagram' },
    targetAudience: { type: String, default: '' },
    contentLanguage: { type: String, default: 'English' },
    aspectRatio: { type: String, default: '9:16' },
    targetDuration: { type: String, default: '45 seconds' },
    resolution: { type: String, default: '1080x1920 (60fps)' },
    expectedOutputsCount: { type: Number, default: 1, min: 1 },
    conceptHook: { type: String, default: '' },
    scriptNotes: { type: String, default: '' },
    researchNotes: { type: String, default: '' },
    additionalInstructions: { type: String, default: '' },
    referenceIds: [{ type: String }],
    linkedAssetIds: [{ type: String }],
    tasks: [
      {
        id: { type: String, required: true },
        label: { type: String, required: true },
        category: { type: String, default: 'Custom' },
        completed: { type: Boolean, default: false },
      },
    ],
    drafts: [
      {
        id: { type: String, required: true },
        version: { type: String, required: true },
        filename: { type: String, required: true },
        videoUrl: { type: String, default: '' },
        notes: { type: String, default: '' },
        status: { type: String, enum: ['Ready', 'In Review', 'Approved'], default: 'Ready' },
        createdAt: { type: String, required: true },
      },
    ],
    outputs: [
      {
        id: { type: String, required: true },
        title: { type: String, required: true },
        timestamps: { type: String, default: '' },
        duration: { type: String, default: '30s' },
        aspectRatio: { type: String, default: '9:16' },
        hook: { type: String, default: '' },
        script: { type: String, default: '' },
        subtitles: { type: String, default: '' },
        thumbnailUrl: { type: String, default: '' },
        caption: { type: String, default: '' },
        hashtags: { type: String, default: '' },
        editingStatus: { type: String, enum: ['pending', 'editing', 'ready'], default: 'pending' },
        reviewStatus: {
          type: String,
          enum: ['pending', 'approved', 'changes_requested'],
          default: 'pending',
        },
        exportStatus: { type: String, enum: ['not_exported', 'exported'], default: 'not_exported' },
        publishingStatus: {
          type: String,
          enum: ['unpublished', 'scheduled', 'published'],
          default: 'unpublished',
        },
        estEarnings: { type: String, default: '' },
        createdAt: { type: String, required: true },
      },
    ],
    estPayout: { type: String, default: '$0.00' },
    deadlineDays: { type: Number, default: 7 },
    deadlineDate: { type: String },
    lastSavedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

ProjectSchema.index({ ownerId: 1, status: 1 });
ProjectSchema.index({ createdAt: -1 });

if (
  mongoose.models.Project &&
  (!mongoose.models.Project.schema.path('outputs') ||
    !mongoose.models.Project.schema.path('projectType'))
) {
  delete mongoose.models.Project;
}

export const Project: Model<IProject> =
  mongoose.models.Project || mongoose.model<IProject>('Project', ProjectSchema);
