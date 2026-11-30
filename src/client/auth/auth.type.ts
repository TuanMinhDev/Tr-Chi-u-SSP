import type { z } from "zod";
import type { toMe } from "@/server/services/users";
import type { changePasswordSchema, loginSchema, registerSchema } from "@/server/validators/auth";
import type { updateMeSchema } from "@/server/validators/users";
import type { updateAvatarSchema } from "@/server/validators/avatar";

export type IMe = ReturnType<typeof toMe>;
export type IBank = NonNullable<IMe["bank"]>;

export type LoginPayload = z.input<typeof loginSchema>;
export type RegisterPayload = z.input<typeof registerSchema>;
export type ChangePasswordPayload = z.input<typeof changePasswordSchema>;
export type UpdateMePayload = z.input<typeof updateMeSchema>;
export type UpdateAvatarPayload = z.input<typeof updateAvatarSchema>;
