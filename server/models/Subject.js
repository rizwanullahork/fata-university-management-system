import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    creditHours: {
      type: Number,
      required: true,
      min: 1,
      max: 6,
      default: 3,
    },
    semester: {
      type: String,
      enum: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'],
      default: '1st',
    },
    department: {
      type: String,
      trim: true,
      default: 'Computer Science',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Subject', subjectSchema);
