import { prisma } from '../../config/prisma';
import { hashPassword, verifyPassword, dummyVerify } from '../../utils/password';
import { signAccessToken, signRefreshToken } from '../../utils/jwt';
import { tokenStore } from '../../config/tokenStore';
import { stripTags } from '../../utils/sanitize';
import { Conflict, Unauthorized, Forbidden } from '../../utils/httpError';

export async function register(email: string, password: string, nickname: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw Conflict('Email already registered');

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { email, passwordHash, nickname: stripTags(nickname) },
    select: { id: true, email: true, nickname: true, role: true },
  });
  return user;
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });

  // 사용자가 없어도 bcrypt 연산을 수행해 응답 시간을 일정하게 유지(타이밍 기반 열거 방지).
  if (!user) {
    await dummyVerify(password);
    throw Unauthorized('Invalid email or password');
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) throw Unauthorized('Invalid email or password');

  if (user.status === 'DORMANT') throw Forbidden('Account is suspended');

  const jti = tokenStore.newJti();
  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refreshToken = signRefreshToken(user.id, user.tokenVersion, jti);
  return {
    accessToken,
    refreshToken,
    user: { id: user.id, email: user.email, nickname: user.nickname, role: user.role },
  };
}

// Refresh 토큰 회전(rotation) + 재사용 탐지.
// - tokenVersion 불일치 → 비번변경/전체폐기 이후 → 거부
// - jti가 denylist에 있음 → 이미 회전된 토큰의 재사용(탈취 정황) → 전체 세션 폐기 후 거부
// - 정상 → 기존 jti 폐기하고 새 Access/Refresh 발급
export async function refreshSession(userId: string, tokenVersion: number, jti: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true, tokenVersion: true },
  });
  if (!user || user.status === 'DORMANT') throw Unauthorized('Session invalid');
  if (user.tokenVersion !== tokenVersion) throw Unauthorized('Session expired');

  if (await tokenStore.isRevoked(jti)) {
    // 재사용 감지: 안전하게 해당 사용자의 모든 refresh 토큰 무효화
    await prisma.user.update({ where: { id: user.id }, data: { tokenVersion: { increment: 1 } } });
    throw Unauthorized('Token reuse detected');
  }

  await tokenStore.revoke(jti); // 회전: 사용된 토큰 폐기
  const newJti = tokenStore.newJti();
  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refreshToken = signRefreshToken(user.id, user.tokenVersion, newJti);
  return { accessToken, refreshToken };
}

// 로그아웃: 현재 refresh 토큰(jti) 즉시 폐기
export async function revokeRefresh(jti: string) {
  await tokenStore.revoke(jti);
}
