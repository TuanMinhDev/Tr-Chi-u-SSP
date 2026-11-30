import { ok, readJson, route } from "@/server/http";
import { getAiModels, setAiModels } from "@/server/services/settings";
import { requireAdmin } from "@/server/session";
import { aiSettingsSchema } from "@/server/validators/ai";

/** Model Gemini (dùng trước) + model OpenRouter (dự phòng) */
export const GET = route(async () => {
  await requireAdmin();
  return ok(await getAiModels());
});

export const PUT = route(async (req) => {
  await requireAdmin();
  return ok(await setAiModels(await readJson(req, aiSettingsSchema)));
});
