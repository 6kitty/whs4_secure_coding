import { z } from 'zod';

export const createTransactionSchema = z.object({
  body: z.object({ productId: z.string().uuid() }),
});

export const transactionIdParam = z.object({
  params: z.object({ id: z.string().uuid() }),
});
