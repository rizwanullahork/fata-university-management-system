import express from 'express';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Student from '../models/Student.js';
import Faculty from '../models/Faculty.js';
import Subject from '../models/Subject.js';
import Result from '../models/Result.js';
import Attendance from '../models/Attendance.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { BUNDLED_UPLOAD_DIR, STUDENT_UPLOAD_DIR } from '../utils/upload.js';
import { computeGpaSummary } from '../utils/grading.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ASSETS_DIR = path.resolve(__dirname, '../assets');

const router = express.Router();

function drawPdfHeader(doc, subtitle) {
  const logoPath = path.join(ASSETS_DIR, 'fata.png');
  const fallbackLogo = path.join(ASSETS_DIR, 'logo.png');
  const chosenLogo = fs.existsSync(logoPath) ? logoPath : fallbackLogo;

  if (fs.existsSync(chosenLogo)) {
    try {
      doc.image(chosenLogo, 40, 32, { width: 48 });
    } catch {
      // Ignore unreadable image
    }
  }

  doc
    .font('Helvetica-Bold')
    .fontSize(16)
    .fillColor('#0f5132')
    .text('FATA University Management System', 100, 38);
  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor('#4b5563')
    .text(subtitle, 100, 60);
  doc
    .fontSize(8)
    .text(`Generated: ${new Date().toLocaleDateString('en-US', { dateStyle: 'medium' })}`, 400, 42, {
      align: 'right',
      width: 155,
    });

  doc
    .moveTo(40, 90)
    .lineTo(555, 90)
    .strokeColor('#d1d5db')
    .lineWidth(1)
    .stroke();
  doc.y = 104;
}

