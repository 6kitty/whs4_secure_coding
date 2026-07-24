// 예측 가능한(운영상) 에러. errorHandler가 이 타입만 상세 메시지를 노출한다.
export class HttpError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  constructor(statusCode: number, message: string, code = 'ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.name = 'HttpError';
  }
}

export const BadRequest = (m = 'Bad request') => new HttpError(400, m, 'BAD_REQUEST');
export const Unauthorized = (m = 'Unauthorized') => new HttpError(401, m, 'UNAUTHORIZED');
export const PaymentRequired = (m = 'Insufficient balance') => new HttpError(402, m, 'INSUFFICIENT_BALANCE');
export const Forbidden = (m = 'Forbidden') => new HttpError(403, m, 'FORBIDDEN');
export const NotFound = (m = 'Not found') => new HttpError(404, m, 'NOT_FOUND');
export const Conflict = (m = 'Conflict') => new HttpError(409, m, 'CONFLICT');
export const TooMany = (m = 'Too many requests') => new HttpError(429, m, 'RATE_LIMITED');
