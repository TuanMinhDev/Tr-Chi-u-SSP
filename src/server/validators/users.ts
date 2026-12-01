import { z } from "zod";
import { checkBankPair, fullNameSchema, nicknameSchema, optionalAccountNoSchema, optionalBankBinSchema, passwordSchema, phoneSchema } from "./auth";

export const updateUserSchema = z.object({
  role: z.enum(["ADMIN", "MEMBER"]).optional(),
  active: z.boolean().optional(),
});

export const resetPasswordSchema = z.object({ password: passwordSchema });

/**
 * Hồ sơ của chính mình — tên chủ tài khoản trên QR tự lấy từ Họ và tên.
 * Ngân hàng + STK không bắt buộc, trừ khi đang ở phòng chia tiền (máy chủ kiểm).
 */
export const updateMeSchema = z
  .object({
    fullName: fullNameSchema,
    displayName: nicknameSchema,
    /** Bỏ trống = giữ tên đăng nhập hiện tại (tài khoản "admin" tạo sẵn); có nhập thì phải là SĐT hợp lệ */
    phone: z.union([z.literal(""), phoneSchema]),
    bankBin: optionalBankBinSchema,
    bankAccountNo: optionalAccountNoSchema,
  })
  .superRefine(checkBankPair);

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
