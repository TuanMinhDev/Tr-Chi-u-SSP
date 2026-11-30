"use client";

/**
 * Thu nhỏ ảnh NGAY TRÊN ĐIỆN THOẠI trước khi gửi lên server.
 * Vercel chỉ nhận mỗi lần gửi tối đa 4,5 MB, ảnh camera điện thoại thường 3–8 MB (chụp hoá đơn gửi tới 6 ảnh).
 * Giống server: giữ tỉ lệ, cạnh dài tối đa 2048px, JPEG — đủ nét cho AI đọc chữ.
 * Không đọc được (vd HEIC trên máy tính) thì gửi nguyên ảnh, để server báo lỗi như cũ.
 */
const MAX_SIDE = 2048;
/** Tổng các ảnh trong 1 lần gửi, chừa chỗ cho các trường khác (< 4,5 MB của Vercel) */
const BUDGET_BYTES = 4_000_000;

async function shrink(file: File, maxSide: number, quality: number): Promise<File> {
  if (typeof document === "undefined" || !file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // Ảnh PNG trong suốt → nền trắng (JPEG không có trong suốt)
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    // Ảnh vốn đã nhỏ hơn thì giữ nguyên
    if (!blob || (blob.size >= file.size && scale === 1)) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "anh"}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file;
  }
}

/** Thu nhỏ 1 ảnh (ảnh bill chuyển khoản, ảnh hoá đơn xe…) */
export function compressImage(file: File): Promise<File> {
  return shrink(file, MAX_SIDE, 0.85);
}

/**
 * Các nấc nén khi gửi nhiều ảnh, nhẹ dần. Nấc cuối (1280px) để 6 ảnh camera vẫn lọt 4,5 MB;
 * ảnh chụp màn hình Grab 1280px vẫn đủ nét cho AI đọc chữ.
 */
const STEPS = [
  { maxSide: MAX_SIDE, quality: 0.85 },
  { maxSide: 1600, quality: 0.72 },
  { maxSide: 1280, quality: 0.6 },
];

/** Thu nhỏ nhiều ảnh gửi chung 1 lần; tổng vẫn quá lớn thì nén mạnh thêm từng nấc */
export async function compressImages(files: File[]): Promise<File[]> {
  let out = files;
  for (const { maxSide, quality } of STEPS) {
    out = await Promise.all(files.map((f) => shrink(f, maxSide, quality)));
    if (out.reduce((t, f) => t + f.size, 0) <= BUDGET_BYTES) break;
  }
  return out;
}
