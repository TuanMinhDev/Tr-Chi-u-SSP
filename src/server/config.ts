import "server-only";
import path from "node:path";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Thiếu biến môi trường ${name} trong .env`);
  return value;
}

/** Đọc lúc cần (không đọc khi import) để `next build` không đòi .env */
export const config = {
  jwtSecret: () => required("JWT_SECRET"),
  /** Thư mục lưu ảnh hoá đơn (ngoài public/, chỉ xem qua API có kiểm tra quyền) */
  storageDir: path.join(process.cwd(), "storage"),
  /** Ảnh tải lên tối đa 15MB */
  maxImageBytes: 15 * 1024 * 1024,
  /** Model Gemini mặc định khi admin chưa chọn trong Cài đặt AI */
  defaultAiModel: "gemini-3.8-flash",
  /**
   * Model OpenRouter mặc định (miễn phí, đọc được ảnh) — dự phòng khi mọi key Gemini hết lượt.
   * Đã thử 27/11/2026: Nemotron VL đọc đúng hoá đơn; Gemma 4 :free hay bị "rate-limited upstream" (dùng chung hạn mức).
   */
  defaultOpenRouterModel: "nvidia/nemotron-3.5-super-vl:free",
  /**
   * Các model Gemini viết lá bài (chỉ cần chữ), thử lần lượt. Đo thật 01/12/2026: gemini-3.5-flash-lite 1,8 giây /
   * 10 lá, gemini-3.1-flash-lite 4,1 giây; gemini-3.5-flash / 3.8-flash quá tải (503) hoặc treo > 90 giây, và lite
   * cũng có lúc 503. Hết danh sách thì quay về model chính admin chọn. Đổi bằng biến CARD_AI_MODELS (cách nhau dấu phẩy).
   */
  cardAiModels: () =>
    (process.env.CARD_AI_MODELS?.trim() || "gemini-3.5-flash-lite,gemini-3.1-flash-lite")
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean),
  /** Đổi được để test với OpenRouter giả */
  openRouterBaseUrl: () => (process.env.OPENROUTER_BASE_URL?.trim() || "https://openrouter.ai/api/v1").replace(/\/$/, ""),
};
