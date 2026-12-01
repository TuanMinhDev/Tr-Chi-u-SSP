import "server-only";
import { config } from "../../config";
import { extractJson, StreamBrokenError, type AiFailure } from "./failure";
import { ScanError } from "./schema";

/**
 * OpenRouter: một key dùng được nhiều model, có model miễn phí (đuôi ":free") đọc được ảnh.
 * API giống OpenAI (chat/completions) nên gọi thẳng bằng fetch, không cần thêm thư viện.
 */
export class OpenRouterError extends Error {
  constructor(
    /** 0 = không gọi được (mạng / quá thời gian) */
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 120_000;

/** Không phải model nào trên OpenRouter cũng nhận JSON schema → dán schema vào cuối hướng dẫn */
function withJsonInstruction(prompt: string, jsonSchema: object) {
  return `${prompt}\n\nCHỈ trả về MỘT object JSON hợp lệ (không giải thích, không markdown), đúng JSON Schema sau:\n${JSON.stringify(jsonSchema)}`;
}

function requestBody(model: string, images: Buffer[], prompt: string, jsonSchema: object, stream: boolean, temperature = 0) {
  return {
    model,
    stream,
    temperature,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "user",
        content: [
          ...images.map((image) => ({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${image.toString("base64")}` } })),
          { type: "text", text: withJsonInstruction(prompt, jsonSchema) },
        ],
      },
    ],
  };
}

async function errorText(res: Response): Promise<string> {
  const text = await res.text().catch(() => "");
  try {
    const json = JSON.parse(text) as { error?: { message?: unknown } };
    return String(json.error?.message ?? text);
  } catch {
    return text || res.statusText;
  }
}

async function call(path: string, apiKey: string, init: RequestInit = {}, timeoutMs = TIMEOUT_MS): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${config.openRouterBaseUrl()}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new OpenRouterError(0, "Không gọi được OpenRouter");
  }
  if (!res.ok) throw new OpenRouterError(res.status, await errorText(res));
  return res;
}

function parseResult(text: string, emptyMessage: string, brokenMessage: string): unknown {
  if (!text.trim()) throw new ScanError(emptyMessage);
  try {
    return JSON.parse(extractJson(text)) as unknown;
  } catch {
    throw new ScanError(brokenMessage);
  }
}

type Chunk = { error?: { code?: unknown; message?: unknown }; choices?: { delta?: { content?: unknown } }[] };

/** Giống streamWithGemini: nhận chữ dần dần để app hiện từng món, trả JSON thô cuối cùng */
export async function streamWithOpenRouter(
  apiKey: string,
  model: string,
  images: Buffer[],
  prompt: string,
  jsonSchema: object,
  onText: (text: string) => void,
) {
  const res = await call("/chat/completions", apiKey, {
    method: "POST",
    body: JSON.stringify(requestBody(model, images, prompt, jsonSchema, true)),
  });
  if (!res.body) throw new ScanError("AI không trả về kết quả, bạn nhập tay giúp nhé");

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let newline: number;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        // Dòng ": OPENROUTER PROCESSING" chỉ để giữ kết nối
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") continue;
        const chunk = JSON.parse(data) as Chunk;
        if (chunk.error) throw new OpenRouterError(Number(chunk.error.code) || 502, String(chunk.error.message ?? "Lỗi"));
        const delta = chunk.choices?.[0]?.delta?.content;
        if (typeof delta !== "string" || !delta) continue;
        text += delta;
        const start = text.indexOf("{");
        if (start >= 0) onText(text.slice(start));
      }
    }
  } catch (err) {
    if (text) throw new StreamBrokenError("Mất kết nối với OpenRouter giữa chừng, thử lại nhé");
    throw err;
  }
  return parseResult(text, "AI không trả về kết quả, bạn nhập tay giúp nhé", "AI trả về dữ liệu hỏng, bạn nhập tay giúp nhé");
}

/** Gửi ảnh (có thể không ảnh) + hướng dẫn, nhận một JSON (không stream) — đọc hoá đơn xe, viết lá bài */
export async function generateJsonWithOpenRouter(
  apiKey: string,
  model: string,
  images: Buffer[],
  prompt: string,
  jsonSchema: object,
  opts: { temperature?: number; timeoutMs?: number } = {},
) {
  const res = await call(
    "/chat/completions",
    apiKey,
    { method: "POST", body: JSON.stringify(requestBody(model, images, prompt, jsonSchema, false, opts.temperature ?? 0)) },
    opts.timeoutMs ?? TIMEOUT_MS,
  );
  const json = (await res.json()) as Chunk & { choices?: { message?: { content?: unknown } }[] };
  if (json.error) throw new OpenRouterError(Number(json.error.code) || 502, String(json.error.message ?? "Lỗi"));
  const text = json.choices?.[0]?.message?.content;
  return parseResult(
    typeof text === "string" ? text : "",
    "AI không đọc được hoá đơn xe, bạn nhập số tiền giúp nhé",
    "AI trả về dữ liệu hỏng, bạn nhập số tiền giúp nhé",
  );
}

/** Kiểm tra key (không tốn lượt) + model có trên OpenRouter và đọc được ảnh */
export async function checkOpenRouterKey(apiKey: string, model: string) {
  await call("/key", apiKey, {}, 15_000);
  const res = await call("/models", apiKey, {}, 15_000);
  const list = ((await res.json()) as { data?: { id: string; architecture?: { input_modalities?: string[] } }[] }).data ?? [];
  const found = list.find((m) => m.id === model);
  if (!found) throw new OpenRouterError(404, `Model ${model} not found`);
  if (!found.architecture?.input_modalities?.includes("image")) throw new OpenRouterError(400, `Model ${model} does not support image input`);
}

/** Phân loại lỗi OpenRouter để biết nên đổi key hay dừng */
export function classifyOpenRouterError(err: unknown, model: string): AiFailure {
  if (!(err instanceof OpenRouterError) || err.status === 0) {
    return { kind: "OTHER", message: "Không gọi được OpenRouter, kiểm tra mạng" };
  }
  const { status, message: text } = err;
  if (/data policy|privacy/i.test(text)) {
    return {
      kind: "INVALID_KEY",
      message: "Tài khoản OpenRouter chưa cho dùng model miễn phí — vào openrouter.ai/settings/privacy bật lên",
    };
  }
  if (status === 429) {
    const perDay = /per[- ]?day|daily/i.test(text);
    return {
      kind: "QUOTA",
      until: perDay ? nextUtcMidnight() : new Date(Date.now() + 60_000),
      message: perDay ? "Hết lượt miễn phí trong ngày của OpenRouter" : "OpenRouter đang giới hạn lượt (theo phút), thử lại sau",
    };
  }
  if (status === 402) {
    return { kind: "QUOTA", until: new Date(Date.now() + 60 * 60_000), message: "Tài khoản OpenRouter đang âm tiền — nạp thêm hoặc dùng key khác" };
  }
  if (status === 401 || status === 403) return { kind: "INVALID_KEY", message: "Key không hợp lệ hoặc đã bị thu hồi" };
  if (status === 404 || (status === 400 && /model|image|endpoint/i.test(text))) {
    return {
      kind: "MODEL",
      message: `OpenRouter không có model "${model}" hoặc model không đọc được ảnh — đổi model trong Cài đặt AI`,
    };
  }
  return { kind: "OTHER", message: `OpenRouter lỗi ${status}, thử lại sau` };
}

/** Lượt miễn phí theo ngày của OpenRouter reset lúc 0h UTC (7:00 sáng giờ Việt Nam) */
function nextUtcMidnight(): Date {
  const reset = new Date();
  reset.setUTCHours(24, 0, 0, 0);
  return reset;
}
