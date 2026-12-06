import express from 'express';
import Faculty from '../models/Faculty.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isValidEmail, isValidIsoDate, normalizeGender } from '../utils/validation.js';

const router = express.Router();

// GET /api/faculty (Admin & Faculty)
router.get('/', requireAuth, requireRole('admin', 'faculty'), async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const filter = {};
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: rx },
        { username: rx },
        { email: rx },
        { department: rx },
        { education: rx },
        { contact: rx },
      ];
    }
    const faculty = await Faculty.find(filter).sort({ createdAt: 1 });
    res.json({ faculty });
  } catch (err) {
    next(err);
  }
});

// POST /api/faculty (Admin)
router.post('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, username, password, email, birthday, gender, education, department, contact, address } = req.body;
    const cleanUsername = String(username || '').trim().toLowerCase();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanGender = normalizeGender(gender);

    if (!name || !cleanUsername || !password || !cleanEmail || !cleanGender || !contact || !address) {
      return res.status(400).json({ message: 'All required fields must be filled.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ message: 'Invalid email address.' });
    }
    if (birthday && !isValidIsoDate(birthday)) {
      return res.status(400).json({ message: 'Birthday must be a valid YYYY-MM-DD date.' });
    }

    const dup = await Faculty.findOne({ $or: [{ username: cleanUsername }, { email: cleanEmail }] });
    if (dup) {
      return res.status(409).json({ message: 'Username or email already exists.' });
    }

    const member = await Faculty.create({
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

    const clean = member.toObject();
    delete clean.password;
    res.status(201).json({ message: 'Faculty member added.', faculty: clean });
  } catch (err) {
    next(err);
  }
});

// GET /api/faculty/:id (Admin or self)
router.get('/:id', requireAuth, requireRole('admin', 'faculty'), async (req, res, next) => {
  try {
    if (req.user.role === 'faculty' && req.user.id !== req.params.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    const member = await Faculty.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ message: 'Faculty member not found.' });
    }
    res.json({ faculty: member });
  } catch (err) {
    next(err);
  }
});

// PUT /api/faculty/:id (Admin or self)
router.put('/:id', requireAuth, requireRole('admin', 'faculty'), async (req, res, next) => {
  try {
    if (req.user.role === 'faculty' && req.user.id !== req.params.id) {
      return res.status(403).json({ message: 'You can only edit your own profile.' });
    }
    const member = await Faculty.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ message: 'Faculty member not found.' });
    }

    const { name, email, birthday, gender, education, department, contact, address } = req.body;
    const cleanEmail = email ? String(email).trim().toLowerCase() : member.email;
    const cleanGender = gender ? normalizeGender(gender) : member.gender;

    if (!name || !cleanEmail || !cleanGender || !contact || !address) {
      return res.status(400).json({ message: 'Required fields cannot be empty.' });
    }
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ message: 'Invalid email address.' });
    }
    if (birthday && !isValidIsoDate(birthday)) {
      return res.status(400).json({ message: 'Birthday must be a valid YYYY-MM-DD date.' });
    }

    const emailConflict = await Faculty.findOne({ email: cleanEmail, _id: { $ne: member._id } });
    if (emailConflict) {
      return res.status(409).json({ message: 'Email is already used by another faculty member.' });
    }

    member.name = String(name).trim();
    member.email = cleanEmail;
    member.birthday = birthday ?? member.birthday;
    member.gender = cleanGender;
    member.education = education !== undefined ? String(education).trim() : member.education;
    member.department = department !== undefined ? String(department).trim() : member.department;
    member.contact = String(contact).trim();
    member.address = String(address).trim();

    await member.save();
    res.json({ message: 'Faculty profile updated successfully.', faculty: member });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/faculty/:id (Admin)
router.delete('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const deleted = await Faculty.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Faculty member not found.' });
    }
    res.json({ message: 'Faculty member deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
