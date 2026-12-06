import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BUNDLED_UPLOAD_DIR = path.resolve(__dirname, '../uploads/students');
export const STUDENT_UPLOAD_DIR = process.env.VERCEL
  ? '/tmp/uploads/students'
  : BUNDLED_UPLOAD_DIR;

try {
  if (!fs.existsSync(STUDENT_UPLOAD_DIR)) {
    fs.mkdirSync(STUDENT_UPLOAD_DIR, { recursive: true });
  }
} catch {
  // Ignore on read-only filesystems
}

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      if (!fs.existsSync(STUDENT_UPLOAD_DIR)) {
        fs.mkdirSync(STUDENT_UPLOAD_DIR, { recursive: true });
      }
    } catch {
      // Ignore
    }
    cb(null, STUDENT_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.png';
    cb(null, `${crypto.randomUUID().toUpperCase()}${safeExt}`);
  },
});

export const uploadStudentPhoto = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WEBP, or GIF images are allowed (max 2MB).'));
    }
    cb(null, true);
  },
});

export function removeStudentPhotoIfExists(filename) {
  if (!filename) return;
  const safeName = path.basename(filename);
  const fullPath = path.join(STUDENT_UPLOAD_DIR, safeName);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // Ignore cleanup failures
    }
  }
}
