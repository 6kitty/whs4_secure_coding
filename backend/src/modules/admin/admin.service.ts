import { prisma } from '../../config/prisma';
import { UserStatus, ProductStatus } from '@prisma/client';

export async function listUsers(page: number, limit: number) {
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, email: true, nickname: true, role: true, status: true, reportCount: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit, take: limit,
    }),
    prisma.user.count(),
  ]);
  return { items, total, page, limit };
}

export async function setUserStatus(id: string, status: UserStatus) {
  return prisma.user.update({
    where: { id }, data: { status, ...(status === 'ACTIVE' ? { reportCount: 0 } : {}) },
    select: { id: true, status: true, reportCount: true },
  });
}

export async function listProducts(page: number, limit: number) {
  const [items, total] = await Promise.all([
    prisma.product.findMany({
      select: { id: true, title: true, price: true, status: true, reportCount: true, sellerId: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit, take: limit,
    }),
    prisma.product.count(),
  ]);
  return { items, total, page, limit };
}

export async function setProductStatus(id: string, status: ProductStatus) {
  return prisma.product.update({
    where: { id }, data: { status, ...(status === 'ON_SALE' ? { reportCount: 0 } : {}) },
    select: { id: true, status: true, reportCount: true },
  });
}

export async function listReports(page: number, limit: number) {
  const [items, total] = await Promise.all([
    prisma.report.findMany({
      include: {
        reporter: { select: { id: true, nickname: true } },
        targetUser: { select: { id: true, nickname: true } },
        targetProduct: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit, take: limit,
    }),
    prisma.report.count(),
  ]);
  return { items, total, page, limit };
}
