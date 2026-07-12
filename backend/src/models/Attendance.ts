import { Schema, model, Document, Types } from 'mongoose';

export interface IAttendance extends Document {
  meeting: Types.ObjectId;
  candidate: Types.ObjectId;
  joinTime?: Date;
  leaveTime?: Date;
  duration: number;
  status: 'Present' | 'Late' | 'Left Early' | 'Absent';
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    meeting: {
      type: Schema.Types.ObjectId,
      ref: 'Meeting',
      required: true,
    },
    candidate: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    joinTime: {
      type: Date,
    },
    leaveTime: {
      type: Date,
    },
    duration: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['Present', 'Late', 'Left Early', 'Absent'],
      default: 'Absent',
    },
  },
  {
    timestamps: true,
  }
);

AttendanceSchema.index({ meeting: 1, candidate: 1 }, { unique: true });
AttendanceSchema.index({ candidate: 1 });

export default model<IAttendance>('Attendance', AttendanceSchema);
