import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// 확장자 + MIME 화이트리스트
const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    // 파일명 랜덤화 → Path Traversal / 원본명 기반 공격 차단
    const ext = path.extname(file.originalname).toLowerCase();
    const safe = ALLOWED_EXT.has(ext) ? ext : '';
    cb(null, `${Date.now()}-${crypto.randomBytes(16).toString('hex')}${safe}`);
  },
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXT.has(ext) || !ALLOWED_MIME.has(file.mimetype)) {
    return cb(new Error('INVALID_FILE_TYPE'));
  }
  cb(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: env.MAX_UPLOAD_BYTES, files: 1 },
});

// 매직바이트(파일 시그니처) 검증: 확장자/MIME은 클라이언트가 위조할 수 있으므로
// 실제 파일 내용의 첫 바이트로 이미지 여부를 재확인한다(Content-Type 혼동/폴리글롯 방어).
function hasImageSignature(buf: Buffer): boolean {
  // JPEG: FF D8 FF
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return true;
  // WebP: "RIFF" .... "WEBP"
  if (
    buf.length >= 12 &&
    buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP'
  ) return true;
  return false;
}

export function verifyImageMagic(req: Request, _res: Response, next: NextFunction) {
  if (!req.file) return next(); // 이미지 없는 요청은 통과
  const filePath = req.file.path;
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    if (!hasImageSignature(buf)) {
      fs.unlink(filePath, () => undefined); // 위조 파일 즉시 삭제
      return next(new Error('INVALID_FILE_CONTENT'));
    }
    next();
  } catch {
    fs.unlink(filePath, () => undefined);
    next(new Error('INVALID_FILE_CONTENT'));
  }
}
