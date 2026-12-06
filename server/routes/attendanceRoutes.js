import express from 'express';
import Attendance from '../models/Attendance.js';
import Student from '../models/Student.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isValidIsoDate } from '../utils/validation.js';

const router = express.Router();

// GET /api/attendance/dates (Admin & Faculty)
router.get('/dates', requireAuth, requireRole('admin', 'faculty'), async (_req, res, next) => {
  try {
    const summary = await Attendance.aggregate([
      {
        $group: {
          _id: '$date',
          total: { $sum: 1 },
          present: {
            $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
          },
          absent: {
            $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] },
          },
          late: {
            $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: -1 } },
      {
        $project: {
          _id: 0,
          date: '$_id',
          total: 1,
          present: 1,
          absent: 1,
          late: 1,
        },
      },
    ]);

    res.json({ dates: summary });
  } catch (err) {
    next(err);
  }
});

// GET /api/attendance/date/:date (Admin & Faculty)
router.get('/date/:date', requireAuth, requireRole('admin', 'faculty'), async (req, res, next) => {
  try {
    const { date } = req.params;
    if (!isValidIsoDate(date)) {
      return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const records = await Attendance.find({ date })
      .populate('student', 'studentId name program avatar')
      .sort({ studentId: 1 });

    res.json({ date, records });
  } catch (err) {
    next(err);
  }
});

// POST /api/attendance (Admin & Faculty — take attendance for a date)
router.post('/', requireAuth, requireRole('admin', 'faculty'), async (req, res, next) => {
  try {
    const { date, records } = req.body;
    if (!isValidIsoDate(date)) {
      return res.status(400).json({ message: 'Please select a valid date (YYYY-MM-DD).' });
    }
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ message: 'Attendance records are required.' });
    }

    const existing = await Attendance.findOne({ date });
    if (existing) {
      return res.status(409).json({
        message: `Attendance for ${date} has already been recorded. View or edit that date instead.`,
      });
    }

    const studentIds = records.map((r) => String(r.studentId));
    const students = await Student.find({ studentId: { $in: studentIds } });
    const studentMap = new Map(students.map((s) => [s.studentId, s]));

    const docs = [];
    for (const rec of records) {
      const student = studentMap.get(String(rec.studentId));
      if (!student) continue;
      const status = ['present', 'absent', 'late'].includes(rec.status) ? rec.status : 'absent';
      docs.push({
        date,
        student: student._id,
        studentId: student.studentId,
        status,
        markedByRole: req.user.role,
        markedByName: req.user.name || req.user.username || '',
      });
    }

    if (docs.length === 0) {
      return res.status(400).json({ message: 'No valid students found in attendance submission.' });
    }

    await Attendance.insertMany(docs);
    res.status(201).json({ message: `Attendance recorded for ${date}.`, count: docs.length });
  } catch (err) {
    next(err);
  }
});

// PUT /api/attendance/date/:date (Admin & Faculty — update attendance for a date)
router.put('/date/:date', requireAuth, requireRole('admin', 'faculty'), async (req, res, next) => {
  try {
    const { date } = req.params;
    if (!isValidIsoDate(date)) {
      return res.status(400).json({ message: 'Invalid date format.' });
    }

    const records = Array.isArray(req.body.records) ? req.body.records : [];
    if (records.length === 0) {
      return res.status(400).json({ message: 'Attendance updates are required.' });
    }

    const studentIds = records.map((r) => String(r.studentId));
    const students = await Student.find({ studentId: { $in: studentIds } });
    const studentMap = new Map(students.map((s) => [s.studentId, s]));

    await Promise.all(
      records.map((rec) => {
        const student = studentMap.get(String(rec.studentId));
        if (!student) return Promise.resolve();
        const status = ['present', 'absent', 'late'].includes(rec.status) ? rec.status : 'absent';
        return Attendance.findOneAndUpdate(
          { date, student: student._id },
          {
            date,
            student: student._id,
            studentId: student.studentId,
            status,
            markedByRole: req.user.role,
            markedByName: req.user.name || req.user.username || '',
          },
          { upsert: true, new: true }
        );
      })
    );

    res.json({ message: `Attendance for ${date} updated successfully.` });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/attendance/date/:date (Admin)
router.delete('/date/:date', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { date } = req.params;
    if (!isValidIsoDate(date)) {
      return res.status(400).json({ message: 'Invalid date format.' });
    }
    const result = await Attendance.deleteMany({ date });
    res.json({ message: `Deleted ${result.deletedCount} attendance records for ${date}.` });
  } catch (err) {
    next(err);
  }
});

// GET /api/attendance/student/:studentId (Admin, Faculty, or self Student)
router.get('/student/:studentId', requireAuth, async (req, res, next) => {
  try {
    const { studentId } = req.params;
    if (req.user.role === 'student' && req.user.studentId !== studentId) {
      return res.status(403).json({ message: 'You can only view your own attendance.' });
    }

    const student = await Student.findOne({ studentId });
    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    const records = await Attendance.find({ student: student._id }).sort({ date: -1 });
    const total = records.length;
    const present = records.filter((r) => r.status === 'present').length;
    const late = records.filter((r) => r.status === 'late').length;
    const absent = records.filter((r) => r.status === 'absent').length;
    const percentage = total > 0 ? Number((((present + late) / total) * 100).toFixed(1)) : 0;

    res.json({
      student: { studentId: student.studentId, name: student.name, program: student.program },
      stats: { total, present, late, absent, percentage },
      records,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
