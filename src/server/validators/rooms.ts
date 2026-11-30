import { z } from "zod";
import { isJoinCodeShape, JOIN_CODE_RULE, normalizeJoinCode } from "@/lib/joinCode";

const name = z.string().trim().min(1, "Nhập tên phòng").max(100, "Tên phòng quá dài");
const description = z.string().trim().max(255, "Mô tả quá dài").nullable();
const memberIds = z.array(z.number().int().positive()).max(200);

/** Mã vào phòng admin tự nhập (gõ thường / có dấu / có dấu cách cũng được, app chuẩn hoá) */
export const joinCodeSchema = z
  .string({ error: "Nhập mã phòng" })
  .transform(normalizeJoinCode)
  .pipe(z.string().min(1, "Nhập mã phòng").refine(isJoinCodeShape, JOIN_CODE_RULE));

/** Admin tạo phòng: tên + mã phòng tự nhập (bắt buộc, không trùng phòng khác) */
export const createRoomSchema = z.object({
  name,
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

/** Vào phòng bằng mã (người chưa ở phòng nào) */
export const joinRoomSchema = z.object({ code: z.string().min(1, "Nhập mã phòng").max(20).transform(normalizeJoinCode) });

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
