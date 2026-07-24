import { Router } from 'express';
import * as controller from './chat.controller';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { chatLimiter, writeLimiter } from '../../middleware/rateLimit';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createRoomSchema, roomIdParam, sendMessageSchema,
  listGlobalQuery, sendGlobalMessageSchema,
} from '../../validators/chat.validator';

const router = Router();

// 전체(오픈) 채팅 — 상품/참여자와 무관하게 로그인한 모든 사용자가 공유
router.get('/global/messages', requireAuth, validate(listGlobalQuery), asyncHandler(controller.listGlobalMessages));
router.post('/global/messages', requireAuth, chatLimiter, validate(sendGlobalMessageSchema), asyncHandler(controller.sendGlobalMessage));

router.get('/rooms', requireAuth, asyncHandler(controller.listRooms));
router.post('/rooms', requireAuth, writeLimiter, validate(createRoomSchema), asyncHandler(controller.createRoom));
router.get('/rooms/:id/messages', requireAuth, validate(roomIdParam), asyncHandler(controller.listMessages));
router.post('/rooms/:id/messages', requireAuth, validate(sendMessageSchema), asyncHandler(controller.sendMessage));

export default router;
