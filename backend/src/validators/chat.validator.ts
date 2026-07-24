import { z } from 'zod';

export const createRoomSchema = z.object({
  body: z.object({ productId: z.string().uuid() }),
});

export const roomIdParam = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const sendMessageSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({ content: z.string().min(1).max(1000) }),
});
