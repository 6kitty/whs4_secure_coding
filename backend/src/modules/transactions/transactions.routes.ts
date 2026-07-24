import { Router } from 'express';
import * as controller from './transactions.controller';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { createTransactionSchema, transactionIdParam } from '../../validators/transaction.validator';

const router = Router();

router.get('/me', requireAuth, asyncHandler(controller.myTransactions));
router.post('/', requireAuth, validate(createTransactionSchema), asyncHandler(controller.requestPurchase));
router.patch('/:id/complete', requireAuth, validate(transactionIdParam), asyncHandler(controller.complete));

export default router;
