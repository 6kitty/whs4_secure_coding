import rateLimit, { Options } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { redis } from '../config/redis';

// Redis가 있으면 분산 저장소 사용(다중 인스턴스에서 카운터 공유), 없으면 인메모리 폴백.
function makeStore(prefix: string): Options['store'] | undefined {
  const client = redis;
  if (!client) return undefined;
  const call = client.call.bind(client) as unknown as (...args: string[]) => Promise<unknown>;
  return new RedisStore({
    // ioredis 명령을 rate-limit-redis에 전달
    sendCommand: (...args: string[]) => call(...args) as Promise<never>,
    prefix,
  });
}

// 전역: 브루트포스/DoS 완화
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore('rl:global:'),
});

// 인증(로그인/회원가입): 엄격한 제한
export const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 'RATE_LIMITED', message: 'Too many attempts, try again later' },
  store: makeStore('rl:auth:'),
});

// 민감 쓰기 작업(비밀번호 변경, 신고 등): 중간 강도 제한
export const sensitiveLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 'RATE_LIMITED', message: 'Too many requests, try again later' },
  store: makeStore('rl:sensitive:'),
});

// 전체 채팅 전송: 스팸/도배 방지(1인당 분당 제한)
export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 'RATE_LIMITED', message: 'Sending too fast, slow down' },
  store: makeStore('rl:chat:'),
});

// 리소스 생성(상품/거래/채팅방 등 DB 행이 쌓이는 쓰기): DB 고갈/도배 방지.
// IP가 아닌 "계정(userId)" 기준으로 제한해 IP를 바꿔가며 한 계정으로 대량 생성하는 것을 차단한다.
// (requireAuth 이후에 사용해야 req.user가 채워진다.)
export const writeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req): string => req.user?.id ?? req.ip ?? 'anonymous',
  message: { code: 'RATE_LIMITED', message: 'Too many writes, slow down' },
  store: makeStore('rl:write:'),
});
