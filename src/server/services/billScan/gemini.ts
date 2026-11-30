import "server-only";
import { ApiError, GoogleGenAI } from "@google/genai";
import { StreamBrokenError, type AiFailure } from "./failure";
import { ScanError } from "./schema";

/**
 * Gửi 1–3 ảnh (JPEG) của cùng một đơn cho Gemini bằng 1 key, nhận kết quả dạng stream:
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
  const stream = await client.models.generateContentStream({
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
    config: { responseMimeType: "application/json", responseJsonSchema: jsonSchema, temperature: 0 },
  });

  let text = "";
  try {
    for await (const chunk of stream) {
      if (!chunk.text) continue;
      text += chunk.text;
      onText(text);
    }
  } catch (err) {
    if (text) throw new StreamBrokenError("Mất kết nối với Gemini giữa chừng, thử lại nhé");
    throw err;
  }

  if (!text) throw new ScanError("AI không trả về kết quả, bạn nhập tay giúp nhé");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ScanError("AI trả về dữ liệu hỏng, bạn nhập tay giúp nhé");
  }
}

/** Gửi ảnh + hướng dẫn, nhận một JSON (không stream) — dùng đọc hoá đơn xe */
export async function generateJsonWithGemini(apiKey: string, model: string, images: Buffer[], prompt: string, jsonSchema: object) {
  const res = await new GoogleGenAI({ apiKey }).models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [...images.map((image) => ({ inlineData: { mimeType: "image/jpeg", data: image.toString("base64") } })), { text: prompt }],
      },
    ],
    config: { responseMimeType: "application/json", responseJsonSchema: jsonSchema, temperature: 0 },
  });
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
