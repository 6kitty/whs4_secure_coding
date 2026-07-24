import crypto from 'crypto';
import { redis } from './redis';
import { env } from './env';

// Refresh 토큰 jti 기반 폐기 목록(denylist).
// Redis가 있으면 서버측 세션 폐기/재사용 탐지가 활성화되고, 없으면 no-op(폴백).
export const tokenStore = {
  newJti(): string {
    return crypto.randomUUID();
  },

  async isRevoked(jti: string): Promise<boolean> {
    if (!redis) return false;
    try {
      return (await redis.exists(`revoked_jti:${jti}`)) === 1;
    } catch {
      // Redis 장애 시 인증 자체를 막지 않도록 보수적으로 false 반환(가용성 우선)
      return false;
    }
  },

  async revoke(jti: string): Promise<void> {
    if (!redis) return;
    try {
      // 원 refresh 토큰 만료 시점까지만 보관하면 충분
      await redis.set(`revoked_jti:${jti}`, '1', 'EX', Math.max(1, env.REFRESH_TTL_SECONDS));
    } catch {
      /* best-effort */
    }
  },
};
