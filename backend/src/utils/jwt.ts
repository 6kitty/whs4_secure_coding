import jwt, { SignOptions, VerifyOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { Role } from '@prisma/client';

const ISSUER = 'secondhand-api';
const AUDIENCE = 'secondhand-web';
const ALG: jwt.Algorithm = 'HS256';

export interface AccessPayload {
  sub: string;   // user id
  role: Role;
}

export interface RefreshPayload {
  sub: string;   // user id
  tv: number;    // tokenVersion — 서버측 토큰 무효화 판단
  jti: string;   // 토큰 고유 식별자 — Redis denylist / 재사용 탐지
}

const baseSign: SignOptions = { algorithm: ALG, issuer: ISSUER, audience: AUDIENCE };
// 알고리즘/발급자/대상 고정 → alg 혼동(none/RS256↔HS256) 공격 및 타 서비스 토큰 재사용 차단
const baseVerify: VerifyOptions = { algorithms: [ALG], issuer: ISSUER, audience: AUDIENCE };

export const signAccessToken = (payload: AccessPayload): string =>
  jwt.sign(payload, env.JWT_ACCESS_SECRET, { ...baseSign, expiresIn: env.ACCESS_TOKEN_TTL } as SignOptions);

export const signRefreshToken = (userId: string, tokenVersion: number, jti: string): string =>
  jwt.sign({ sub: userId, tv: tokenVersion, jti }, env.JWT_REFRESH_SECRET, {
    ...baseSign,
    expiresIn: env.REFRESH_TOKEN_TTL,
  } as SignOptions);

export const verifyAccessToken = (token: string): AccessPayload =>
  jwt.verify(token, env.JWT_ACCESS_SECRET, baseVerify) as AccessPayload;

export const verifyRefreshToken = (token: string): RefreshPayload =>
  jwt.verify(token, env.JWT_REFRESH_SECRET, baseVerify) as RefreshPayload;
