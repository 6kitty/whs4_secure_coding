import { Prisma, ProductStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { stripTags } from '../../utils/sanitize';
import { NotFound, Forbidden } from '../../utils/httpError';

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
      price: data.price,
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
  if (typeof data.price === 'number') patch.price = data.price;
  if (typeof data.category === 'string') patch.category = stripTags(data.category);
  return prisma.product.update({ where: { id }, data: patch });
}

export async function remove(id: string, userId: string) {
  await assertOwner(id, userId);
  await prisma.product.delete({ where: { id } });
}

export async function changeStatus(id: string, userId: string, status: ProductStatus) {
  await assertOwner(id, userId);
  return prisma.product.update({ where: { id }, data: { status } });
}
