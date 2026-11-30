import { ok, readJson, route } from "@/server/http";
import { createAiKey, listAiKeys } from "@/server/services/aiKeys";
import { requireAdmin } from "@/server/session";
import { createAiKeySchema } from "@/server/validators/ai";

/** Danh sách key AI — Gemini trước, OpenRouter sau (chỉ hiện 4 ký tự cuối) */
export const GET = route(async () => {
  await requireAdmin();
  return ok(await listAiKeys());
});

export const POST = route(async (req) => {
  await requireAdmin();
  return ok(await createAiKey(await readJson(req, createAiKeySchema)), { status: 201 });
});
