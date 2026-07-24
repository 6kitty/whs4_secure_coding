import { PrismaClient } from '@prisma/client';
import { isProd } from './env';

// 단일 PrismaClient 인스턴스 (커넥션 풀 재사용)
export const prisma = new PrismaClient({
  log: isProd ? ['warn', 'error'] : ['warn', 'error'],
});
