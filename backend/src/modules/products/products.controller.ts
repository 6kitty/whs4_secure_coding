import { Request, Response } from 'express';
import * as service from './products.service';

export async function list(req: Request, res: Response) {
  const { q, category, page, limit } = req.query as unknown as {
    q?: string; category?: string; page: number; limit: number;
  };
  const result = await service.list({ q, category, page, limit });
  res.json(result);
}

export async function getById(req: Request, res: Response) {
  const product = await service.getById(req.params.id);
  res.json({ product });
}

export async function create(req: Request, res: Response) {
  const imagePath = req.file ? `/uploads/${req.file.filename}` : undefined;
  const product = await service.create(req.user!.id, req.body, imagePath);
  res.status(201).json({ product });
}

export async function update(req: Request, res: Response) {
  const product = await service.update(req.params.id, req.user!.id, req.body);
  res.json({ product });
}

export async function remove(req: Request, res: Response) {
  await service.remove(req.params.id, req.user!.id);
  res.status(204).send();
}

export async function changeStatus(req: Request, res: Response) {
  const product = await service.changeStatus(req.params.id, req.user!.id, req.body.status);
  res.json({ product });
}
