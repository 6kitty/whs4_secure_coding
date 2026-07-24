import path from 'path';
import fs from 'fs';
import { Prisma, ProductStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { stripTags } from '../../utils/sanitize';
import { NotFound, Forbidden } from '../../utils/httpError';

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

const LIST_SELECT = {
  id: true, title: true, price: true, category: true, imagePath: true,
  status: true, createdAt: true,
  seller: { select: { id: true, nickname: true } },
};

export async function list(params: { q?: string; category?: string; page: number; limit: number }) {
  const { q, category, page, limit } = params;
  // Prisma는 파라미터 바인딩으로 SQL Injection을 원천 차단
  const where: Prisma.ProductWhereInput = {
    status: { not: ProductStatus.BLOCKED },
    ...(category ? { category } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where, select: LIST_SELECT,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit, take: limit,
    }),
    prisma.product.count({ where }),
  ]);
  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: { seller: { select: { id: true, nickname: true } } },
  });
  if (!product || product.status === ProductStatus.BLOCKED) throw NotFound('Product not found');
  return product;
}

export async function create(
  sellerId: string,
  data: { title: string; description: string; price: number; category: string },
  imagePath?: string,
) {
  return prisma.product.create({
    data: {
      sellerId,
      title: stripTags(data.title),
      description: stripTags(data.description),
      price: BigInt(data.price), // 금액 컬럼은 BIGINT
      category: stripTags(data.category),
      imagePath: imagePath ?? null,
    },
  });
}

// 소유권 확인 헬퍼 (IDOR/Broken Access Control 방어)
async function assertOwner(id: string, userId: string) {
  const product = await prisma.product.findUnique({ where: { id }, select: { sellerId: true, status: true } });
  if (!product) throw NotFound('Product not found');
  if (product.sellerId !== userId) throw Forbidden('Not the owner');
  return product;
}

export async function update(id: string, userId: string, data: Record<string, unknown>) {
  await assertOwner(id, userId);
  const patch: Prisma.ProductUpdateInput = {};
  if (typeof data.title === 'string') patch.title = stripTags(data.title);
  if (typeof data.description === 'string') patch.description = stripTags(data.description);
  if (typeof data.price === 'number') patch.price = BigInt(data.price);
  if (typeof data.category === 'string') patch.category = stripTags(data.category);
  return prisma.product.update({ where: { id }, data: patch });
}

export async function remove(id: string, userId: string) {
  await assertOwner(id, userId);
  // 삭제 후 정리할 업로드 이미지 경로를 미리 확보(디스크 누수 방지)
  const meta = await prisma.product.findUnique({ where: { id }, select: { imagePath: true } });
  // [보안] Transaction 은 onDelete:Cascade 이므로, 진행 중(REQUESTED) 거래가 있는 상품을
  // 그대로 삭제하면 에스크로 보유 거래가 함께 삭제되어 구매자 잔액이 환불 없이 소실된다.
  // → 삭제 전에 하나의 트랜잭션 안에서 (1) 상품 행을 잠가 신규 구매를 차단하고
  //   (2) 진행 중 거래를 조건부로 환불·취소한 뒤 (3) 삭제한다.
  await prisma.$transaction(async (tx) => {
    // 상품 행 잠금 + 판매 불가 전이 → 동시 requestPurchase(ON_SALE→RESERVED)와의 경합 차단
    await tx.product.update({ where: { id }, data: { status: ProductStatus.BLOCKED } });

    const pending = await tx.transaction.findMany({
      where: { productId: id, status: 'REQUESTED' },
      select: { id: true, buyerId: true, amount: true },
    });
    for (const t of pending) {
      // 조건부 전이로 동시 complete/cancel 과의 경합에서 이중 환불 방지
      const cancelled = await tx.transaction.updateMany({
        where: { id: t.id, status: 'REQUESTED' },
        data: { status: 'CANCELLED' },
      });
      if (cancelled.count > 0) {
        const buyer = await tx.user.update({
          where: { id: t.buyerId },
          data: { balance: { increment: t.amount } },
          select: { balance: true },
        });
        // 원장: 환불 기록(append-only 감사 추적)
        await tx.ledgerEntry.create({
          data: {
            userId: t.buyerId, delta: t.amount, balanceAfter: buyer.balance,
            reason: 'REFUND', refType: 'TRANSACTION', refId: t.id,
          },
        });
      }
    }

    await tx.product.delete({ where: { id } });
  });

  // DB 삭제 성공 후 업로드 이미지 파일 정리(디스크 누수 방지).
  // imagePath는 서버가 생성한 "/uploads/<랜덤>" 형식이지만, basename만 사용해 경로조작 여지를 원천 차단.
  if (meta?.imagePath) {
    const filename = path.basename(meta.imagePath);
    fs.unlink(path.join(UPLOAD_DIR, filename), () => undefined);
  }
}

export async function changeStatus(id: string, userId: string, status: ProductStatus) {
  await assertOwner(id, userId);
  return prisma.product.update({ where: { id }, data: { status } });
}
