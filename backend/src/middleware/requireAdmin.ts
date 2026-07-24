import { Request, Response, NextFunction } from 'express';
import { Forbidden, Unauthorized } from '../utils/httpError';
import { Role } from '@prisma/client';

// requireAuth 이후 사용. 관리자 권한 확인.
export const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) return next(Unauthorized());
  if (req.user.role !== Role.ADMIN) return next(Forbidden('Admin only'));
  next();
};
