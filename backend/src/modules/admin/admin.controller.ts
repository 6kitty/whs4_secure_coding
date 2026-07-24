import { Request, Response } from 'express';
import * as service from './admin.service';

export async function listUsers(req: Request, res: Response) {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  res.json(await service.listUsers(page, limit));
}
export async function setUserStatus(req: Request, res: Response) {
  res.json({ user: await service.setUserStatus(req.params.id, req.body.status) });
}
export async function listProducts(req: Request, res: Response) {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  res.json(await service.listProducts(page, limit));
}
export async function setProductStatus(req: Request, res: Response) {
  res.json({ product: await service.setProductStatus(req.params.id, req.body.status) });
}
export async function listReports(req: Request, res: Response) {
  const { page, limit } = req.query as unknown as { page: number; limit: number };
  res.json(await service.listReports(page, limit));
}
