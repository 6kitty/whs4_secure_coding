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

export const sendGlobalMessageSchema = z.object({
  body: z.object({ content: z.string().min(1).max(1000) }),
});

export const listGlobalQuery = z.object({
  query: z.object({
    // 커서 기반 페이지네이션(해당 시각 이전 메시지). 생략 시 최신 메시지부터.
    before: z.string().datetime().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  }),
});
