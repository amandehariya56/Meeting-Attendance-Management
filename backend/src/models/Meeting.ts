import { Schema, model, Document, Types } from 'mongoose';

export type MeetingType =
  | 'Interview'
  | 'Technical Assessment'
  | 'Training'
  | 'Classroom'
  | 'Mentorship'
  | 'Mock Interview'
  | 'Group Discussion';

export interface IMeeting extends Document {
  title: string;
  description?: string;
  date: Date;
  startTime: string;
  endTime: string;
  meetingType: MeetingType;
  calendarEventId?: string;
  googleMeetLink?: string;
  organizer: Types.ObjectId;
  candidates: Types.ObjectId[];
  notes?: string;
  recurrence: 'none' | 'daily' | 'weekly' | 'monthly';
  status: 'Scheduled' | 'Cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const MeetingSchema = new Schema<IMeeting>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    meetingType: {
      type: String,
      enum: [
        'Interview',
        'Technical Assessment',
        'Training',
        'Classroom',
        'Mentorship',
        'Mock Interview',
        'Group Discussion',
      ],
      required: true,
    },
    calendarEventId: {
      type: String,
    },
    googleMeetLink: {
      type: String,
    },
    organizer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    candidates: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    notes: {
      type: String,
    },
    recurrence: {
      type: String,
      enum: ['none', 'daily', 'weekly', 'monthly'],
      default: 'none',
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Cancelled'],
      default: 'Scheduled',
    },
  },
  {
    timestamps: true,
  }
);

MeetingSchema.index({ organizer: 1, date: 1 });
MeetingSchema.index({ candidates: 1, date: 1 });

export default model<IMeeting>('Meeting', MeetingSchema);
