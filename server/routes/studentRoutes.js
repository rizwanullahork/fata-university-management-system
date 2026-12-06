import express from 'express';
import Student from '../models/Student.js';
import Result from '../models/Result.js';
import Attendance from '../models/Attendance.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { removeStudentPhotoIfExists, uploadStudentPhoto } from '../utils/upload.js';
import { isValidEmail, isValidIsoDate, normalizeGender } from '../utils/validation.js';

const router = express.Router();

// GET /api/students (Admin & Faculty)
router.get('/', requireAuth, requireRole('admin', 'faculty'), async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const program = String(req.query.program || '').trim();
    const attendanceOnly = req.query.attendanceOnly === 'true';

    const filter = {};
    if (attendanceOnly) {
      filter.isAttendanceActive = true;
    }
    if (program) {
      filter.program = new RegExp(`^${program.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { studentId: rx },
        { name: rx },
        { email: rx },
        { contact: rx },
        { program: rx },
      ];
    }

    const students = await Student.find(filter).sort({ studentId: 1 });
    res.json({ students });
  } catch (err) {
    next(err);
  }
});

// POST /api/students (Admin create student)
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  uploadStudentPhoto.single('avatar'),
  async (req, res, next) => {
    try {
      const {
        studentId,
        name,
        password,
        email,
        birthday,
        program,
        contact,
        gender,
        address,
        isAttendanceActive,
      } = req.body;

      const cleanId = String(studentId || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanGender = normalizeGender(gender);

      if (!cleanId || !name || !password || !cleanEmail || !birthday || !program || !contact || !cleanGender || !address) {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(400).json({ message: 'All student fields are required.' });
      }
      if (String(password).length < 6) {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(400).json({ message: 'Password must be at least 6 characters.' });
      }
      if (!isValidEmail(cleanEmail)) {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(400).json({ message: 'Invalid email format.' });
      }
      if (!isValidIsoDate(birthday)) {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(400).json({ message: 'Birthday must be a valid YYYY-MM-DD date.' });
      }

      const dup = await Student.findOne({ $or: [{ studentId: cleanId }, { email: cleanEmail }] });
      if (dup) {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(409).json({ message: 'Student ID or email already exists.' });
      }

      const student = await Student.create({
        studentId: cleanId,
        name: String(name).trim(),
        password: String(password),
        email: cleanEmail,
        birthday,
        program: String(program).trim(),
        contact: String(contact).trim(),
        gender: cleanGender,
        address: String(address).trim(),
        avatar: req.file ? req.file.filename : '',
        isAttendanceActive: isAttendanceActive !== 'false' && isAttendanceActive !== false,
      });

      const clean = student.toObject();
      delete clean.password;
      res.status(201).json({ message: 'Student created successfully.', student: clean });
    } catch (err) {
      if (req.file) removeStudentPhotoIfExists(req.file.filename);
      next(err);
    }
  }
);

// GET /api/students/:studentId (Admin, Faculty, or self)
router.get('/:studentId', requireAuth, async (req, res, next) => {
  try {
    const { studentId } = req.params;
    if (req.user.role === 'student' && req.user.studentId !== studentId) {
      return res.status(403).json({ message: 'You can only view your own profile.' });
    }

    const student = await Student.findOne({ studentId });
    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }
    res.json({ student });
  } catch (err) {
    next(err);
  }
});

// PUT /api/students/:studentId (Admin or self)
router.put(
  '/:studentId',
  requireAuth,
  uploadStudentPhoto.single('avatar'),
  async (req, res, next) => {
    try {
      const { studentId } = req.params;
      if (req.user.role === 'student' && req.user.studentId !== studentId) {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(403).json({ message: 'You can only update your own profile.' });
      }
      if (req.user.role === 'faculty') {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(403).json({ message: 'Faculty cannot edit student profile details.' });
      }

      const student = await Student.findOne({ studentId });
      if (!student) {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(404).json({ message: 'Student not found.' });
      }

      const { name, email, program, contact, gender, address, birthday } = req.body;
      const cleanEmail = email ? String(email).trim().toLowerCase() : student.email;
      const cleanGender = gender ? normalizeGender(gender) : student.gender;

      if (!name || !cleanEmail || !program || !contact || !cleanGender || !address) {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(400).json({ message: 'All profile fields are required.' });
      }
      if (!isValidEmail(cleanEmail)) {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(400).json({ message: 'Please provide a valid email address.' });
      }
      if (birthday && !isValidIsoDate(birthday)) {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(400).json({ message: 'Birthday must be a valid YYYY-MM-DD date.' });
      }

      const emailConflict = await Student.findOne({
        email: cleanEmail,
        _id: { $ne: student._id },
      });
      if (emailConflict) {
        if (req.file) removeStudentPhotoIfExists(req.file.filename);
        return res.status(409).json({ message: 'Email is already in use by another student.' });
      }

      if (req.file) {
        removeStudentPhotoIfExists(student.avatar);
        student.avatar = req.file.filename;
      }

      student.name = String(name).trim();
      student.email = cleanEmail;
      student.program = String(program).trim();
      student.contact = String(contact).trim();
      student.gender = cleanGender;
      student.address = String(address).trim();
      if (birthday) student.birthday = birthday;

      await student.save();
      res.json({ message: 'Profile updated successfully.', student });
    } catch (err) {
      if (req.file) removeStudentPhotoIfExists(req.file.filename);
      next(err);
    }
  }
);

// PATCH /api/students/:studentId/attendance-roster (Admin & Faculty)
router.patch(
  '/:studentId/attendance-roster',
  requireAuth,
  requireRole('admin', 'faculty'),
  async (req, res, next) => {
    try {
      const student = await Student.findOne({ studentId: req.params.studentId });
      if (!student) {
        return res.status(404).json({ message: 'Student not found.' });
      }
      student.isAttendanceActive = Boolean(req.body.isAttendanceActive);
      await student.save();
      res.json({
        message: student.isAttendanceActive
          ? 'Student added to attendance roster.'
          : 'Student removed from attendance roster.',
        student,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/students/:studentId (Admin only — cascades results and attendance)
router.delete('/:studentId', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const student = await Student.findOne({ studentId: req.params.studentId });
    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    await Promise.all([
      Result.deleteMany({ student: student._id }),
      Attendance.deleteMany({ student: student._id }),
      Student.deleteOne({ _id: student._id }),
    ]);

    removeStudentPhotoIfExists(student.avatar);

    res.json({ message: 'Student and related records deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
