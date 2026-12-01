import "server-only";
import type { AiProvider } from "@prisma/client";
import { AI_PROVIDERS } from "@/lib/aiProviders";
import { markKeyFailed, markKeyUsed, usableAiKeys } from "../aiKeys";
import { getAiModels } from "../settings";
import { StreamBrokenError } from "./failure";
import { classifyError, modelFor, type AiCall } from "./providers";
import { ScanError } from "./schema";

/**
 * Chạy một lần gọi AI, xoay vòng các key admin đã nhập: hết key Gemini mới sang key OpenRouter.
 * Key hết lượt / sai thì ghi nhận rồi thử key kế tiếp. Sai tên model thì bỏ qua các key còn lại
 * của nơi đó (đổi key cũng không giúp được). Lỗi dữ liệu (ScanError) hoặc đứt giữa chừng thì dừng luôn.
 */
export async function withAnyKey<T>(run: (call: AiCall, ctx: { hasFallback: boolean }) => Promise<T>, tag: string): Promise<T> {
  const [keys, models] = await Promise.all([usableAiKeys(), getAiModels()]);
  if (keys.total === 0) throw new ScanError("Chưa có key AI — admin vào Cài đặt AI để thêm key");
  if (keys.usable.length === 0) {
    throw new ScanError("Mọi key AI đang tạm nghỉ (hết lượt hoặc key lỗi) — thử lại sau hoặc nhập tay");
  }

  const wrongModel = new Set<AiProvider>();
  let tried = 0;
  let lastMessage = "";
  for (const [index, key] of keys.usable.entries()) {
    if (wrongModel.has(key.provider)) continue;
    const call: AiCall = { provider: key.provider, apiKey: key.apiKey, model: modelFor(key.provider, models) };
    // Còn key của nơi khác phía sau không (chậm / sai model thì các key cùng nơi bị bỏ qua) → được phép bỏ cuộc sớm
    const hasFallback = keys.usable.slice(index + 1).some((k) => k.provider !== key.provider);
    tried++;
    try {
      const result = await run(call, { hasFallback });
      await markKeyUsed(key.id);
      return result;
    } catch (err) {
      if (err instanceof ScanError || err instanceof StreamBrokenError) throw err;
      const failure = classifyError(call, err);
      console.error(`[${tag}] ${AI_PROVIDERS[key.provider].name} key "${key.label}": ${failure.message}`);
      lastMessage = failure.message;
      if (failure.kind === "MODEL") wrongModel.add(key.provider);
      else await markKeyFailed(key.id, failure);
    }
  }
  throw new ScanError(`Đã thử hết ${tried} key AI (${lastMessage}) — thử lại sau hoặc nhập tay`);
}
