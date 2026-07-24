import { Router } from 'express';
import * as controller from './admin.controller';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { requireAdmin } from '../../middleware/requireAdmin';
import { asyncHandler } from '../../utils/asyncHandler';
import { adminUserStatusSchema, adminProductStatusSchema, paginationQuery } from '../../validators/admin.validator';

const router = Router();

// 모든 관리자 라우트: 인증 + 관리자 권한 필수
router.use(requireAuth, requireAdmin);

router.get('/users', validate(paginationQuery), asyncHandler(controller.listUsers));
router.patch('/users/:id/status', validate(adminUserStatusSchema), asyncHandler(controller.setUserStatus));
router.get('/products', validate(paginationQuery), asyncHandler(controller.listProducts));
router.patch('/products/:id/status', validate(adminProductStatusSchema), asyncHandler(controller.setProductStatus));
router.get('/reports', validate(paginationQuery), asyncHandler(controller.listReports));

export default router;
