import './config/bigint'; // BigInt(금액) JSON 직렬화 전역 설정 (import 부작용, 최상단)
import express, { Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import hpp from 'hpp';
import path from 'path';
import { env } from './config/env';
import { globalLimiter } from './middleware/rateLimit';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';

import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/users/users.routes';
import productRoutes from './modules/products/products.routes';
import transactionRoutes from './modules/transactions/transactions.routes';
import chatRoutes from './modules/chat/chat.routes';
import reportRoutes from './modules/reports/reports.routes';
import adminRoutes from './modules/admin/admin.routes';

export function createApp(): Application {
  const app = express();

  // 신뢰 프록시를 루프백/사설 대역으로 한정.
  // 'trust proxy: 1'은 백엔드에 직접 연결한 공격자가 X-Forwarded-For 를 위조하면
  // req.ip 가 조작되어 IP당 rate limit(브루트포스 방어)을 우회할 수 있다.
  // 내부 프록시(nginx/Caddy, 도커 사설망·localhost)만 신뢰하고 외부 직결 클라이언트의
  // XFF 는 무시하여 실제 소켓 IP로 제한하도록 한다.
  app.set('trust proxy', ['loopback', 'linklocal', 'uniquelocal']);

  // 보안 HTTP 헤더 (Clickjacking/XSS 등 완화)
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:'],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"], // Clickjacking 방지
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // 허용 Origin만 CORS + credentials(쿠키) 허용
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '100kb' })); // 과도한 페이로드 차단
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(cookieParser());
  app.use(hpp()); // HTTP Parameter Pollution 방지
  app.use(globalLimiter);

  // 인증 토큰/PII를 담는 API 응답이 브라우저 bfcache·중간 프록시 캐시에 저장되지 않도록 강제.
  // (OWASP ASVS 3.7/8.3.4, PCI-DSS 계열의 민감데이터 캐시 금지 원칙)
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // 업로드 파일 정적 제공 (읽기 전용, 실행 방지 헤더)
  app.use(
    '/uploads',
    express.static(path.resolve(process.cwd(), 'uploads'), {
      setHeaders: (res) => {
        res.setHeader('Content-Security-Policy', "default-src 'none'");
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
