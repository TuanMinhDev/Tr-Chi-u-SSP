import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { IMAGE_KEEP_DAYS } from "@/lib/constants";
import { cloudinaryConfig, cloudinaryDestroy, cloudinaryDownload, cloudinaryUpload } from "../cloudinary";
import { config } from "../config";
import { badRequest, HttpError } from "../http";

/** bills: ảnh hoá đơn / đơn Grab — proofs: ảnh bill chuyển khoản, ảnh admin đính kèm */
export type ImageFolder = "bills" | "proofs";

/**
 * Kiểm tra + nén ảnh: xoay theo EXIF, cạnh dài tối đa 2048px, JPEG.
 * Ảnh chụp màn hình Grab thường rất dài → giữ tỉ lệ, chỉ thu cạnh dài.
 */
export async function prepareImage(file: File): Promise<Buffer> {
  if (!file.type.startsWith("image/")) throw badRequest("Chỉ nhận file ảnh");
  if (file.size > config.maxImageBytes) throw badRequest("Ảnh quá lớn (tối đa 15MB)");
  try {
    return await sharp(Buffer.from(await file.arrayBuffer()), { failOn: "none" })
      .rotate()
      .resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    throw badRequest("Không đọc được ảnh — chụp lại hoặc chọn ảnh JPG/PNG");
  }
}

/** Ảnh trên Cloudinary lưu trong DB dạng "cld:<public_id>"; còn lại là đường dẫn trong storage/ */
const CLOUD_PREFIX = "cld:";

/**
 * Lưu ảnh đã nén: lên Cloudinary nếu có CLOUDINARY_URL, không thì vào storage/ trên máy.
 * Trả chuỗi lưu vào DB (đường dẫn hoặc "cld:<public_id>").
 */
export async function saveImage(folder: ImageFolder, buffer: Buffer): Promise<string> {
  const cloud = cloudinaryConfig();
  if (cloud) {
    try {
      return CLOUD_PREFIX + (await cloudinaryUpload(cloud, folder, buffer));
    } catch (err) {
      console.error("[images] tải ảnh lên Cloudinary lỗi:", (err as Error).message);
      throw new HttpError(502, "IMAGE_UPLOAD_FAILED", "Không lưu được ảnh (Cloudinary đang lỗi) — thử lại sau ít phút");
    }
  }
  // Vercel (biến VERCEL=1) không giữ file trên ổ đĩa → ảnh sẽ mất, báo lỗi rõ thay vì lưu "được" rồi mất
  if (process.env.VERCEL) throw new Error("Thiếu CLOUDINARY_URL — trên Vercel phải lưu ảnh lên Cloudinary");
  const relative = path.posix.join(folder, `${randomUUID()}.jpg`);
  await fs.mkdir(path.join(config.storageDir, folder), { recursive: true });
  await fs.writeFile(resolveInStorage(relative), buffer);
  return relative;
}

/** Nén + lưu ảnh tải lên (nếu có) */
export async function saveUploadedImage(folder: ImageFolder, file: File | null): Promise<string | null> {
  return file ? saveImage(folder, await prepareImage(file)) : null;
}

/** Đọc ảnh (máy hoặc Cloudinary); không còn / lỗi thì null */
export async function readImage(stored: string): Promise<Buffer | null> {
  try {
    if (stored.startsWith(CLOUD_PREFIX)) {
      const cloud = cloudinaryConfig();
      if (!cloud) throw new Error("Ảnh lưu trên Cloudinary nhưng thiếu CLOUDINARY_URL");
      return await cloudinaryDownload(cloud, stored.slice(CLOUD_PREFIX.length));
    }
    return await fs.readFile(resolveInStorage(stored));
  } catch (err) {
    if (stored.startsWith(CLOUD_PREFIX)) console.error("[images] đọc ảnh Cloudinary lỗi:", (err as Error).message);
    return null;
  }
}

/** Xoá ảnh (máy hoặc Cloudinary) — không ném lỗi, chỉ ghi log để việc chính không hỏng */
export async function deleteImages(paths: (string | null)[]) {
  const cloud = cloudinaryConfig();
  await Promise.all(
    paths
      .filter((p): p is string => Boolean(p))
      .map(async (p) => {
        try {
          if (!p.startsWith(CLOUD_PREFIX)) return await fs.rm(resolveInStorage(p), { force: true });
          if (!cloud) throw new Error("thiếu CLOUDINARY_URL");
          await cloudinaryDestroy(cloud, p.slice(CLOUD_PREFIX.length));
        } catch (err) {
          console.error(`[images] xoá ảnh ${p} lỗi:`, (err as Error).message);
        }
      }),
  );
}

/**
 * Ảnh sau mỗi link (hoá đơn theo thứ tự, ảnh xe / ảnh bill theo id) không bao giờ đổi, chỉ bị xoá sau IMAGE_KEEP_DAYS ngày
 * → cho trình duyệt giữ suốt thời gian đó, đỡ tải lại (đỡ tốn băng thông Vercel + Cloudinary gói free).
 */
const IMAGE_CACHE = `private, max-age=${IMAGE_KEEP_DAYS * 24 * 60 * 60}, immutable`;

/** Trả ảnh JPEG cho trình duyệt (chỉ người có quyền mới gọi tới đây) */
export function imageResponse(image: Buffer): Response {
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": IMAGE_CACHE },
  });
}

/** Chặn đường dẫn thoát ra ngoài storage/ */
function resolveInStorage(relative: string): string {
  const full = path.resolve(config.storageDir, relative);
  if (!full.startsWith(path.resolve(config.storageDir) + path.sep)) throw badRequest("Đường dẫn ảnh không hợp lệ");
  return full;
}
