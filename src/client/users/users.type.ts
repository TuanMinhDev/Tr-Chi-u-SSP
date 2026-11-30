import type { z } from "zod";
import type { adminListUsers } from "@/server/services/users";
import type { updateUserSchema } from "@/server/validators/users";

export type IAdminUser = Awaited<ReturnType<typeof adminListUsers>>[number];

export type UpdateUserPayload = z.input<typeof updateUserSchema> & { id: number };
export type ResetPasswordPayload = { id: number; password: string };
