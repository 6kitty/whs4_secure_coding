// JWT 서명/검증 — 위·변조 토큰 거부 확인
process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_at_least_32_chars_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_at_least_32_chars_diff';
process.env.DATABASE_URL = 'postgresql://x:y@localhost:5432/test';

import jwt from 'jsonwebtoken';
import { signAccessToken, verifyAccessToken } from '../src/utils/jwt';

describe('JWT', () => {
  it('signs and verifies an access token', () => {
    const token = signAccessToken({ sub: 'user-1', role: 'USER' });
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe('user-1');
    expect(payload.role).toBe('USER');
  });
  it('rejects a tampered token', () => {
    const token = signAccessToken({ sub: 'user-1', role: 'USER' });
    expect(() => verifyAccessToken(token + 'x')).toThrow();
  });
  it('rejects "alg: none" tokens (algorithm confusion)', () => {
    const forged = jwt.sign({ sub: 'attacker', role: 'ADMIN' }, '', {
      algorithm: 'none', issuer: 'secondhand-api', audience: 'secondhand-web',
    } as jwt.SignOptions);
    expect(() => verifyAccessToken(forged)).toThrow();
  });
  it('rejects tokens with wrong issuer/audience', () => {
    const wrong = jwt.sign({ sub: 'user-1', role: 'USER' }, process.env.JWT_ACCESS_SECRET!, {
      algorithm: 'HS256', issuer: 'evil', audience: 'evil',
    });
    expect(() => verifyAccessToken(wrong)).toThrow();
  });
});
