import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUserSettings extends Document {
  userId: mongoose.Types.ObjectId;
  schemaVersion: number;
  general: {
    language: 'English' | 'Hindi' | 'Spanish';
    dateFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY';
    timeFormat: '24-hour' | '12-hour';
    preferredCurrency: 'USD' | 'INR' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY';
    defaultLandingPage: string;
    preferredWorkspaceId: string;
    appearanceLabel: string;
    layoutDensity: 'Comfortable' | 'Compact';
    reducedMotionPref: boolean;
  };
  contentDefaults: {
    aspectRatio: '9:16' | '16:9' | '1:1' | '4:5';
    resolution: '1080p' | '720p' | '4K';
    frameRate: '30fps' | '60fps';
    defaultDurationSec: number;
    exportFormat: 'MP4' | 'MOV';
    captionStyle: string;
    subtitleLanguage: string;
    contentLanguage: string;
    aiWritingTone: string;
    scriptFormat: string;
    thumbnailPreference: string;
    audioPreference: string;
    brandPrimaryColor: string;
    contentCategory: string;
  };
  publishingDefaults: {
    preferredPlatforms: string[];
    defaultSocialAccountId: string;
    postingTimezone: string;
    preferredPostingDays: string[];
    preferredPostingTime: string;
    defaultCaptionTemplate: string;
    defaultHashtags: string;
    defaultDisclosureText: string;
    defaultVisibility: 'Public' | 'Unlisted' | 'Private';
    manualPublishOnly: boolean;
  };
  extendedNotifications: {
    notifyJobComplete: boolean;
    notifyJobFailed: boolean;
    notifyBudgetAlert: boolean;
    notifySocialIssue: boolean;
    notifyCampaignReminders: boolean;
    notifyPublishingReminders: boolean;
    notifyLearningReminders: boolean;
    notifySubscriptionReminders: boolean;
    notifyChannelInApp: boolean;
  };
  privacy: {
    profileVisibility: 'Private' | 'Workspace';
    aiProcessingNoteAccepted: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserSettingsSchema = new Schema<IUserSettings>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    schemaVersion: {
      type: Number,
      default: 1,
      min: 1,
    },
    general: {
      language: { type: String, enum: ['English', 'Hindi', 'Spanish'], default: 'English' },
      dateFormat: { type: String, enum: ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY'], default: 'YYYY-MM-DD' },
      timeFormat: { type: String, enum: ['24-hour', '12-hour'], default: '24-hour' },
      preferredCurrency: { type: String, enum: ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'], default: 'USD' },
      defaultLandingPage: { type: String, default: '/', trim: true },
      preferredWorkspaceId: { type: String, default: '', trim: true },
      appearanceLabel: { type: String, default: 'Studio Obsidian (Default)', trim: true },
      layoutDensity: { type: String, enum: ['Comfortable', 'Compact'], default: 'Comfortable' },
      reducedMotionPref: { type: Boolean, default: false },
    },
    contentDefaults: {
      aspectRatio: { type: String, enum: ['9:16', '16:9', '1:1', '4:5'], default: '9:16' },
      resolution: { type: String, enum: ['1080p', '720p', '4K'], default: '1080p' },
      frameRate: { type: String, enum: ['30fps', '60fps'], default: '60fps' },
      defaultDurationSec: { type: Number, min: 5, max: 3600, default: 30 },
      exportFormat: { type: String, enum: ['MP4', 'MOV'], default: 'MP4' },
      captionStyle: { type: String, default: 'High-Contrast Pop', trim: true },
      subtitleLanguage: { type: String, default: 'English', trim: true },
      contentLanguage: { type: String, default: 'English', trim: true },
      aiWritingTone: { type: String, default: 'Clear & Practical', trim: true },
      scriptFormat: { type: String, default: 'Hook / Value / CTA', trim: true },
      thumbnailPreference: { type: String, default: 'High-Contrast Text', trim: true },
      audioPreference: { type: String, default: 'Voiceover + Subtle Bed', trim: true },
      brandPrimaryColor: { type: String, default: '#8b5cf6', trim: true },
      contentCategory: { type: String, default: 'Educational Content', trim: true },
    },
    publishingDefaults: {
      preferredPlatforms: { type: [String], default: ['YouTube', 'Instagram'] },
      defaultSocialAccountId: { type: String, default: '', trim: true },
      postingTimezone: { type: String, default: 'UTC', trim: true },
      preferredPostingDays: { type: [String], default: ['Mon', 'Wed', 'Fri'] },
      preferredPostingTime: { type: String, default: '18:00', trim: true },
      defaultCaptionTemplate: { type: String, default: '', trim: true },
      defaultHashtags: { type: String, default: '#creator', trim: true },
      defaultDisclosureText: { type: String, default: '#ad', trim: true },
      defaultVisibility: { type: String, enum: ['Public', 'Unlisted', 'Private'], default: 'Public' },
      manualPublishOnly: { type: Boolean, default: true },
    },
    extendedNotifications: {
      notifyJobComplete: { type: Boolean, default: true },
      notifyJobFailed: { type: Boolean, default: true },
      notifyBudgetAlert: { type: Boolean, default: true },
      notifySocialIssue: { type: Boolean, default: true },
      notifyCampaignReminders: { type: Boolean, default: true },
      notifyPublishingReminders: { type: Boolean, default: true },
      notifyLearningReminders: { type: Boolean, default: false },
      notifySubscriptionReminders: { type: Boolean, default: true },
      notifyChannelInApp: { type: Boolean, default: true },
    },
    privacy: {
      profileVisibility: { type: String, enum: ['Private', 'Workspace'], default: 'Private' },
      aiProcessingNoteAccepted: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

export const UserSettings: Model<IUserSettings> =
  mongoose.models.UserSettings ||
  mongoose.model<IUserSettings>('UserSettings', UserSettingsSchema);
