import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { HttpError } from '../utils/httpError';
import { logger } from '../utils/logger';
import { isProd } from '../config/env';

// 중앙 에러 핸들러: Stack Trace/내부 상세를 클라이언트에 노출하지 않음
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({ code: err.code, message: err.message });
  }

  // 파일 업로드 관련 에러는 400으로 명확히 반환(500 은닉/오분류 방지)
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 2MB)' : 'Invalid file upload';
    return res.status(400).json({ code: 'UPLOAD_ERROR', message });
  }
  if (err instanceof Error && (err.message === 'INVALID_FILE_TYPE' || err.message === 'INVALID_FILE_CONTENT')) {
    return res.status(400).json({ code: 'INVALID_FILE_TYPE', message: 'Only JPG, PNG, or WebP images are allowed' });
  }

  // 잘못된 JSON 본문(body-parser SyntaxError)은 클라이언트 오류이므로 500이 아닌 400으로 분류
  if (err instanceof SyntaxError && 'body' in (err as unknown as Record<string, unknown>)) {
    return res.status(400).json({ code: 'INVALID_JSON', message: 'Malformed JSON body' });
  }

  // 예기치 못한 에러: 서버에만 상세 기록, 클라이언트에는 일반 메시지
  logger.error('Unhandled error', {
    path: req.path,
    method: req.method,
    message: err instanceof Error ? err.message : String(err),
    stack: isProd ? undefined : err instanceof Error ? err.stack : undefined,
  });

  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Something went wrong' });
};
