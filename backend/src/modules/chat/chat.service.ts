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
