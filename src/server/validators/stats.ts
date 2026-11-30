import { z } from "zod";

/** GET /api/stats?period=2026-11|2026&userId= — không có userId = cả nhóm */
export const statsQuerySchema = z.object({
  userId: z.coerce.number().int().positive("Người không hợp lệ").optional(),
  period: z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, "Kỳ thống kê không hợp lệ (vd 2026-11 hoặc 2026)"),
});

export type StatsQuery = z.output<typeof statsQuerySchema>;
