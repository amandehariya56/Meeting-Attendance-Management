import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
  googleId?: string;
  googleAccessToken?: string;
  googleRefreshToken?: string;
  googleTokenExpiry?: Date;
  googleTokenScope?: string[];
  name: string;
  email: string;
  avatar?: string;
  role: 'teacher' | 'candidate';
  workingHours?: {
    start: string;
    end: string;
  };
  holidays?: Date[];
  blockedSlots?: {
    start: Date;
    end: Date;
  }[];
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    googleAccessToken: {
      type: String,
      select: false,
    },
    googleRefreshToken: {
      type: String,
      select: false,
    },
    googleTokenExpiry: {
      type: Date,
      select: false,
    },
    googleTokenScope: {
      type: [String],
      select: false,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    avatar: {
      type: String,
    },
    role: {
      type: String,
      enum: ['teacher', 'candidate'],
      default: 'candidate',
    },
    workingHours: {
      start: { type: String, default: '09:00' },
      end: { type: String, default: '18:00' },
    },
    holidays: [{ type: Date }],
    blockedSlots: [
      {
        start: { type: Date, required: true },
        end: { type: Date, required: true },
      },
    ],
    lastLogin: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

export default model<IUser>('User', UserSchema);
