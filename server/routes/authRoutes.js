import express from 'express';
import Admin from '../models/Admin.js';
import Faculty from '../models/Faculty.js';
import Student from '../models/Student.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { isValidEmail, isValidIsoDate, normalizeGender } from '../utils/validation.js';

const router = express.Router();

function sanitizeUser(doc, role) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.password;
  obj.role = role;
  return obj;
}

// POST /api/auth/admin/login
router.post('/admin/login', async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required.' });
    }

    const admin = await Admin.findOne({ username }).select('+password');
    if (!admin || !(await admin.comparePassword(password))) {
      return res.status(401).json({ message: 'Incorrect username or password.' });
    }

    const token = signToken({
      id: admin._id.toString(),
      role: 'admin',
      username: admin.username,
      name: admin.name,
    });

    res.json({ token, user: sanitizeUser(admin, 'admin') });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/faculty/login
router.post('/faculty/login', async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required.' });
    }

    const faculty = await Faculty.findOne({ username }).select('+password');
    if (!faculty || !(await faculty.comparePassword(password))) {
      return res.status(401).json({ message: 'Incorrect username or password.' });
    }

    const token = signToken({
      id: faculty._id.toString(),
      role: 'faculty',
      username: faculty.username,
      name: faculty.name,
    });

    res.json({ token, user: sanitizeUser(faculty, 'faculty') });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/faculty/register
router.post('/faculty/register', async (req, res, next) => {
  try {
    const {
      name,
      username,
      password,
      email,
      birthday,
      gender,
      education,
      department,
      contact,
      address,
    } = req.body;

    const cleanUsername = String(username || '').trim().toLowerCase();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanGender = normalizeGender(gender);

    if (!name || !cleanUsername || !password || !cleanEmail || !cleanGender || !contact || !address) {
      return res.status(400).json({ message: 'All required fields must be filled.' });
    }
    if (cleanUsername.length < 3) {
      return res.status(400).json({ message: 'Username must be at least 3 characters.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (birthday && !isValidIsoDate(birthday)) {
      return res.status(400).json({ message: 'Birthday must be a valid YYYY-MM-DD date.' });
    }

    const existing = await Faculty.findOne({
      $or: [{ username: cleanUsername }, { email: cleanEmail }],
    });
    if (existing) {
      return res.status(409).json({ message: 'Username or email already exists.' });
    }

    const created = await Faculty.create({
      name: String(name).trim(),
      username: cleanUsername,
      password: String(password),
      email: cleanEmail,
      birthday: birthday || '',
      gender: cleanGender,
      education: String(education || '').trim(),
      department: String(department || 'Computer Science').trim(),
      contact: String(contact).trim(),
      address: String(address).trim(),
    });

    res.status(201).json({
      message: 'Faculty registration complete. You can now log in.',
      user: sanitizeUser(created, 'faculty'),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/student/login
router.post('/student/login', async (req, res, next) => {
  try {
    const studentId = String(req.body.studentId || '').trim();
    const password = String(req.body.password || '');

    if (!studentId || !password) {
      return res.status(400).json({ message: 'Student ID and password are required.' });
    }

    const student = await Student.findOne({ studentId }).select('+password');
    if (!student || !(await student.comparePassword(password))) {
      return res.status(401).json({ message: 'Incorrect Student ID or password.' });
    }

    const token = signToken({
      id: student._id.toString(),
      role: 'student',
      studentId: student.studentId,
      name: student.name,
    });

    res.json({ token, user: sanitizeUser(student, 'student') });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/student/register
router.post('/student/register', async (req, res, next) => {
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
    } = req.body;

    const cleanStudentId = String(studentId || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanGender = normalizeGender(gender);

    if (
      !cleanStudentId ||
      !name ||
      !password ||
      !cleanEmail ||
      !birthday ||
      !program ||
      !contact ||
      !cleanGender ||
      !address
    ) {
      return res.status(400).json({ message: 'All required fields must be filled.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!isValidIsoDate(birthday)) {
      return res.status(400).json({ message: 'Birthday must be a valid YYYY-MM-DD date.' });
    }

    const existing = await Student.findOne({
      $or: [{ studentId: cleanStudentId }, { email: cleanEmail }],
    });
    if (existing) {
      return res.status(409).json({ message: 'Student ID or email already exists.' });
    }

    const created = await Student.create({
      studentId: cleanStudentId,
      name: String(name).trim(),
      password: String(password),
      email: cleanEmail,
      birthday,
      program: String(program).trim(),
      contact: String(contact).trim(),
      gender: cleanGender,
      address: String(address).trim(),
    });

    res.status(201).json({
      message: 'Student registration complete. You can now log in.',
      user: sanitizeUser(created, 'student'),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const { id, role } = req.user;
    let user = null;

    if (role === 'admin') user = await Admin.findById(id);
    else if (role === 'faculty') user = await Faculty.findById(id);
    else if (role === 'student') user = await Student.findById(id);

    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    res.json({ user: sanitizeUser(user, role) });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/change-password
router.put('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { oldPassword, newPassword, confirmPassword } = req.body;
    if (!oldPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'All password fields are required.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'New password and confirmation do not match.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const Model =
      req.user.role === 'admin'
        ? Admin
        : req.user.role === 'faculty'
          ? Faculty
          : Student;

    const account = await Model.findById(req.user.id).select('+password');
    if (!account) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    const matches = await account.comparePassword(String(oldPassword));
    if (!matches) {
      return res.status(400).json({ message: 'Old password is incorrect.' });
    }

    account.password = String(newPassword);
    await account.save();

    res.json({ message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
