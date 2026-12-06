import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB, getDbStatus } from './config/db.js';
import { seedDatabase } from './seed/seedData.js';
import { BUNDLED_UPLOAD_DIR, STUDENT_UPLOAD_DIR } from './utils/upload.js';
import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import facultyRoutes from './routes/facultyRoutes.js';
import subjectRoutes from './routes/subjectRoutes.js';
import resultRoutes from './routes/resultRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import reportRoutes from './routes/reportRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const defaultOrigins = [
  'https://fata-university-management-system.vercel.app',
  'http://localhost:5173',
];

const envOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => {
    const trimmed = o.trim().replace(/\/+$/, '');
    if (!trimmed || trimmed === '*') return trimmed;
    try {
      return new URL(trimmed).origin;
    } catch {
      return trimmed;
    }
  })
  .filter(Boolean);

const allowedOrigins = [...new Set([...defaultOrigins, ...envOrigins])];
const vercelPreviewPattern = /^https:\/\/fata-university-management-system(?:-[a-z0-9-]+)*\.vercel\.app$/i;

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(normalized) ||
        vercelPreviewPattern.test(normalized)
      ) {
        return callback(null, true);
      }
      const err = new Error(`CORS blocked for origin: ${origin}`);
      err.status = 403;
      return callback(err);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads/students', express.static(STUDENT_UPLOAD_DIR));
if (STUDENT_UPLOAD_DIR !== BUNDLED_UPLOAD_DIR) {
  app.use('/uploads/students', express.static(BUNDLED_UPLOAD_DIR));
}
app.use('/assets', express.static(path.resolve(__dirname, 'assets')));

let initPromise = null;
async function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDB();
      const seedRes = await seedDatabase();
      if (seedRes.seeded) {
        console.log('Seeded initial university data (admins, faculty, students, subjects, results, attendance).');
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

app.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'FATA University Management System API',
    health: '/api/health',
  });
});

app.use('/api', async (_req, _res, next) => {
  try {
    await ensureInitialized();
    next();
  } catch (err) {
    next(err);
  }
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'FATA University Management System API',
    db: getDbStatus(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/reports', reportRoutes);

app.use((err, _req, res, _next) => {
  if (err?.name === 'MulterError') {
    return res.status(400).json({ message: err.message });
  }
  if (err?.message?.includes('Only JPG')) {
    return res.status(400).json({ message: err.message });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ message: 'Duplicate record violates a unique constraint.' });
  }
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error.' });
});

if (!process.env.VERCEL) {
  ensureInitialized()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server listening on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}

export default app;
