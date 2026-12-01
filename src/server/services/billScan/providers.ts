import "server-only";
import type { AiProvider } from "@prisma/client";
import type { AiFailure } from "./failure";
import { checkGeminiKey, classifyGeminiError, generateJsonWithGemini, streamWithGemini } from "./gemini";
import { checkOpenRouterKey, classifyOpenRouterError, generateJsonWithOpenRouter, streamWithOpenRouter } from "./openrouter";

/** Một lần gọi AI: key của nơi nào + model của nơi đó */
export interface AiCall {
  provider: AiProvider;
  apiKey: string;
  model: string;
}

export function streamJson(c: AiCall, images: Buffer[], prompt: string, jsonSchema: object, onText: (text: string) => void) {
  return c.provider === "OPENROUTER"
    ? streamWithOpenRouter(c.apiKey, c.model, images, prompt, jsonSchema, onText)
    : streamWithGemini(c.apiKey, c.model, images, prompt, jsonSchema, onText);
}

/** Tuỳ chọn gọi AI một lần: độ sáng tạo (đọc hoá đơn = 0, viết lá bài cao hơn) + thời gian chờ tối đa mỗi key */
export interface GenerateOptions {
  temperature?: number;
  timeoutMs?: number;
  /** Gemini: suy nghĩ ít nhất (việc nhẹ như viết lá bài) — model không hỗ trợ thì tự hỏi lại kiểu thường */
  quickThinking?: boolean;
}

export function generateJson(c: AiCall, images: Buffer[], prompt: string, jsonSchema: object, opts: GenerateOptions = {}) {
  return c.provider === "OPENROUTER"
    ? generateJsonWithOpenRouter(c.apiKey, c.model, images, prompt, jsonSchema, opts)
    : generateJsonWithGemini(c.apiKey, c.model, images, prompt, jsonSchema, opts);
}

/** Kiểm tra key + model mà không tốn lượt đọc hoá đơn */
export function checkKey(c: AiCall): Promise<void> {
  return c.provider === "OPENROUTER" ? checkOpenRouterKey(c.apiKey, c.model) : checkGeminiKey(c.apiKey, c.model);
}

export function classifyError(c: AiCall, err: unknown): AiFailure {
  return c.provider === "OPENROUTER" ? classifyOpenRouterError(err, c.model) : classifyGeminiError(err, c.model);
}

/** Model đang chọn cho nơi cấp key này */
export function modelFor(provider: AiProvider, models: { model: string; openrouterModel: string }) {
  return provider === "OPENROUTER" ? models.openrouterModel : models.model;
}
