import mongoose, { Schema, Document, Model } from 'mongoose';
import { REMINDER_MODULES, PRIORITY_LEVELS } from '@/lib/calendarValidation';

export interface ICalendarReminder extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  title: string;
  dueDate: string;
  dueTime: string;
  module: (typeof REMINDER_MODULES)[number];
  priority: (typeof PRIORITY_LEVELS)[number];
  completed: boolean;
  schemaVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const CalendarReminderSchema = new Schema<ICalendarReminder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    dueDate: { type: String, required: true, trim: true, maxlength: 10 },
    dueTime: { type: String, default: '09:00', trim: true, maxlength: 5 },
    module: { type: String, enum: REMINDER_MODULES, default: 'Personal' },
    priority: { type: String, enum: PRIORITY_LEVELS, default: 'Medium' },
    completed: { type: Boolean, default: false },
    schemaVersion: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

CalendarReminderSchema.index({ userId: 1, completed: 1, dueDate: 1, _id: -1 });

export const CalendarReminder: Model<ICalendarReminder> =
  mongoose.models.CalendarReminder ||
  mongoose.model<ICalendarReminder>('CalendarReminder', CalendarReminderSchema);
