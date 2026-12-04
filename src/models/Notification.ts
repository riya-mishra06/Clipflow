import mongoose, { Schema, Document, Model } from 'mongoose';

export type NotificationType = 'job_completed' | 'job_failed' | 'calendar_reminder' | 'system';

export interface INotification extends Document {
  ownerId: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  dedupeKey?: string;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    type: {
      type: String,
      enum: ['job_completed', 'job_failed', 'calendar_reminder', 'system'],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    dedupeKey: { type: String, trim: true, maxlength: 128 },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

NotificationSchema.index({ ownerId: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ ownerId: 1, dedupeKey: 1 }, { unique: true, sparse: true });

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>('Notification', NotificationSchema);
