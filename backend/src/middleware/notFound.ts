import { Request, Response } from 'express';

export const notFound = (_req: Request, res: Response) => {
  res.status(404).json({ code: 'NOT_FOUND', message: 'Resource not found' });
};
