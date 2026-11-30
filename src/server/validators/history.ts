import { z } from "zod";

/** Nhóm hoạt động: tất cả · chụp / chốt / sửa hoá đơn · trả tiền */
export const HISTORY_KINDS = ["all", "scan", "pay"] as const;
export type HistoryKind = (typeof HISTORY_KINDS)[number];

const userId = z.coerce.number().int().positive("Người không hợp lệ");

/** GET /api/history?userId=&kind=&before= — `before`: lấy các hoạt động trước thời điểm này (trang sau) */
export const historyQuerySchema = z.object({
  userId: userId.optional(),
  kind: z.enum(HISTORY_KINDS, { error: "Loại hoạt động không hợp lệ" }).default("all"),
  before: z.iso.datetime({ offset: true, error: "Thời điểm không hợp lệ" }).transform((v) => new Date(v)).optional(),
});

export type HistoryQuery = z.output<typeof historyQuerySchema>;

/** GET /api/history/summary?userId= */
export const historySummarySchema = z.object({ userId });
