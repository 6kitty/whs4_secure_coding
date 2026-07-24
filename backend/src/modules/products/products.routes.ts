import { Router } from 'express';
import * as controller from './products.controller';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { upload, verifyImageMagic } from '../../middleware/upload';
import { writeLimiter } from '../../middleware/rateLimit';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createProductSchema, updateProductSchema, productIdParam,
  updateStatusSchema, listProductQuery,
} from '../../validators/product.validator';

const router = Router();

router.get('/', validate(listProductQuery), asyncHandler(controller.list));
router.get('/:id', validate(productIdParam), asyncHandler(controller.getById));
router.post('/', requireAuth, writeLimiter, upload.single('image'), verifyImageMagic, validate(createProductSchema), asyncHandler(controller.create));
router.patch('/:id', requireAuth, validate(updateProductSchema), asyncHandler(controller.update));
router.delete('/:id', requireAuth, validate(productIdParam), asyncHandler(controller.remove));
router.patch('/:id/status', requireAuth, validate(updateStatusSchema), asyncHandler(controller.changeStatus));

export default router;
