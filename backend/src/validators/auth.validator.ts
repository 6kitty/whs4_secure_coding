import { z } from 'zod';

// 비밀번호 정책: 최소 10자, 대/소문자/숫자/특수문자 각 1개 이상
export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128)
  .regex(/[a-z]/, 'Must contain a lowercase letter')
  .regex(/[A-Z]/, 'Must contain an uppercase letter')
  .regex(/[0-9]/, 'Must contain a digit')
  .regex(/[^A-Za-z0-9]/, 'Must contain a special character');

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email().max(254).toLowerCase(),
    password: passwordSchema,
    nickname: z.string().min(2).max(20).trim(),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email().max(254).toLowerCase(),
    password: z.string().min(1).max(128),
  }),
});
