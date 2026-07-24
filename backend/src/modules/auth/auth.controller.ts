import { Request, Response } from 'express';
import * as service from './auth.service';
import { verifyRefreshToken, RefreshPayload } from '../../utils/jwt';
import { Unauthorized } from '../../utils/httpError';
import { isProd, env } from '../../config/env';

const REFRESH_COOKIE = 'refresh_token';
const cookieOpts = {
  httpOnly: true,            // JS 접근 차단 (XSS로 토큰 탈취 방지)
  secure: isProd,            // HTTPS 전용 (운영)
  sameSite: 'strict' as const, // CSRF 완화
  path: '/api/auth',
  maxAge: env.REFRESH_TTL_SECONDS * 1000,
};

export async function register(req: Request, res: Response) {
  const { email, password, nickname } = req.body;
  const user = await service.register(email, password, nickname);
  res.status(201).json({ user });
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const { accessToken, refreshToken, user } = await service.login(email, password);
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOpts);
  res.json({ accessToken, user });
}

export async function refresh(req: Request, res: Response) {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw Unauthorized('No refresh token');
  let payload: RefreshPayload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw Unauthorized('Invalid refresh token');
  }
  // 회전: 새 Refresh 토큰을 쿠키로 재설정하고 새 Access 토큰 반환
  const { accessToken, refreshToken } = await service.refreshSession(payload.sub, payload.tv, payload.jti);
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOpts);
  res.json({ accessToken });
}

export async function logout(req: Request, res: Response) {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await service.revokeRefresh(payload.jti); // 현재 세션 즉시 폐기
    } catch {
      /* 만료/위조 토큰은 무시 */
    }
  }
  res.clearCookie(REFRESH_COOKIE, { ...cookieOpts, maxAge: undefined });
  res.status(204).send();
}
