import { Router } from 'express';
import * as controller from './reports.controller';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { sensitiveLimiter } from '../../middleware/rateLimit';
import { asyncHandler } from '../../utils/asyncHandler';
import { createReportSchema } from '../../validators/report.validator';

const router = Router();

router.post('/', requireAuth, sensitiveLimiter, validate(createReportSchema), asyncHandler(controller.createReport));

export default router;
