import { Request, Response } from 'express';
import * as service from './reports.service';

export async function createReport(req: Request, res: Response) {
  const { targetType, targetId, reason } = req.body;
  await service.createReport(req.user!.id, targetType, targetId, reason);
  res.status(201).json({ message: 'Report submitted' });
}
