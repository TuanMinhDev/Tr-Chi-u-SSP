import { z } from "zod";
import { isAvatarLook, lookMatchesGender, type AvatarLook } from "@/lib/avatar/look";

export const genderSchema = z.enum(["MALE", "FEMALE"], { message: "Chọn Nam hoặc Nữ" });
export const avatarLookSchema = z.custom<AvatarLook>(isAvatarLook, { message: "Avatar không hợp lệ, bấm đổi avatar khác" });

/** Đổi avatar ở mục Tôi: kiểu tóc phải khớp giới tính */
export const updateAvatarSchema = z
  .object({ gender: genderSchema, avatar: avatarLookSchema })
  .refine((v) => lookMatchesGender(v.avatar, v.gender), { message: "Avatar không hợp giới tính đã chọn", path: ["avatar"] });

export type UpdateAvatarInput = z.infer<typeof updateAvatarSchema>;
