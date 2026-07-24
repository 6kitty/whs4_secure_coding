import { prisma } from '../../config/prisma';
import { stripTags } from '../../utils/sanitize';
import { NotFound, Forbidden, BadRequest } from '../../utils/httpError';

export async function createOrGetRoom(buyerId: string, productId: string) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.status === 'BLOCKED') throw NotFound('Product not found');
  if (product.sellerId === buyerId) throw BadRequest('Cannot start chat on your own product');

  const existing = await prisma.chatRoom.findUnique({
    where: { productId_buyerId: { productId, buyerId } },
  });
  if (existing) return existing;

  return prisma.chatRoom.create({
    data: { productId, buyerId, sellerId: product.sellerId },
  });
}

// 참여자만 접근 가능 (IDOR 방어)
async function assertParticipant(roomId: string, userId: string) {
  const room = await prisma.chatRoom.findUnique({ where: { id: roomId } });
  if (!room) throw NotFound('Room not found');
  if (room.buyerId !== userId && room.sellerId !== userId) throw Forbidden('Not a participant');
  return room;
}

export async function listRooms(userId: string) {
  return prisma.chatRoom.findMany({
    where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
    include: {
      product: { select: { id: true, title: true, imagePath: true } },
      buyer: { select: { id: true, nickname: true } },
      seller: { select: { id: true, nickname: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100, // 무제한 조회로 인한 부하 방지(최근 100개 방)
  });
}

export async function listMessages(roomId: string, userId: string) {
  await assertParticipant(roomId, userId);
  return prisma.message.findMany({
    where: { roomId },
    select: { id: true, senderId: true, content: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
    take: 200,
  });
}

export async function sendMessage(roomId: string, userId: string, content: string) {
  await assertParticipant(roomId, userId);
  return prisma.message.create({
    data: { roomId, senderId: userId, content: stripTags(content) },
    select: { id: true, senderId: true, content: true, createdAt: true },
  });
}

// 전체(오픈) 채팅 — 별도 방 개념 없이 로그인한 모든 사용자가 공유하는 단일 스트림.
// 휴면(DORMANT) 사용자는 로그인/세션 갱신이 막혀 있어 유효한 Access 토큰을 새로 발급받지 못하므로
// requireAuth를 통과한 시점에 이미 활동 계정임이 보장된다(악성 유저 필터링과 연계).
export async function listGlobalMessages(before: Date | undefined, limit: number) {
  const messages = await prisma.globalMessage.findMany({
    where: before ? { createdAt: { lt: before } } : undefined,
    select: {
      id: true, content: true, createdAt: true,
      sender: { select: { id: true, nickname: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
  return messages.reverse(); // 화면 표시는 오래된 → 최신 순
}

export async function sendGlobalMessage(userId: string, content: string) {
  return prisma.globalMessage.create({
    data: { senderId: userId, content: stripTags(content) },
    select: {
      id: true, content: true, createdAt: true,
      sender: { select: { id: true, nickname: true } },
    },
  });
}
