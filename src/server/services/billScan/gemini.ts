import "server-only";
import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { StreamBrokenError, type AiFailure } from "./failure";
import { ScanError } from "./schema";

/**
 * Gemini miễn phí lúc nhanh (vài giây) lúc kẹt hàng chờ (đo được 78–174 giây cho cùng một ảnh).
 * Quá thời gian này mà chưa có chữ nào thì bỏ, để app chuyển ngay sang key dự phòng (OpenRouter).
 * Đổi được bằng biến AI_FIRST_TOKEN_TIMEOUT_MS (test dùng số nhỏ).
 */
const firstTokenTimeoutMs = () => Number(process.env.AI_FIRST_TOKEN_TIMEOUT_MS) || 40_000;
/** Đã bắt đầu trả chữ thì cho chạy tiếp, nhưng cả lần gọi không quá chừng này (Vercel cắt ở 300 giây) */
const TOTAL_TIMEOUT_MS = 150_000;

/** Gemini chưa trả lời gì sau `firstTokenTimeoutMs` */
export class GeminiTimeoutError extends Error {}

/** Hẹn giờ huỷ: chưa có chữ đầu tiên sau `firstMs` → huỷ; có chữ rồi thì chỉ còn giới hạn tổng */
function deadline(firstMs = firstTokenTimeoutMs()) {
  const ctrl = new AbortController();
  let timedOut = false;
  const first = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, firstMs);
  const total = setTimeout(() => ctrl.abort(), TOTAL_TIMEOUT_MS);
  return {
    signal: ctrl.signal,
    gotFirstToken: () => clearTimeout(first),
    /** Lỗi do hết hạn chờ → đổi thành GeminiTimeoutError để chuyển sang key dự phòng */
    wrap: (err: unknown) => (timedOut ? new GeminiTimeoutError(`Gemini chưa trả lời sau ${Math.round(firstMs / 1000)} giây`) : err),
    done: () => {
      clearTimeout(first);
      clearTimeout(total);
    },
  };
}

/**
 * Gửi 1–6 ảnh (JPEG) của cùng một đơn cho Gemini bằng 1 key, nhận kết quả dạng stream:
 * mỗi đoạn chữ mới gọi `onText(toànBộChữĐãNhận)` để app hiện dần từng món. Trả JSON thô cuối cùng.
 */
export async function streamWithGemini(
  apiKey: string,
  model: string,
  images: Buffer[],
  prompt: string,
  jsonSchema: object,
  onText: (text: string) => void,
) {
  const client = new GoogleGenAI({ apiKey });
  const timer = deadline();
  const stream = await client.models
    .generateContentStream({
      model,
      contents: [
        {
          role: "user",
          parts: [
            ...images.map((image) => ({ inlineData: { mimeType: "image/jpeg", data: image.toString("base64") } })),
            { text: prompt },
          ],
        },
      ],
      config: { responseMimeType: "application/json", responseJsonSchema: jsonSchema, temperature: 0, abortSignal: timer.signal },
    })
    .catch((err: unknown) => {
      timer.done();
      throw timer.wrap(err);
    });

  let text = "";
  try {
    for await (const chunk of stream) {
      if (!chunk.text) continue;
      timer.gotFirstToken();
      text += chunk.text;
      onText(text);
    }
  } catch (err) {
    if (text) throw new StreamBrokenError("Mất kết nối với Gemini giữa chừng, thử lại nhé");
    throw timer.wrap(err);
  } finally {
    timer.done();
  }

  if (!text) throw new ScanError("AI không trả về kết quả, bạn nhập tay giúp nhé");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ScanError("AI trả về dữ liệu hỏng, bạn nhập tay giúp nhé");
  }
}

/**
 * Gửi ảnh (có thể không ảnh) + hướng dẫn, nhận một JSON (không stream) — đọc hoá đơn xe, viết lá bài.
 * `timeoutMs` ngắn hơn mặc định → chậm thì chuyển key dự phòng sớm (biến AI_FIRST_TOKEN_TIMEOUT_MS nhỏ hơn thì theo biến).
 */
