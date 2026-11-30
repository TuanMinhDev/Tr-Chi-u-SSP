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

/** GET /api/history/summary?userId= (cũng dùng cho /api/history/drinks/summary) */
export const historySummarySchema = z.object({ userId });

/** GET /api/history/drinks?userId=&before=2026-11-20 — `before`: các ngày trên hoá đơn trước ngày này (trang sau) */
export const drinkHistoryQuerySchema = z.object({
  userId: userId.optional(),
  before: z.iso.date({ error: "Ngày không hợp lệ" }).optional(),
});

export type DrinkHistoryQuery = z.output<typeof drinkHistoryQuerySchema>;

/** GET /api/history/calendar?userId=&month=2026-11 — `month`: tháng mới nhất của trang (mặc định tháng này) */
export const drinkCalendarQuerySchema = z.object({
  userId: userId.optional(),
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Tháng không hợp lệ")
    .optional(),
});

export type DrinkCalendarQuery = z.output<typeof drinkCalendarQuerySchema>;
