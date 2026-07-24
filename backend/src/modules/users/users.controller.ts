import { Request, Response } from 'express';
import * as service from './users.service';

export async function getMe(req: Request, res: Response) {
  const user = await service.getMe(req.user!.id);
  res.json({ user });
}

export async function getPublicProfile(req: Request, res: Response) {
  const user = await service.getPublicProfile(req.params.id);
  res.json({ user });
}

export async function updateProfile(req: Request, res: Response) {
  const user = await service.updateProfile(req.user!.id, req.body);
  res.json({ user });
}

export async function changePassword(req: Request, res: Response) {
  await service.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
  res.status(204).send();
}
