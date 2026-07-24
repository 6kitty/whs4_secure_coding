import { Request, Response } from 'express';
import * as service from './chat.service';
import { emitGlobalMessage } from '../../realtime/io';

export async function createRoom(req: Request, res: Response) {
  const room = await service.createOrGetRoom(req.user!.id, req.body.productId);
  res.status(201).json({ room });
}

export async function listRooms(req: Request, res: Response) {
  const rooms = await service.listRooms(req.user!.id);
  res.json({ rooms });
}

export async function listMessages(req: Request, res: Response) {
  const messages = await service.listMessages(req.params.id, req.user!.id);
  res.json({ messages });
}

export async function sendMessage(req: Request, res: Response) {
  const message = await service.sendMessage(req.params.id, req.user!.id, req.body.content);
  res.status(201).json({ message });
}

export async function listGlobalMessages(req: Request, res: Response) {
  const before = req.query.before ? new Date(req.query.before as string) : undefined;
  const limit = Number(req.query.limit);
  const messages = await service.listGlobalMessages(before, limit);
  res.json({ messages });
}

export async function sendGlobalMessage(req: Request, res: Response) {
  const message = await service.sendGlobalMessage(req.user!.id, req.body.content);
  res.status(201).json({ message });
  // DB 저장 성공 후에만 실시간 브로드캐스트(단일 검증된 쓰기 경로 유지)
  emitGlobalMessage(message);
}
