import { prisma } from '../../config/prisma';
import { verifyPassword, hashPassword } from '../../utils/password';
import { stripTags } from '../../utils/sanitize';
import { NotFound, BadRequest } from '../../utils/httpError';

const PUBLIC_SELECT = { id: true, nickname: true, bio: true, createdAt: true };

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, nickname: true, bio: true, role: true, status: true, balance: true, createdAt: true },
  });
  if (!user) throw NotFound('User not found');
  return user;
}

export async function getPublicProfile(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: PUBLIC_SELECT });
  if (!user) throw NotFound('User not found');
  return user;
}

export async function updateProfile(userId: string, data: { nickname?: string; bio?: string }) {
  const patch: { nickname?: string; bio?: string } = {};
  if (data.nickname !== undefined) patch.nickname = stripTags(data.nickname);
  if (data.bio !== undefined) patch.bio = stripTags(data.bio);
  const user = await prisma.user.update({
    where: { id: userId },
    data: patch,
    select: { id: true, nickname: true, bio: true },
  });
  return user;
}

export async function changePassword(userId: string, current: string, next: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw NotFound('User not found');
  const ok = await verifyPassword(current, user.passwordHash);
  if (!ok) throw BadRequest('Current password is incorrect');
  const passwordHash = await hashPassword(next);
  // tokenVersion 증가 → 기존에 발급된 모든 refresh 토큰 무효화(비번 변경 시 강제 재로그인)
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash, tokenVersion: { increment: 1 } },
  });
}
