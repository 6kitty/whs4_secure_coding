import { z } from 'zod';
import { ProductStatus } from '@prisma/client';

export const createProductSchema = z.object({
  body: z.object({
    title: z.string().min(2).max(120).trim(),
    description: z.string().min(1).max(2000),
    price: z.coerce.number().int().min(0).max(1_000_000_000),
    category: z.string().min(1).max(50).trim(),
  }),
});

export const updateProductSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    title: z.string().min(2).max(120).trim().optional(),
    description: z.string().min(1).max(2000).optional(),
    price: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
    category: z.string().min(1).max(50).trim().optional(),
  }),
});

export const productIdParam = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const updateStatusSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: z.nativeEnum(ProductStatus).refine(
      (s) => s === 'ON_SALE' || s === 'RESERVED' || s === 'SOLD',
      'Owners can only set ON_SALE, RESERVED, or SOLD',
    ),
  }),
});

export const listProductQuery = z.object({
  query: z.object({
    q: z.string().max(100).trim().optional(),
    category: z.string().max(50).trim().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  }),
});
