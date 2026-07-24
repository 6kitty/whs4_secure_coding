import { Request, Response, NextFunction, RequestHandler } from 'express';

// async 컨트롤러의 예외를 errorHandler로 전달 (try/catch 반복 제거)
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
