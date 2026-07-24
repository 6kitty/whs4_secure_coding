import type { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt';
import { env } from '../config/env';
import { logger } from '../utils/logger';

const GLOBAL_ROOM = 'global-chat';

let io: SocketIOServer | null = null;

// Socket.IO는 서버→클라이언트 실시간 push 전용으로만 사용한다.
// 메시지 저장/검증(Zod+sanitize)은 기존 REST 경로(POST /api/chat/global/messages)로만 이루어지고,
// 저장 성공 후 emitGlobalMessage()로 브로드캐스트한다.
// 클라이언트발 메시지 이벤트는 아예 등록하지 않아, 검증되지 않은 두 번째 쓰기 경로가 생기지 않도록 한다.
export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    path: '/socket.io',
    cors: {
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    },
  });

  // 핸드셰이크 단계에서 JWT Access 토큰 검증 — 미인증 소켓은 연결을 거부(비로그인 사용자에게 채팅 노출 방지)
  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error('unauthorized'));
    try {
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket: Socket) => {
    socket.join(GLOBAL_ROOM);
    socket.on('disconnect', () => {
      /* no-op: 별도 정리 상태 없음 */
    });
  });

  logger.info('Socket.IO realtime server initialized');
  return io;
}

export function emitGlobalMessage(message: unknown): void {
  io?.to(GLOBAL_ROOM).emit('global:message', message);
}
