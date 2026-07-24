import { prisma } from '../../config/prisma';
import { NotFound, Forbidden, BadRequest, Conflict } from '../../utils/httpError';

export async function requestPurchase(buyerId: string, productId: string) {
  // 검증과 상태 전이를 하나의 트랜잭션 안에서 수행해 TOCTOU(확인-사용 시점 차이) 경합을 제거.
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: productId } });
    if (!product || product.status === 'BLOCKED') throw NotFound('Product not found');
    if (product.sellerId === buyerId) throw BadRequest('Cannot buy your own product');
    if (product.status === 'SOLD') throw Conflict('Product already sold');

    // 동일 구매자의 진행 중 요청 중복 방지
    const existing = await tx.transaction.findFirst({
      where: { productId, buyerId, status: 'REQUESTED' },
    });
    if (existing) return existing;

    // ON_SALE → RESERVED 로만 예약 전이(다른 트랜잭션이 이미 예약/판매했으면 0건 갱신)
    const reserved = await tx.product.updateMany({
      where: { id: productId, status: 'ON_SALE' },
      data: { status: 'RESERVED' },
    });
    if (reserved.count === 0) throw Conflict('Product is not available');

    return tx.transaction.create({ data: { productId, buyerId } });
  });
}

export async function complete(transactionId: string, sellerId: string) {
  const trx = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { product: { select: { sellerId: true } } },
  });
  if (!trx) throw NotFound('Transaction not found');
  // 판매자만 거래 완료 처리 가능
  if (trx.product.sellerId !== sellerId) throw Forbidden('Only the seller can complete');
  if (trx.status !== 'REQUESTED') throw Conflict('Transaction not in a completable state');

  return prisma.$transaction(async (tx) => {
    const updated = await tx.transaction.update({
      where: { id: transactionId }, data: { status: 'COMPLETED' },
    });
    await tx.product.update({ where: { id: trx.productId }, data: { status: 'SOLD' } });
    return updated;
  });
}

export async function myTransactions(userId: string) {
  return prisma.transaction.findMany({
    where: { OR: [{ buyerId: userId }, { product: { sellerId: userId } }] },
    include: {
      product: { select: { id: true, title: true, price: true, imagePath: true, sellerId: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}
