import "server-only";
import { config } from "../config";
import { prisma } from "../prisma";

const AI_MODEL = "ai.model";
const OPENROUTER_MODEL = "ai.openrouterModel";

async function getSetting(key: string, fallback: string): Promise<string> {
  const row = await prisma.appSetting.findUnique({ where: { key } });
  return row?.value || fallback;
}

async function setSetting(key: string, value: string) {
  await prisma.appSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

/** Model Gemini đang dùng để đọc hoá đơn */
export function getAiModel(): Promise<string> {
  return getSetting(AI_MODEL, config.defaultAiModel);
}

/** Model của từng nơi cấp key: Gemini (dùng trước) + OpenRouter (dự phòng) */
export async function getAiModels() {
  const [model, openrouterModel] = await Promise.all([
    getAiModel(),
    getSetting(OPENROUTER_MODEL, config.defaultOpenRouterModel),
  ]);
  return { model, openrouterModel };
}

export async function setAiModels(input: { model?: string; openrouterModel?: string }) {
  if (input.model) await setSetting(AI_MODEL, input.model);
  if (input.openrouterModel) await setSetting(OPENROUTER_MODEL, input.openrouterModel);
  return getAiModels();
}
