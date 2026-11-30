import type { z } from "zod";
import type { listAiKeys, testAiKey } from "@/server/services/aiKeys";
import type { createAiKeySchema, updateAiKeySchema } from "@/server/validators/ai";

export type IAiKey = Awaited<ReturnType<typeof listAiKeys>>[number];
export type IAiKeyTest = Awaited<ReturnType<typeof testAiKey>>;
/** Model Gemini (dùng trước) + model OpenRouter (dự phòng) */
export type IAiSettings = { model: string; openrouterModel: string };

export type CreateAiKeyPayload = z.input<typeof createAiKeySchema>;
export type UpdateAiKeyPayload = z.input<typeof updateAiKeySchema> & { id: number };
