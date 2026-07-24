import { z } from 'zod';
import { ReportTargetType } from '@prisma/client';

export const createReportSchema = z.object({
  body: z
    .object({
      targetType: z.nativeEnum(ReportTargetType),
      targetId: z.string().uuid(),
      reason: z.string().min(5).max(500).trim(),
    }),
});
