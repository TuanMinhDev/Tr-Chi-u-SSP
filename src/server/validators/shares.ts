import { z } from "zod";

const money = z.coerce.number().int("Số tiền phải là số nguyên").max(1_000_000_000);

/**
 * Người nợ báo đã trả (multipart):
 * proof = chuyển khoản kèm ảnh bill · noProof = chuyển khoản nhưng quên chụp bill · cash = trả tiền mặt
 */
export const claimSchema = z.object({
  amount: money.min(1, "Số tiền phải lớn hơn 0"),
  method: z.enum(["proof", "noProof", "cash"], { error: "Chọn cách trả: chuyển khoản, quên chụp bill hoặc tiền mặt" }).default("proof"),
});

export type ClaimMethod = z.infer<typeof claimSchema>["method"];

/** Người trả quán nhắc một người còn nợ mình */
export const remindSchema = z.object({ userId: z.coerce.number({ error: "Chọn người cần nhắc" }).int().positive("Chọn người cần nhắc") });

/** Trả gộp mọi khoản đang nợ cùng một người (multipart: shareIds "12,15" + method [+ image]) — mỗi khoản báo đúng phần còn nợ */
export const claimManySchema = z.object({
  shareIds: z
    .string()
    .transform((v) => [...new Set(v.split(",").map((x) => Number(x.trim())))])
    .pipe(z.array(z.number().int().positive("Khoản không hợp lệ")).min(1, "Chọn ít nhất 1 khoản").max(50)),
  method: claimSchema.shape.method,
});

/** Người trả quán báo chưa nhận được */
export const rejectSchema = z.object({
  reason: z.string().trim().max(300).default(""),
});

/** Admin xử lý: tổng số tiền người trả quán đã thực nhận của người này + lý do (+ ảnh) */
export const resolveSchema = z.object({
  paidAmount: money.min(0, "Không được âm"),
  reason: z.string().trim().min(3, "Ghi lý do").max(500),
});
