import { Request, Response } from 'express';
import * as service from './transactions.service';

export async function requestPurchase(req: Request, res: Response) {
  const trx = await service.requestPurchase(req.user!.id, req.body.productId);
  res.status(201).json({ transaction: trx });
}

export async function complete(req: Request, res: Response) {
  const trx = await service.complete(req.params.id, req.user!.id);
  res.json({ transaction: trx });
}

export async function cancel(req: Request, res: Response) {
  const trx = await service.cancel(req.params.id, req.user!.id);
  res.json({ transaction: trx });
}

export async function myTransactions(req: Request, res: Response) {
  const items = await service.myTransactions(req.user!.id);
  res.json({ items });
}
