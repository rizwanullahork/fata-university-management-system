import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    studentId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'late'],
      required: true,
    },
    markedByRole: {
      type: String,
      enum: ['admin', 'faculty'],
      default: 'admin',
    },
    markedByName: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

attendanceSchema.index({ date: 1, student: 1 }, { unique: true });

export default mongoose.model('Attendance', attendanceSchema);
