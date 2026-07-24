import { Router } from 'express';
import * as controller from './chat.controller';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';
import { createRoomSchema, roomIdParam, sendMessageSchema } from '../../validators/chat.validator';

const router = Router();

router.get('/rooms', requireAuth, asyncHandler(controller.listRooms));
router.post('/rooms', requireAuth, validate(createRoomSchema), asyncHandler(controller.createRoom));
router.get('/rooms/:id/messages', requireAuth, validate(roomIdParam), asyncHandler(controller.listMessages));
router.post('/rooms/:id/messages', requireAuth, validate(sendMessageSchema), asyncHandler(controller.sendMessage));

export default router;
