import express from 'express';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import Result, { SEMESTERS } from '../models/Result.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { computeGpaSummary } from '../utils/grading.js';
import { isValidMarks } from '../utils/validation.js';

const router = express.Router();

// GET /api/results/:studentId (Admin, Faculty, or self Student)
// Optional ?semester=1st for semester SGPA, or omit for cumulative CGPA across all semesters
router.get('/:studentId', requireAuth, async (req, res, next) => {
  try {
    const { studentId } = req.params;
    if (req.user.role === 'student' && req.user.studentId !== studentId) {
      return res.status(403).json({ message: 'You can only view your own results.' });
    }

    const student = await Student.findOne({ studentId });
    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    const semester = String(req.query.semester || '').trim();
    const filter = { student: student._id };
    if (semester) {
      if (!SEMESTERS.includes(semester)) {
        return res.status(400).json({ message: 'Invalid semester filter.' });
      }
      filter.semester = semester;
    }

    const records = await Result.find(filter).sort({ semester: 1, subjectName: 1 });
    const summary = computeGpaSummary(records);

    res.json({
      student: {
        studentId: student.studentId,
        name: student.name,
        program: student.program,
        email: student.email,
      },
      semester: semester || 'ALL',
      ...summary,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/results/:studentId (Admin & Faculty)
router.post('/:studentId', requireAuth, requireRole('admin', 'faculty'), async (req, res, next) => {
  try {
    const student = await Student.findOne({ studentId: req.params.studentId });
    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    const { subjectId, subjectName, semester, marks, creditHours } = req.body;
    if (!semester || !SEMESTERS.includes(semester)) {
      return res.status(400).json({ message: 'Please select a valid semester (1st - 8th).' });
    }
    if (!isValidMarks(marks)) {
      return res.status(400).json({ message: 'Marks must be a number between 0 and 100.' });
    }

    let subjectDoc = null;
    if (subjectId) {
      subjectDoc = await Subject.findById(subjectId);
    } else if (subjectName) {
      subjectDoc = await Subject.findOne({ name: String(subjectName).trim() });
    }

    const resolvedName = subjectDoc ? subjectDoc.name : String(subjectName || '').trim();
    const resolvedCredits = subjectDoc ? subjectDoc.creditHours : Number(creditHours) || 3;

    if (!resolvedName) {
      return res.status(400).json({ message: 'Subject is required.' });
    }

    const duplicate = await Result.findOne({
      student: student._id,
      subjectName: resolvedName,
      semester,
    });
    if (duplicate) {
      return res.status(409).json({
        message: `Marks for "${resolvedName}" in ${semester} semester already exist. Use edit to update.`,
      });
    }

    const result = await Result.create({
      student: student._id,
      studentId: student.studentId,
      subject: subjectDoc ? subjectDoc._id : null,
      subjectName: resolvedName,
      creditHours: resolvedCredits,
      semester,
      marks: Number(marks),
    });

    res.status(201).json({ message: 'Marks added successfully.', result });
  } catch (err) {
    next(err);
  }
});

// PUT /api/results/:studentId/semester/:semester (Bulk update marks for a semester)
router.put(
  '/:studentId/semester/:semester',
  requireAuth,
  requireRole('admin', 'faculty'),
  async (req, res, next) => {
    try {
      const { studentId, semester } = req.params;
      if (!SEMESTERS.includes(semester)) {
        return res.status(400).json({ message: 'Invalid semester.' });
      }
      const student = await Student.findOne({ studentId });
      if (!student) {
        return res.status(404).json({ message: 'Student not found.' });
      }

      const updates = Array.isArray(req.body.updates) ? req.body.updates : [];
      if (updates.length === 0) {
        return res.status(400).json({ message: 'No result updates provided.' });
      }

      for (const item of updates) {
        if (!isValidMarks(item.marks)) {
          return res.status(400).json({
            message: `Invalid marks for "${item.subjectName || 'subject'}". Marks must be between 0 and 100.`,
          });
        }
      }

      await Promise.all(
        updates.map((item) =>
          Result.findOneAndUpdate(
            { student: student._id, semester, subjectName: item.subjectName },
            { marks: Number(item.marks) },
            { new: true }
          )
        )
      );

      res.json({ message: 'Semester marks updated successfully.' });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/results/entry/:id (Admin & Faculty)
router.delete('/entry/:id', requireAuth, requireRole('admin', 'faculty'), async (req, res, next) => {
  try {
    const deleted = await Result.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Result entry not found.' });
    }
    res.json({ message: 'Result entry deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