// GET /api/reports/dashboard (Admin & Faculty)
router.get('/dashboard', requireAuth, requireRole('admin', 'faculty'), async (_req, res, next) => {
  try {
    const [studentCount, facultyCount, subjectCount, attendanceDates, recentStudents] =
      await Promise.all([
        Student.countDocuments(),
        Faculty.countDocuments(),
        Subject.countDocuments(),
        Attendance.distinct('date'),
        Student.find().sort({ createdAt: -1 }).limit(5).select('studentId name program email avatar'),
      ]);

    const programBreakdown = await Student.aggregate([
      { $group: { _id: '$program', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, program: '$_id', count: 1 } },
    ]);

    res.json({
      stats: {
        students: studentCount,
        faculty: facultyCount,
        subjects: subjectCount,
        attendanceSessions: attendanceDates.length,
      },
      programBreakdown,
      recentStudents,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/students/pdf (Admin & Faculty)
router.get('/students/pdf', requireAuth, requireRole('admin', 'faculty'), async (_req, res, next) => {
  try {
    const students = await Student.find().sort({ studentId: 1 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="student-list.pdf"');

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    doc.pipe(res);

    drawPdfHeader(doc, 'Official Registered Student Directory');

    const colX = [40, 70, 135, 250, 310, 395, 505];
    const colW = [30, 65, 115, 60, 85, 110, 50];

    const drawTableHeader = (y) => {
      doc.rect(40, y, 515, 22).fill('#0f5132');
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8.5);
      const headers = ['SL', 'Student ID', 'Name', 'Program', 'Contact', 'Email', 'Photo'];
      headers.forEach((h, i) => {
        doc.text(h, colX[i] + 4, y + 7, { width: colW[i] - 8 });
      });
      return y + 22;
    };

    let y = drawTableHeader(doc.y);

    students.forEach((st, idx) => {
      if (y > 740) {
        doc.addPage();
        drawPdfHeader(doc, 'Official Registered Student Directory (cont.)');
        y = drawTableHeader(doc.y);
      }

      const rowH = 38;
      doc.rect(40, y, 515, rowH).strokeColor('#e5e7eb').stroke();
      doc.fillColor('#111827').font('Helvetica').fontSize(8);

      doc.text(String(idx + 1), colX[0] + 4, y + 14, { width: colW[0] - 8 });
      doc.text(st.studentId, colX[1] + 4, y + 14, { width: colW[1] - 8 });
      doc.text(st.name, colX[2] + 4, y + 12, { width: colW[2] - 8 });
      doc.text(st.program, colX[3] + 4, y + 14, { width: colW[3] - 8 });
      doc.text(st.contact, colX[4] + 4, y + 14, { width: colW[4] - 8 });
      doc.text(st.email, colX[5] + 4, y + 12, { width: colW[5] - 8 });

      const avatarName = st.avatar ? path.basename(st.avatar) : '';
      const tmpPhoto = avatarName ? path.join(STUDENT_UPLOAD_DIR, avatarName) : '';
      const bundledPhoto = avatarName ? path.join(BUNDLED_UPLOAD_DIR, avatarName) : '';
      const defaultPath = path.join(ASSETS_DIR, 'default.png');
      const imgToUse =
        tmpPhoto && fs.existsSync(tmpPhoto)
          ? tmpPhoto
          : bundledPhoto && fs.existsSync(bundledPhoto)
            ? bundledPhoto
            : defaultPath;
      if (fs.existsSync(imgToUse)) {
        try {
          doc.image(imgToUse, colX[6] + 10, y + 4, { width: 30, height: 30 });
        } catch {
          // Ignore invalid image format
        }
      }

      y += rowH;
    });

    doc.end();
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/faculty/pdf (Admin only)
router.get('/faculty/pdf', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const faculty = await Faculty.find().sort({ name: 1 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="faculty-list.pdf"');

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    doc.pipe(res);

    drawPdfHeader(doc, 'Official Registered Faculty Directory');

    const colX = [40, 70, 175, 290, 375, 470];
    const colW = [30, 105, 115, 85, 95, 85];

    const headerY = 104;
    doc.rect(40, headerY, 515, 22).fill('#0f5132');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8.5);
    ['SL', 'Name', 'Email', 'Contact', 'Education', 'Department'].forEach((h, i) => {
      doc.text(h, colX[i] + 4, headerY + 7, { width: colW[i] - 8 });
    });

    let y = headerY + 22;
    faculty.forEach((f, idx) => {
      const rowH = 30;
      doc.rect(40, y, 515, rowH).strokeColor('#e5e7eb').stroke();
      doc.fillColor('#111827').font('Helvetica').fontSize(8);
      doc.text(String(idx + 1), colX[0] + 4, y + 10, { width: colW[0] - 8 });
      doc.text(f.name, colX[1] + 4, y + 10, { width: colW[1] - 8 });
      doc.text(f.email, colX[2] + 4, y + 10, { width: colW[2] - 8 });
      doc.text(f.contact, colX[3] + 4, y + 10, { width: colW[3] - 8 });
      doc.text(f.education || '-', colX[4] + 4, y + 10, { width: colW[4] - 8 });
      doc.text(f.department || '-', colX[5] + 4, y + 10, { width: colW[5] - 8 });
      y += rowH;
    });

    doc.end();
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/transcript/:studentId/pdf (Admin, Faculty, or self Student)
router.get('/transcript/:studentId/pdf', requireAuth, async (req, res, next) => {
  try {
    const { studentId } = req.params;
    if (req.user.role === 'student' && req.user.studentId !== studentId) {
      return res.status(403).json({ message: 'You can only download your own transcript.' });
    }

    const student = await Student.findOne({ studentId });
    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }

    const results = await Result.find({ student: student._id }).sort({ semester: 1, subjectName: 1 });
    const summary = computeGpaSummary(results);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="transcript-${student.studentId}.pdf"`);

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    doc.pipe(res);

    drawPdfHeader(doc, 'Official Academic Transcript');

    doc.fillColor('#111827').font('Helvetica-Bold').fontSize(11).text('Student Information', 40, doc.y);
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(9.5);
    doc.text(`Student ID: ${student.studentId}    |    Name: ${student.name}    |    Program: ${student.program}`);
    doc.text(`Email: ${student.email}    |    Total Credit Hours: ${summary.totalCreditHours}    |    CGPA: ${summary.gpa.toFixed(2)} (${summary.standing.label})`);
    doc.moveDown(1);

    let y = doc.y;
    const colX = [40, 105, 315, 375, 425, 480];
    const colW = [65, 210, 60, 50, 55, 75];

    const drawHeader = (hy) => {
      doc.rect(40, hy, 515, 22).fill('#0f5132');
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8.5);
      ['Semester', 'Subject', 'Marks', 'Credits', 'Grade', 'Status'].forEach((h, i) => {
        doc.text(h, colX[i] + 4, hy + 7, { width: colW[i] - 8 });
      });
      return hy + 22;
    };

    y = drawHeader(y);

    if (summary.courses.length === 0) {
      doc.fillColor('#6b7280').font('Helvetica').fontSize(10).text('No course results recorded yet.', 40, y + 16);
    } else {
      summary.courses.forEach((course) => {
        if (y > 750) {
          doc.addPage();
          drawPdfHeader(doc, 'Official Academic Transcript (cont.)');
          y = drawHeader(doc.y);
        }
        doc.rect(40, y, 515, 22).strokeColor('#e5e7eb').stroke();
        doc.fillColor('#111827').font('Helvetica').fontSize(8.5);
        doc.text(course.semester, colX[0] + 4, y + 7, { width: colW[0] - 8 });
        doc.text(course.subjectName, colX[1] + 4, y + 7, { width: colW[1] - 8 });
        doc.text(String(course.marks), colX[2] + 4, y + 7, { width: colW[2] - 8 });
        doc.text(String(course.creditHours), colX[3] + 4, y + 7, { width: colW[3] - 8 });
        doc.text(course.grade, colX[4] + 4, y + 7, { width: colW[4] - 8 });
        doc.text(course.status, colX[5] + 4, y + 7, { width: colW[5] - 8 });
        y += 22;
      });
    }

    doc.end();
  } catch (err) {
    next(err);
  }
});

export default router;
