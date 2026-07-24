import Redis from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

// REDIS_URL이 있으면 연결, 없으면 null(인메모리 폴백). 앱은 Redis 없이도 동작한다.
export const redis: Redis | null = env.REDIS_URL
  ? new Redis(env.REDIS_URL, { maxRetriesPerRequest: 2, enableOfflineQueue: false })
  : null;

if (redis) {
  redis.on('connect', () => logger.info('Redis connected'));
  // 연결 오류가 프로세스를 죽이지 않도록 처리(로그만)
  redis.on('error', (e) => logger.error('Redis error', { message: e.message }));
}
