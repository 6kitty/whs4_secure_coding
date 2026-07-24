import { Router } from 'express';
import * as controller from './users.controller';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { sensitiveLimiter } from '../../middleware/rateLimit';
import { asyncHandler } from '../../utils/asyncHandler';
import { updateProfileSchema, changePasswordSchema, userIdParam } from '../../validators/user.validator';

const router = Router();

router.get('/me', requireAuth, asyncHandler(controller.getMe));
router.patch('/me', requireAuth, validate(updateProfileSchema), asyncHandler(controller.updateProfile));
router.patch('/me/password', requireAuth, sensitiveLimiter, validate(changePasswordSchema), asyncHandler(controller.changePassword));
router.get('/:id', validate(userIdParam), asyncHandler(controller.getPublicProfile));

export default router;
