import { Schema, model, Document } from 'mongoose';

export interface IAllowedTeacher extends Document {
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

const AllowedTeacherSchema = new Schema<IAllowedTeacher>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

export default model<IAllowedTeacher>('AllowedTeacher', AllowedTeacherSchema);
