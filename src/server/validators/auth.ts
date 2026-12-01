import { z } from "zod";
import { lookMatchesGender } from "@/lib/avatar/look";
import { findBank } from "@/lib/banks";
import { normalizeJoinCode } from "@/lib/joinCode";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { avatarLookSchema, genderSchema } from "./avatar";

export const passwordSchema = z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(100, "Mật khẩu quá dài");

/** Số điện thoại di động VN; chấp nhận "0912 345 678", "+84912345678" */
export const phoneSchema = z
  .string()
  .transform(normalizePhone)
  .refine(isValidPhone, "Số điện thoại gồm 10 số, bắt đầu bằng 0");

export const fullNameSchema = z.string().trim().min(2, "Nhập họ và tên").max(100, "Họ tên quá dài");
export const nicknameSchema = z.string().trim().min(1, "Nhập biệt danh").max(40, "Biệt danh tối đa 40 ký tự");
export const bankBinSchema = z.string().refine((bin) => Boolean(findBank(bin)), "Chọn ngân hàng");
export const accountNoSchema = z
  .string()
  .transform((v) => v.replace(/\s+/g, ""))
  .refine((v) => /^[0-9A-Za-z]{4,30}$/.test(v), "Số tài khoản 4–30 ký tự, chỉ gồm chữ và số");

/** Ngân hàng không bắt buộc: "" (hoặc bấm xoá trong ô chọn → null) = chưa có */
export const optionalBankBinSchema = z
  .union([z.literal(""), z.null(), bankBinSchema])
  .default("")
  .transform((v) => v ?? "");
/** Số tài khoản không bắt buộc: "" = chưa có */
export const optionalAccountNoSchema = z
  .string()
  .default("")
  .transform((v) => v.replace(/\s+/g, ""))
  .refine((v) => v === "" || /^[0-9A-Za-z]{4,30}$/.test(v), "Số tài khoản 4–30 ký tự, chỉ gồm chữ và số");

/**
 * Ngân hàng + số tài khoản: bỏ trống cả hai được (chưa ở phòng chia tiền), điền một ô thì phải điền ô kia.
 * Dùng trong .superRefine ở form đăng ký / sửa hồ sơ (cả trình duyệt lẫn máy chủ).
 */
export function checkBankPair(v: { bankBin: string; bankAccountNo: string }, ctx: z.RefinementCtx) {
  if (v.bankBin && !v.bankAccountNo) ctx.addIssue({ code: "custom", path: ["bankAccountNo"], message: "Nhập số tài khoản của ngân hàng đã chọn" });
  if (!v.bankBin && v.bankAccountNo) ctx.addIssue({ code: "custom", path: ["bankBin"], message: "Chọn ngân hàng của số tài khoản này" });
}

/** Báo khi vào phòng chia tiền mà chưa có tài khoản nhận tiền */
export const BANK_REQUIRED_MESSAGE = "Phòng chia tiền cần ngân hàng + số tài khoản để mọi người chuyển tiền cho bạn";

export const loginSchema = z.object({
  /** Số điện thoại (tài khoản admin tạo sẵn đăng nhập bằng "admin") */
  phone: z.string().min(1, "Nhập số điện thoại").transform(normalizePhone),
  password: z.string().min(1, "Nhập mật khẩu"),
});

/**
 * Tự đăng ký: Họ tên, biệt danh, SĐT, ngân hàng + STK nhận tiền (không bắt buộc — vào phòng chia tiền thì bắt buộc),
 * mật khẩu, giới tính + avatar (chọn ngẫu nhiên theo giới tính), mã phòng (không bắt buộc — có mã thì vào thẳng phòng).
 */
export const registerFieldsSchema = z.object({
  fullName: fullNameSchema,
  displayName: nicknameSchema,
  phone: phoneSchema,
  bankBin: optionalBankBinSchema,
  bankAccountNo: optionalAccountNoSchema,
  password: passwordSchema,
  gender: genderSchema,
  avatar: avatarLookSchema,
  roomCode: z.string().max(20).default("").transform(normalizeJoinCode),
});

/** Kiểu tóc của avatar phải khớp giới tính (trang đăng ký dùng lại khi thêm ô "Nhập lại mật khẩu") */
export const avatarMatchesGender = (v: { avatar: z.infer<typeof avatarLookSchema>; gender: z.infer<typeof genderSchema> }) =>
  lookMatchesGender(v.avatar, v.gender);

export const registerSchema = registerFieldsSchema
  .refine(avatarMatchesGender, { message: "Avatar không hợp giới tính đã chọn", path: ["avatar"] })
  .superRefine(checkBankPair);

/** Đổi mật khẩu; `phone` bắt buộc khi tài khoản chưa có SĐT thật (admin tạo sẵn) */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Nhập mật khẩu hiện tại"),
  newPassword: passwordSchema,
  /** Không bắt buộc — bỏ trống thì giữ tên đăng nhập hiện tại (vd "admin") */
  phone: z.preprocess((v) => (v === "" || v === null ? undefined : v), phoneSchema.optional()),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