export async function generateJsonWithGemini(
  apiKey: string,
  model: string,
  images: Buffer[],
  prompt: string,
  jsonSchema: object,
  opts: { temperature?: number; timeoutMs?: number; quickThinking?: boolean } = {},
) {
  const timer = deadline(opts.timeoutMs ? Math.min(opts.timeoutMs, firstTokenTimeoutMs()) : firstTokenTimeoutMs());
  const ai = new GoogleGenAI({ apiKey });
  const ask = (quick: boolean) =>
    ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [...images.map((image) => ({ inlineData: { mimeType: "image/jpeg", data: image.toString("base64") } })), { text: prompt }],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: jsonSchema,
        temperature: opts.temperature ?? 0,
        abortSignal: timer.signal,
        // Việc nhẹ (viết lá bài) không cần "suy nghĩ" lâu → trả lời nhanh hơn nhiều
        ...(quick ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } } : {}),
      },
    });
  const res = await ask(Boolean(opts.quickThinking))
    .catch((err: unknown) => {
      // Model không nhận mức suy nghĩ MINIMAL → hỏi lại kiểu thường (vẫn trong cùng hạn giờ)
      if (opts.quickThinking && err instanceof ApiError && err.status === 400 && /thinking/i.test(err.message)) return ask(false);
      throw err;
    })
    .catch((err: unknown) => {
      throw timer.wrap(err);
    })
    .finally(timer.done);
  if (!res.text) throw new ScanError("AI không đọc được hoá đơn xe, bạn nhập số tiền giúp nhé");
  try {
    return JSON.parse(res.text) as unknown;
  } catch {
    throw new ScanError("AI trả về dữ liệu hỏng, bạn nhập số tiền giúp nhé");
  }
}

/** Kiểm tra key + model mà không tốn lượt đọc hoá đơn */
export async function checkGeminiKey(apiKey: string, model: string) {
  await new GoogleGenAI({ apiKey }).models.get({ model });
}

/** Phân loại lỗi Gemini để biết nên đổi key hay dừng */
export function classifyGeminiError(err: unknown, model: string): AiFailure {
  // Chậm là do hàng chờ của Google (key nào cũng vậy) → không ghi lỗi lên key, sang ngay key dự phòng
  if (err instanceof GeminiTimeoutError) {
    return { kind: "MODEL", message: `Gemini đang chậm (chưa trả lời sau ${firstTokenTimeoutMs() / 1000} giây) — chuyển sang key dự phòng` };
  }
  if (!(err instanceof ApiError)) {
    return { kind: "OTHER", message: "Không gọi được Gemini, kiểm tra mạng" };
  }
  const text = err.message;
  if (err.status === 429) {
    const perDay = /per ?day/i.test(text);
    return {
      kind: "QUOTA",
      until: perDay ? nextDailyReset() : new Date(Date.now() + retryDelayMs(text)),
      message: perDay ? "Hết lượt miễn phí trong ngày" : "Hết lượt miễn phí trong phút",
    };
  }
  if (err.status === 401 || err.status === 403 || (err.status === 400 && /api[ _]?key/i.test(text))) {
    return { kind: "INVALID_KEY", message: "Key không hợp lệ hoặc đã bị thu hồi" };
  }
  // Model quá tải giờ cao điểm: key nào cũng vậy → không ghi lỗi lên key, bỏ qua các key Gemini còn lại
  if (err.status === 503 || /UNAVAILABLE|high demand|overloaded/i.test(text)) {
    return {
      kind: "MODEL",
      message: `Model ${model} đang quá tải bên Google (không phải lỗi key) — thử lại sau ít phút hoặc đổi model, vd gemini-3.5-flash`,
    };
  }
  if (err.status === 404) {
    return { kind: "MODEL", message: `Gemini không có model "${model}" — đổi model trong Cài đặt AI` };
  }
  return { kind: "OTHER", message: `Gemini lỗi ${err.status}, thử lại sau` };
}

/** Gemini báo "retryDelay": "33s" khi hết lượt theo phút */
function retryDelayMs(text: string): number {
  const seconds = Number(/retryDelay"?\s*:\s*"?(\d+)/i.exec(text)?.[1] ?? 60);
  return Math.min(Math.max(seconds, 30), 3600) * 1000;
}

/** Lượt theo ngày reset lúc 0h giờ Thái Bình Dương ≈ 08:00 UTC (15:00 giờ Việt Nam) */
function nextDailyReset(): Date {
  const reset = new Date();
  reset.setUTCHours(8, 0, 0, 0);
  if (reset.getTime() <= Date.now()) reset.setUTCDate(reset.getUTCDate() + 1);
  return reset;
}
