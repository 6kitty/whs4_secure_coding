import { Router } from 'express';
import * as controller from './transactions.controller';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { writeLimiter } from '../../middleware/rateLimit';
import { asyncHandler } from '../../utils/asyncHandler';
import { createTransactionSchema, transactionIdParam } from '../../validators/transaction.validator';

const router = Router();

router.get('/me', requireAuth, asyncHandler(controller.myTransactions));
router.post('/', requireAuth, writeLimiter, validate(createTransactionSchema), asyncHandler(controller.requestPurchase));
router.patch('/:id/complete', requireAuth, validate(transactionIdParam), asyncHandler(controller.complete));
router.patch('/:id/cancel', requireAuth, validate(transactionIdParam), asyncHandler(controller.cancel));

export default router;
