/** Nơi lấy key AI miễn phí — dùng chung cho màn Cài đặt AI và câu báo lỗi */
export const AI_PROVIDERS = {
  GEMINI: {
    name: "Gemini",
    site: "Google AI Studio",
    keyUrl: "https://aistudio.google.com/apikey",
    placeholder: "AIza…",
    role: "Dùng trước",
  },
  OPENROUTER: {
    name: "OpenRouter",
    site: "OpenRouter",
    keyUrl: "https://openrouter.ai/settings/keys",
    placeholder: "sk-or-v1-…",
    role: "Dự phòng khi Gemini hết lượt",
  },
} as const;

export type AiProviderName = keyof typeof AI_PROVIDERS;
/** Thứ tự dùng: hết key Gemini mới sang OpenRouter */
export const AI_PROVIDER_ORDER: AiProviderName[] = ["GEMINI", "OPENROUTER"];
