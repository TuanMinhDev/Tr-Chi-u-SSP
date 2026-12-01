import { z } from "zod";
import { cleanCardText, DRAW_ADD_MAX, DRAW_AI_COUNT, DRAW_CARD_MAX, DRAW_DECK_MAX } from "@/lib/draw";

const cardText = z
  .string({ error: "Nhập nội dung lá bài" })
  .transform(cleanCardText)
  .pipe(z.string().min(1, "Nhập nội dung lá bài").max(DRAW_CARD_MAX, `Mỗi lá tối đa ${DRAW_CARD_MAX} ký tự`));

/** Thêm nhiều lá một lần (tự gõ, hoặc các lá AI viết đã chọn / sửa) */
export const addCardsSchema = z.object({
  contents: z
    .array(z.string())
    .min(1, "Chọn hoặc gõ ít nhất một lá")
    .max(DRAW_ADD_MAX, `Mỗi lần thêm tối đa ${DRAW_ADD_MAX} lá`),
});

/** Sửa nội dung một lá */
export const updateCardSchema = z.object({ content: cardText });

/** Nhờ AI viết lá bài theo chủ đề */
export const suggestCardsSchema = z.object({
  topic: z
    .string({ error: "Nhập chủ đề bộ bài" })
    .transform(cleanCardText)
    .pipe(z.string().min(2, "Nhập chủ đề bộ bài").max(200, "Chủ đề tối đa 200 ký tự")),
  count: z.coerce.number().int().min(3).max(20).default(DRAW_AI_COUNT),
  /** Lá đang soạn dở (chưa thêm vào bộ) — AI viết lá khác, không lặp lại */
  exclude: z.array(z.string().max(DRAW_CARD_MAX * 2)).max(DRAW_DECK_MAX).default([]),
});

/** GET lịch sử bốc: ?gameId= (bỏ trống = ván gần nhất) */
export const drawHistoryQuerySchema = z.object({ gameId: z.coerce.number().int().positive().optional() });

export type AddCardsInput = z.output<typeof addCardsSchema>;
export type SuggestCardsInput = z.output<typeof suggestCardsSchema>;
