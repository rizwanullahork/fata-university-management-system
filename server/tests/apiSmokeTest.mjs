import assert from 'node:assert/strict';
import express from 'express';
import cors from 'cors';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from '../seed/seedData.js';
import { computeGpaSummary } from '../utils/grading.js';
import authRoutes from '../routes/authRoutes.js';
import studentRoutes from '../routes/studentRoutes.js';
import facultyRoutes from '../routes/facultyRoutes.js';
import subjectRoutes from '../routes/subjectRoutes.js';
import resultRoutes from '../routes/resultRoutes.js';
import attendanceRoutes from '../routes/attendanceRoutes.js';
import reportRoutes from '../routes/reportRoutes.js';

async function runTests() {
  // 1. Unit tests for GPA helper (ensuring no division-by-zero)
  const emptyGpa = computeGpaSummary([]);
  assert.equal(emptyGpa.gpa, 0);
  assert.equal(emptyGpa.totalCreditHours, 0);

  const zeroCreditSummary = computeGpaSummary([
    { subjectName: 'Custom', creditHours: 0, marks: 90, semester: '1st' },
  ]);
  assert.equal(zeroCreditSummary.gpa, 0);

  const sampleSummary = computeGpaSummary([
    { subjectName: 'DBMS', creditHours: 3, marks: 95, semester: '1st' },
    { subjectName: 'DBMS Lab', creditHours: 1, marks: 92, semester: '1st' },
  ]);
  assert.equal(sampleSummary.gpa, 4);
  assert.equal(sampleSummary.totalCreditHours, 4);

  // 2. Boot Express + DB + Seed (strictly isolated from .env Atlas URI)
  process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/fata_ums_test';
  process.env.USE_MEMORY_DB_FALLBACK = 'true';
  await connectDB();
  await seedDatabase({ force: true });

  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/students', studentRoutes);
  app.use('/api/faculty', facultyRoutes);
  app.use('/api/subjects', subjectRoutes);
  app.use('/api/results', resultRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/reports', reportRoutes);

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    // Admin login
    const adminRes = await fetch(`${baseUrl}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: '123' }),
    });
    assert.equal(adminRes.status, 200);
    const adminData = await adminRes.json();
    assert.ok(adminData.token);

    // Faculty login
    const facRes = await fetch(`${baseUrl}/auth/faculty/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'robinson', password: '123' }),
    });
    assert.equal(facRes.status, 200);
    const facData = await facRes.json();
    assert.ok(facData.token);

    // Student login (including previously broken plaintext student 13103072)
    const st1Res = await fetch(`${baseUrl}/auth/student/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: '12103072', password: '123' }),
    });
    assert.equal(st1Res.status, 200);
    const st1Data = await st1Res.json();

    const st2Res = await fetch(`${baseUrl}/auth/student/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: '13103072', password: '123' }),
    });
    assert.equal(st2Res.status, 200);

    // IDOR check: Student 12103072 cannot access Student 13103072 results
    const idorRes = await fetch(`${baseUrl}/results/13103072`, {
      headers: { Authorization: `Bearer ${st1Data.token}` },
    });
    assert.equal(idorRes.status, 403);

    // Student 12103072 can access own results & CGPA (no division by zero!)
    const ownResultsRes = await fetch(`${baseUrl}/results/12103072`, {
      headers: { Authorization: `Bearer ${st1Data.token}` },
    });
    assert.equal(ownResultsRes.status, 200);
    const ownResults = await ownResultsRes.json();
    assert.ok(ownResults.gpa > 3.5);
    assert.equal(ownResults.totalCourses, 9);

    // Marks validation check (reject > 100)
    const invalidMarksRes = await fetch(`${baseUrl}/results/12103072`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminData.token}`,
      },
      body: JSON.stringify({ subjectName: 'English', semester: '3rd', marks: 150 }),
    });
    assert.equal(invalidMarksRes.status, 400);

    // Attendance dates must not contain 0000-00-00
    const datesRes = await fetch(`${baseUrl}/attendance/dates`, {
      headers: { Authorization: `Bearer ${facData.token}` },
    });
    assert.equal(datesRes.status, 200);
    const datesData = await datesRes.json();
    assert.ok(datesData.dates.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date)));

    // Student can view own attendance
    const stAttRes = await fetch(`${baseUrl}/attendance/student/12103072`, {
      headers: { Authorization: `Bearer ${st1Data.token}` },
    });
    assert.equal(stAttRes.status, 200);
    const stAtt = await stAttRes.json();
    assert.equal(stAtt.stats.total, 3);

    // Unauthenticated PDF download must fail (401)
    const unauthPdf = await fetch(`${baseUrl}/reports/students/pdf`);
    assert.equal(unauthPdf.status, 401);

    // Authenticated PDFs return valid %PDF bytes
    const stPdf = await fetch(`${baseUrl}/reports/students/pdf`, {
      headers: { Authorization: `Bearer ${adminData.token}` },
    });
    assert.equal(stPdf.status, 200);
    const stPdfBuf = await stPdf.arrayBuffer();
    assert.equal(Buffer.from(stPdfBuf).subarray(0, 5).toString(), '%PDF-');

    const trPdf = await fetch(`${baseUrl}/reports/transcript/12103072/pdf`, {
      headers: { Authorization: `Bearer ${st1Data.token}` },
    });
    assert.equal(trPdf.status, 200);
    const trPdfBuf = await trPdf.arrayBuffer();
    assert.equal(Buffer.from(trPdfBuf).subarray(0, 5).toString(), '%PDF-');

    // Full CRUD lifecycle checks
    // 1. Register new student, login, update profile, delete cascade
    const regStRes = await fetch(`${baseUrl}/auth/student/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: '99103001',
        name: 'Test Student',
        password: 'password123',
        email: 'teststudent@fata.edu',
        birthday: '2002-05-15',
        program: 'BIT',
        contact: '03001112233',
        gender: 'Male',
        address: 'Campus Hostel',
      }),
    });
    assert.equal(regStRes.status, 201);

    const newStLogin = await fetch(`${baseUrl}/auth/student/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: '99103001', password: 'password123' }),
    });
    assert.equal(newStLogin.status, 200);
    const newStData = await newStLogin.json();

    // Change password for new student
    const chPassRes = await fetch(`${baseUrl}/auth/change-password`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${newStData.token}`,
      },
      body: JSON.stringify({
        oldPassword: 'password123',
        newPassword: 'newpassword123',
        confirmPassword: 'newpassword123',
      }),
    });
    assert.equal(chPassRes.status, 200);

    // Take attendance for a new date and reject duplicate date
    const takeAttRes = await fetch(`${baseUrl}/attendance`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${facData.token}`,
      },
      body: JSON.stringify({
        date: '2026-12-06',
        records: [{ studentId: '99103001', status: 'present' }],
      }),
    });
    assert.equal(takeAttRes.status, 201);

    const dupAttRes = await fetch(`${baseUrl}/attendance`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${facData.token}`,
      },
      body: JSON.stringify({
        date: '2026-12-06',
        records: [{ studentId: '99103001', status: 'absent' }],
      }),
    });
    assert.equal(dupAttRes.status, 409);

    // Add result, bulk update, then cascade-delete student
    const addRes = await fetch(`${baseUrl}/results/99103001`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${facData.token}`,
      },
      body: JSON.stringify({ subjectName: 'DBMS', semester: '1st', marks: 82 }),
    });
    assert.equal(addRes.status, 201);

    const bulkUpdRes = await fetch(`${baseUrl}/results/99103001/semester/1st`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${facData.token}`,
      },
      body: JSON.stringify({ updates: [{ subjectName: 'DBMS', marks: 91 }] }),
    });
    assert.equal(bulkUpdRes.status, 200);

    const delStRes = await fetch(`${baseUrl}/students/99103001`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminData.token}` },
    });
    assert.equal(delStRes.status, 200);

    console.log('ALL API SMOKE TESTS PASSED SUCCESSFULLY!');
  } finally {
    server.close();
    await disconnectDB();
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
