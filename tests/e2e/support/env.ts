/** Cấu hình test đầu-cuối, đọc từ biến môi trường */
export const BASE_URL = (process.env.E2E_BASE_URL ?? "").replace(/\/$/, "");
export const DATABASE_URL = process.env.E2E_DATABASE_URL ?? "";
export const GEMINI_PORT = Number(process.env.E2E_GEMINI_PORT ?? 3199);
export const GEMINI_URL = `http://127.0.0.1:${GEMINI_PORT}`;

/**
 * Cloudinary giả (cùng server với Gemini giả). Chạy app + test với
 * CLOUDINARY_URL=cloudinary://e2ekey:e2e-cloud-secret@tcssp-e2e và CLOUDINARY_API_BASE=http://127.0.0.1:3199
 * thì mọi ảnh đi qua Cloudinary giả; không đặt thì app lưu ảnh trên máy (test ảnh Cloudinary tự bỏ qua).
 */
export const CLOUD = { key: "e2ekey", secret: "e2e-cloud-secret", name: "tcssp-e2e" };
export const CLOUD_ON = Boolean(process.env.CLOUDINARY_URL);

/** Tài khoản admin riêng cho test (globalSetup tạo nếu chưa có) */
export const ADMIN_PHONE = "0900000099";
export const ADMIN_PASSWORD = "e2e-admin-pass";
/** Phòng dùng chung cho test (globalSetup tạo nếu chưa có) */
export const E2E_ROOM = "Phòng E2E";

/** Chặn chạy nhầm vào database thật: tên database phải có chữ "test" */
export function assertTestEnv() {
  if (!BASE_URL) throw new Error("Thiếu E2E_BASE_URL (vd http://127.0.0.1:3130) — xem docs/use-cases.md");
  const dbName = /\/([^/?]+)(\?|$)/.exec(DATABASE_URL.replace(/^[a-z]+:\/\/[^/]+/, ""))?.[1] ?? "";
  if (!/test/i.test(dbName)) {
    throw new Error(`E2E_DATABASE_URL phải trỏ tới database test (tên có chữ "test"), đang là "${dbName || "trống"}"`);
  }
}
