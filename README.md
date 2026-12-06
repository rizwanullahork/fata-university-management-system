# FATA University Management System (MERN Stack)

Full conversion of the legacy PHP/MySQL University Management System into a modern **MERN Stack** application (**MongoDB + Mongoose, Express.js, React 19 + Vite + Tailwind CSS, Node.js**) with security fixes, bug corrections, and feature improvements.

## Project Structure

```
.
├── client/          # React + Vite + Tailwind CSS v4 frontend
├── server/          # Express + Mongoose REST API + PDFKit reports + Seed data
├── legacy-php/      # Archived original PHP/MySQL project for reference
└── package.json     # Root scripts to run/build both apps
```

## Key Fixes & Improvements Over Legacy PHP

1. **Security & Authentication**
   - Replaced unsalted MD5 and plaintext passwords (e.g. students `13103072`, `13203072`) with `bcryptjs` password hashing + JWT role-based authentication.
   - Eliminated all SQL injection vectors using Mongoose schemas and parameterized queries.
   - Fixed IDOR vulnerabilities where students could view other students' results via URL query params and unauthenticated users could download PDF lists.
   - Fixed masked password inputs on Change Password (previously plain `<input type="text">`) and extended password change to all 3 roles.
   - Secured file uploads with MIME type & size validation (max 2MB) and old avatar cleanup.

2. **Results & GPA/CGPA Engine**
   - Fixed the critical **Division-by-Zero** bug where `credit_hour()` returned `0` for all subjects seeded in `uni.sql` (`DBMS`, `Mathematics`, `Physics`, etc.) because `add_result.php` had a mismatched subject list.
   - Introduced a unified `Subject` catalog with configurable credit hours, semesters, and codes.
   - Separated **Semester SGPA** from **Cumulative CGPA** with standard 4.0 grading (`A`, `A-`, `B+`, `B`, `C+`, `C`, `D`, `F`) and marks validation (`0–100`).
   - Added official **Academic Transcript PDF** generation.

3. **Attendance System**
   - Replaced the disconnected `at_student` table and broken `'0000-00-00'` dummy attendance rows with a unified `isAttendanceActive` flag on `Student` and strict `YYYY-MM-DD` validation.
   - Added **Present / Absent / Late** support, duplicate-date conflict protection, and a **My Attendance** view with attendance percentage for Students.

4. **UI/UX & Missing Features**
   - Replaced fixed-width 960px float layouts with a responsive Tailwind CSS portal.
   - Implemented previously dead `#` links (Faculty Search, Faculty Add/Edit/Delete, Student Result link in sidebar, Faculty profile editing).
   - Added cascade deletion when removing a student (removes associated results, attendance, and avatar file).

## Getting Started

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Environment Variables
`server/.env` is preconfigured for local development:
- `MONGO_URI=mongodb://127.0.0.1:27017/fata_ums`
- `USE_MEMORY_DB_FALLBACK=true` (automatically uses `mongodb-memory-server` and auto-seeds data if local MongoDB is not running; set to `false` to require an external MongoDB / MongoDB Atlas URI)

### 3. Run Development Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

### 4. Accounts & Security
- Students and Faculty can register via the portal's registration pages.
- Initial database seeding can be run with `npm run seed` (`server/seed/seedData.js`). Change default passwords immediately after seeding via **Account Security -> Change Password**.
