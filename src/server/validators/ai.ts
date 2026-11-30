import { z } from "zod";

export const aiProviderSchema = z.enum(["GEMINI", "OPENROUTER"]);
export type AiProviderName = z.infer<typeof aiProviderSchema>;

/** Key OpenRouter luôn bắt đầu bằng "sk-or-" — dán nhầm loại thì báo ngay */
const OPENROUTER_PREFIX = "sk-or-";

export const createAiKeySchema = z
  .object({
    provider: aiProviderSchema.default("GEMINI"),
    label: z.string().trim().min(1, "Đặt tên gợi nhớ cho key").max(100),
    apiKey: z
      .string()
      .trim()
      .min(20, "Key quá ngắn")
      .max(200)
      .regex(/^[A-Za-z0-9_\-.]+$/, "Key chỉ gồm chữ, số, dấu - _ ."),
  })
  .superRefine(({ provider, apiKey }, ctx) => {
    const looksOpenRouter = apiKey.startsWith(OPENROUTER_PREFIX);
    if (provider === "GEMINI" && looksOpenRouter) {
      ctx.addIssue({ code: "custom", path: ["apiKey"], message: "Đây là key OpenRouter — chọn loại OpenRouter" });
    }
    if (provider === "OPENROUTER" && !looksOpenRouter) {
      ctx.addIssue({ code: "custom", path: ["apiKey"], message: `Key OpenRouter bắt đầu bằng ${OPENROUTER_PREFIX}…` });
    }
  });

export const updateAiKeySchema = z.object({
  label: z.string().trim().min(1).max(100).optional(),
  active: z.boolean().optional(),
  /** Bỏ trạng thái "hết lượt" để dùng lại ngay */
  resetExhausted: z.boolean().optional(),
});

/** Thứ tự ưu tiên: danh sách id từ trên xuống */
export const reorderAiKeysSchema = z.object({ ids: z.array(z.number().int().positive()).max(100) });

export const aiSettingsSchema = z
  .object({
    /** Model Gemini, vd gemini-flash-latest */
    model: z
      .string()
      .trim()
      .min(1, "Nhập tên model")
      .max(100)
      .regex(/^[a-z0-9.\-]+$/, "Tên model chỉ gồm chữ thường, số, dấu . -")
      .optional(),
    /** Model OpenRouter, vd google/gemma-4-31b-it:free */
    openrouterModel: z
      .string()
      .trim()
      .min(1, "Nhập tên model")
      .max(150)
      .regex(/^[a-z0-9][a-z0-9._\-]*\/[a-z0-9._\-]+(:[a-z0-9\-]+)?$/, "Tên model OpenRouter dạng hãng/model, vd google/gemma-4-31b-it:free")
      .optional(),
  })
  .refine((v) => v.model || v.openrouterModel, "Nhập tên model");

export type CreateAiKeyInput = z.infer<typeof createAiKeySchema>;
export type UpdateAiKeyInput = z.infer<typeof updateAiKeySchema>;
export type AiSettingsInput = z.infer<typeof aiSettingsSchema>;
