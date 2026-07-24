import { prisma } from '../../config/prisma';
import { stripTags } from '../../utils/sanitize';
import { env } from '../../config/env';
import { NotFound, BadRequest, Conflict } from '../../utils/httpError';
import { ReportTargetType } from '@prisma/client';

// 신고 누적 시 자동 조치: 상품 BLOCKED / 사용자 DORMANT
export async function createReport(
  reporterId: string,
  targetType: ReportTargetType,
  targetId: string,
  reason: string,
) {
  const cleanReason = stripTags(reason);

  if (targetType === 'PRODUCT') {
    const product = await prisma.product.findUnique({ where: { id: targetId } });
    if (!product) throw NotFound('Product not found');
    if (product.sellerId === reporterId) throw BadRequest('Cannot report your own product');

    try {
      await prisma.$transaction(async (tx) => {
        await tx.report.create({
          data: { reporterId, targetType, targetProductId: targetId, reason: cleanReason },
        });
        const updated = await tx.product.update({
          where: { id: targetId },
          data: { reportCount: { increment: 1 } },
        });
        if (updated.reportCount >= env.REPORT_THRESHOLD && updated.status !== 'BLOCKED') {
          await tx.product.update({ where: { id: targetId }, data: { status: 'BLOCKED' } });
        }
      });
    } catch (e: unknown) {
      if (isUniqueViolation(e)) throw Conflict('Already reported');
      throw e;
    }
    return;
  }

  // USER
  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) throw NotFound('User not found');
  if (targetId === reporterId) throw BadRequest('Cannot report yourself');

  try {
    await prisma.$transaction(async (tx) => {
      await tx.report.create({
        data: { reporterId, targetType, targetUserId: targetId, reason: cleanReason },
      });
      const updated = await tx.user.update({
        where: { id: targetId },
        data: { reportCount: { increment: 1 } },
      });
      if (updated.reportCount >= env.REPORT_THRESHOLD && updated.status !== 'DORMANT') {
        await tx.user.update({ where: { id: targetId }, data: { status: 'DORMANT' } });
      }
    });
  } catch (e: unknown) {
    if (isUniqueViolation(e)) throw Conflict('Already reported');
    throw e;
  }
}

function isUniqueViolation(e: unknown): boolean {
  return typeof e === 'object' && e !== null && 'code' in e && (e as { code?: string }).code === 'P2002';
}
