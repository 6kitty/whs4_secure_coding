import { Router } from 'express';
import * as controller from './auth.controller';
import { validate } from '../../middleware/validate';
import { authLimiter } from '../../middleware/rateLimit';
import { asyncHandler } from '../../utils/asyncHandler';
import { registerSchema, loginSchema } from '../../validators/auth.validator';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), asyncHandler(controller.register));
router.post('/login', authLimiter, validate(loginSchema), asyncHandler(controller.login));
router.post('/refresh', asyncHandler(controller.refresh));
// 로그아웃은 refresh 쿠키(jti)만으로 세션을 폐기하므로 유효한 Access 토큰을 요구하지 않는다.
router.post('/logout', asyncHandler(controller.logout));

export default router;
