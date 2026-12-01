import { z } from "zod";
import { findBank } from "@/lib/banks";
import { isJoinCodeShape, JOIN_CODE_RULE, normalizeJoinCode } from "@/lib/joinCode";
import { toBankAccountName } from "@/lib/vietqr";

const name = z.string().trim().min(1, "Nhập tên phòng").max(100, "Tên phòng quá dài");
const description = z.string().trim().max(255, "Mô tả quá dài").nullable();
const memberIds = z.array(z.number().int().positive()).max(200);

/** Mã vào phòng admin tự nhập (gõ thường / có dấu / có dấu cách cũng được, app chuẩn hoá) */
export const joinCodeSchema = z
  .string({ error: "Nhập mã phòng" })
  .transform(normalizeJoinCode)
  .pipe(z.string().min(1, "Nhập mã phòng").refine(isJoinCodeShape, JOIN_CODE_RULE));

const kind = z.enum(["BILL", "DRAW"], { error: "Loại phòng không hợp lệ" });

/** Admin tạo phòng: tên + mã phòng tự nhập (bắt buộc, không trùng phòng khác) + loại phòng */
export const createRoomSchema = z.object({
  name,
  kind: kind.default("BILL"),
  joinCode: joinCodeSchema,
  description: description.default(null),
  memberIds: memberIds.default([]),
});

export const updateRoomSchema = z.object({
  name: name.optional(),
  joinCode: joinCodeSchema.optional(),
  description: description.optional(),
  archived: z.boolean().optional(),
});

export const roomMembersSchema = z.object({ memberIds });

/** Admin phong một người trong phòng làm chủ phòng */
export const roomOwnerSchema = z.object({ userId: z.coerce.number({ error: "Chọn người" }).int().positive("Chọn người") });

/** Thành viên tự tạo phòng (có thể phải trả phí mở phòng): loại + tên + mã */
export const memberCreateRoomSchema = z.object({ kind, name, joinCode: joinCodeSchema });

/** Admin đặt phí mở phòng (0 = miễn phí) */
export const roomFeeSchema = z.object({
  amount: z.coerce.number({ error: "Nhập số tiền" }).int("Số tiền phải là số nguyên").min(0, "Phí không âm").max(10_000_000, "Phí quá lớn"),
});

/** Admin đổi tài khoản nhận phí mở phòng (tên chủ tài khoản không bắt buộc — app ngân hàng tự hiện tên thật khi quét) */
export const roomFeeAccountSchema = z.object({
  bankBin: z.string().refine((bin) => findBank(bin) !== undefined, "Chọn ngân hàng"),
  accountNo: z.string().trim().regex(/^\d{6,19}$/, "Số tài khoản 6–19 chữ số"),
  accountName: z.string().max(50).optional().default("").transform(toBankAccountName),
});

/** Vào phòng bằng mã (người chưa ở phòng nào) */
export const joinRoomSchema = z.object({ code: z.string().min(1, "Nhập mã phòng").max(20).transform(normalizeJoinCode) });

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
export type MemberCreateRoomInput = z.infer<typeof memberCreateRoomSchema>;
export type RoomFeeAccountInput = z.infer<typeof roomFeeAccountSchema>;
