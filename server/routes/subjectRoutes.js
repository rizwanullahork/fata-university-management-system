import express from 'express';
import Subject from '../models/Subject.js';
import { SEMESTERS } from '../models/Result.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// GET /api/subjects
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const semester = String(req.query.semester || '').trim();
    const filter = semester ? { semester } : {};
    const subjects = await Subject.find(filter).sort({ semester: 1, name: 1 });
    res.json({ subjects });
  } catch (err) {
    next(err);
  }
});

// POST /api/subjects (Admin & Faculty)
router.post('/', requireAuth, requireRole('admin', 'faculty'), async (req, res, next) => {
  try {
    const { code, name, creditHours, semester, department } = req.body;
    if (!code || !name || !creditHours) {
      return res.status(400).json({ message: 'Code, subject name, and credit hours are required.' });
    }
    const ch = Number(creditHours);
    if (!Number.isFinite(ch) || ch < 1 || ch > 6) {
      return res.status(400).json({ message: 'Credit hours must be between 1 and 6.' });
    }
    const cleanSemester = semester || '1st';
    if (!SEMESTERS.includes(cleanSemester)) {
      return res.status(400).json({ message: 'Invalid semester.' });
    }

    const dup = await Subject.findOne({
      $or: [{ code: String(code).trim().toUpperCase() }, { name: String(name).trim() }],
    });
    if (dup) {
      return res.status(409).json({ message: 'Subject code or name already exists.' });
    }

    const subject = await Subject.create({
      code: String(code).trim().toUpperCase(),
      name: String(name).trim(),
      creditHours: ch,
      semester: cleanSemester,
      department: String(department || 'Computer Science').trim(),
    });
    res.status(201).json({ message: 'Subject created.', subject });
  } catch (err) {
    next(err);
  }
});

// PUT /api/subjects/:id (Admin & Faculty)
router.put('/:id', requireAuth, requireRole('admin', 'faculty'), async (req, res, next) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found.' });
    }
    const { code, name, creditHours, semester, department } = req.body;
    if (creditHours !== undefined) {
      const ch = Number(creditHours);
      if (!Number.isFinite(ch) || ch < 1 || ch > 6) {
        return res.status(400).json({ message: 'Credit hours must be between 1 and 6.' });
      }
      subject.creditHours = ch;
    }
    if (code) subject.code = String(code).trim().toUpperCase();
    if (name) subject.name = String(name).trim();
    if (semester) {
      if (!SEMESTERS.includes(semester)) {
        return res.status(400).json({ message: 'Invalid semester.' });
      }
      subject.semester = semester;
    }
    if (department !== undefined) subject.department = String(department).trim();

    await subject.save();
    res.json({ message: 'Subject updated.', subject });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/subjects/:id (Admin)
router.delete('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const deleted = await Subject.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Subject not found.' });
    }
    res.json({ message: 'Subject deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
