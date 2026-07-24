import { z } from 'zod';
import { passwordSchema } from './auth.validator';

export const updateProfileSchema = z.object({
  body: z.object({
    nickname: z.string().min(2).max(20).trim().optional(),
    bio: z.string().max(500).optional(),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: passwordSchema,
  }),
});

export const userIdParam = z.object({
  params: z.object({ id: z.string().uuid() }),
});
