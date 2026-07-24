import { prisma } from '../../config/prisma';
import { NotFound, Forbidden, BadRequest, Conflict, PaymentRequired } from '../../utils/httpError';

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

    // 송금(에스크로): 구매자 잔액에서 상품가를 선차감해 보관. 잔액 부족 시 0건 갱신으로 감지(이중 송금/음수잔액 방지).
    // gte 조건부 원자적 갱신이므로 동시 요청이 몰려도 잔액이 음수로 내려가지 않는다.
    const charged = await tx.user.updateMany({
      where: { id: buyerId, balance: { gte: product.price } },
      data: { balance: { decrement: product.price } },
    });
    if (charged.count === 0) throw PaymentRequired('Insufficient balance');

    const buyer = await tx.user.findUnique({ where: { id: buyerId }, select: { balance: true } });
    const trx = await tx.transaction.create({
      data: { productId, buyerId, amount: product.price },
    });
    // 원장: 에스크로 선차감 기록(append-only 감사 추적)
    await tx.ledgerEntry.create({
      data: {
        userId: buyerId, delta: -product.price, balanceAfter: buyer!.balance,
        reason: 'ESCROW_HOLD', refType: 'TRANSACTION', refId: trx.id,
      },
    });
    return trx;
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

  return prisma.$transaction(async (tx) => {
    // REQUESTED 상태에서만 COMPLETED로 조건부 전이 → 동시 완료 요청으로 인한 이중 정산(중복 송금) 방지
    const updated = await tx.transaction.updateMany({
      where: { id: transactionId, status: 'REQUESTED' },
      data: { status: 'COMPLETED' },
    });
    if (updated.count === 0) throw Conflict('Transaction not in a completable state');

    await tx.product.update({ where: { id: trx.productId }, data: { status: 'SOLD' } });
    // 에스크로 보관 중이던 금액을 판매자에게 정산(요청 시점 스냅샷 금액 — 이후 가격 변경과 무관)
    const seller = await tx.user.update({
      where: { id: sellerId },
      data: { balance: { increment: trx.amount } },
      select: { balance: true },
    });
    // 원장: 판매자 정산 기록
    await tx.ledgerEntry.create({
      data: {
        userId: sellerId, delta: trx.amount, balanceAfter: seller.balance,
        reason: 'SETTLEMENT', refType: 'TRANSACTION', refId: transactionId,
      },
    });

    return tx.transaction.findUniqueOrThrow({ where: { id: transactionId } });
  });
}

export async function cancel(transactionId: string, buyerId: string) {
  const trx = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!trx) throw NotFound('Transaction not found');
  // 구매를 요청한 본인만 취소 가능(IDOR 방어)
  if (trx.buyerId !== buyerId) throw Forbidden('Only the requester can cancel');

  return prisma.$transaction(async (tx) => {
    // REQUESTED 상태에서만 CANCELLED로 조건부 전이 → 완료 처리와의 경합에서 이중 환불 방지
    const updated = await tx.transaction.updateMany({
      where: { id: transactionId, status: 'REQUESTED' },
      data: { status: 'CANCELLED' },
    });
    if (updated.count === 0) throw Conflict('Transaction not in a cancellable state');

    // 에스크로 금액 환불
    const buyer = await tx.user.update({
      where: { id: buyerId },
      data: { balance: { increment: trx.amount } },
      select: { balance: true },
    });
    // 원장: 구매자 환불 기록
    await tx.ledgerEntry.create({
      data: {
        userId: buyerId, delta: trx.amount, balanceAfter: buyer.balance,
        reason: 'REFUND', refType: 'TRANSACTION', refId: transactionId,
      },
    });
    // 이 거래로 예약되었던 상품을 다시 판매중으로 전환(다른 경로로 이미 SOLD/BLOCKED 됐다면 건드리지 않음)
    await tx.product.updateMany({
      where: { id: trx.productId, status: 'RESERVED' },
      data: { status: 'ON_SALE' },
    });

    return tx.transaction.findUniqueOrThrow({ where: { id: transactionId } });
  });
}

export async function myTransactions(userId: string) {
  return prisma.transaction.findMany({
    where: { OR: [{ buyerId: userId }, { product: { sellerId: userId } }] },
    include: {
      product: { select: { id: true, title: true, price: true, imagePath: true, sellerId: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100, // 무제한 조회로 인한 메모리/DB 부하 방지(최근 100건)
  });
}
