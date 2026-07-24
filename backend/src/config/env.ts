import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

// 환경변수 스키마 검증: Secret 하드코딩 금지, 시작 시 필수 값 강제
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(10000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be >= 32 chars'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be >= 32 chars'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL: z.string().default('7d'),
  REFRESH_TTL_SECONDS: z.coerce.number().default(7 * 24 * 60 * 60), // 쿠키 maxAge & denylist TTL
  CORS_ORIGIN: z.string().default('http://localhost:10001'),
  MAX_UPLOAD_BYTES: z.coerce.number().default(2 * 1024 * 1024), // 2MB
  REPORT_THRESHOLD: z.coerce.number().default(5),
  BCRYPT_ROUNDS: z.coerce.number().default(12),
  // 선택: 설정 시 분산 rate-limit + refresh 토큰 세션 폐기(denylist)에 사용. 미설정 시 인메모리 폴백.
  REDIS_URL: z.string().url().optional(),
  // 선택: PII 필드 암호화용 키(base64 인코딩된 32바이트). 설정 시에만 crypto 유틸 사용 가능.
  FIELD_ENCRYPTION_KEY: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  // 시작 즉시 실패 (fail-fast). 민감정보는 로그에 남기지 않음.
  // eslint-disable-next-line no-console
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
