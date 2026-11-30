import "server-only";
import { createHash, randomUUID } from "node:crypto";

/**
 * Lưu ảnh lên Cloudinary bằng REST API (không cần SDK).
 * Ảnh để chế độ "authenticated": không ai mở được bằng link trần — app tải về qua API có ký (signature)
 * rồi mới trả cho người có quyền xem.
 *
 * Cấu hình: CLOUDINARY_URL="cloudinary://<api_key>:<api_secret>@<cloud_name>" (lấy ở Cloudinary Console → API Keys).
 */
const DELIVERY_TYPE = "authenticated";
/** Thư mục gốc trên Cloudinary */
const ROOT_FOLDER = "tcssp";

interface CloudConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  apiBase: string;
}

/** Đọc CLOUDINARY_URL; không có thì app lưu ảnh trên máy (thư mục storage/) như cũ */
export function cloudinaryConfig(): CloudConfig | null {
  const raw = process.env.CLOUDINARY_URL?.trim();
  if (!raw) return null;
  const m = /^cloudinary:\/\/([^:]+):([^@]+)@([^/?#\s]+)$/.exec(raw);
  if (!m) throw new Error('CLOUDINARY_URL sai dạng — cần "cloudinary://<api_key>:<api_secret>@<cloud_name>"');
  return {
    apiKey: decodeURIComponent(m[1]),
    apiSecret: decodeURIComponent(m[2]),
    cloudName: m[3],
    // Đổi được để test với Cloudinary giả
    apiBase: (process.env.CLOUDINARY_API_BASE?.trim() || "https://api.cloudinary.com").replace(/\/$/, ""),
  };
}

/** Chữ ký API của Cloudinary: sha1("a=1&b=2" + api_secret), tham số xếp theo tên, bỏ file / api_key / rỗng */
export function cloudinarySignature(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== "" && params[k] !== undefined)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}

function signed(cfg: CloudConfig, params: Record<string, string | number>) {
  const all = { ...params, timestamp: Math.floor(Date.now() / 1000) };
  return { ...all, api_key: cfg.apiKey, signature: cloudinarySignature(all, cfg.apiSecret) };
}

const endpoint = (cfg: CloudConfig, action: string) => `${cfg.apiBase}/v1_1/${encodeURIComponent(cfg.cloudName)}/image/${action}`;

async function failText(res: Response) {
  const text = await res.text().catch(() => "");
  try {
    return String((JSON.parse(text) as { error?: { message?: unknown } }).error?.message ?? text);
  } catch {
    return text || res.statusText;
  }
}

/** Tải ảnh JPEG lên, trả public_id (vd "tcssp/bills/6f1c…") */
export async function cloudinaryUpload(cfg: CloudConfig, folder: string, jpeg: Buffer): Promise<string> {
  const form = new FormData();
  for (const [k, v] of Object.entries(signed(cfg, { public_id: `${ROOT_FOLDER}/${folder}/${randomUUID()}`, type: DELIVERY_TYPE }))) {
    form.append(k, String(v));
  }
  form.append("file", new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" }), "image.jpg");
  const res = await fetch(endpoint(cfg, "upload"), { method: "POST", body: form, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`Cloudinary upload ${res.status}: ${await failText(res)}`);
  const json = (await res.json()) as { public_id?: string };
  if (!json.public_id) throw new Error("Cloudinary không trả public_id");
  return json.public_id;
}

/** Tải ảnh về (link ký, hết hạn sau 5 phút); không còn thì null */
export async function cloudinaryDownload(cfg: CloudConfig, publicId: string): Promise<Buffer | null> {
  const expiresAt = Math.floor(Date.now() / 1000) + 300;
  const query = new URLSearchParams(
    Object.entries(signed(cfg, { public_id: publicId, format: "jpg", type: DELIVERY_TYPE, expires_at: expiresAt })).map(([k, v]) => [k, String(v)]),
  );
  const res = await fetch(`${endpoint(cfg, "download")}?${query}`, { signal: AbortSignal.timeout(30_000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Cloudinary download ${res.status}: ${await failText(res)}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Xoá ảnh (không còn thì coi như xong) */
export async function cloudinaryDestroy(cfg: CloudConfig, publicId: string): Promise<void> {
  const form = new FormData();
  for (const [k, v] of Object.entries(signed(cfg, { public_id: publicId, type: DELIVERY_TYPE, invalidate: "true" }))) {
    form.append(k, String(v));
  }
  const res = await fetch(endpoint(cfg, "destroy"), { method: "POST", body: form, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Cloudinary destroy ${res.status}: ${await failText(res)}`);
}
