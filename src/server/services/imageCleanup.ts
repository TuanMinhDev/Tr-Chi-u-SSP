import "server-only";
import { IMAGE_KEEP_DAYS } from "@/lib/constants";
import { prisma } from "../prisma";
import { deleteImages } from "./images";

/**
 * Xoá ảnh quá IMAGE_KEEP_DAYS (25) ngày (Cloudinary hoặc storage/): ảnh hoá đơn, ảnh hoá đơn xe, ảnh bill chuyển khoản / ảnh admin.
 * Chỉ xoá file ảnh — hoá đơn, chuyến xe, lịch sử trả tiền vẫn giữ nguyên.
 * Ảnh hoá đơn giữ dòng BillImage (đánh dấu deletedAt) để chuyến xe vẫn trỏ được; ảnh trong lịch sử khoản thì bỏ đường dẫn.
 */
export async function deleteExpiredImages(now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - IMAGE_KEEP_DAYS * 24 * 60 * 60 * 1000);
  const [images, events] = await Promise.all([
    prisma.billImage.findMany({ where: { deletedAt: null, createdAt: { lt: cutoff } }, select: { id: true, path: true }, take: 500 }),
    prisma.shareEvent.findMany({
      where: { imagePath: { not: null }, createdAt: { lt: cutoff } },
      select: { id: true, imagePath: true },
      take: 500,
    }),
  ]);
  if (images.length + events.length === 0) return 0;

  // Đánh dấu trong DB trước (app thôi hiện ảnh ngay), rồi mới xoá file
  await prisma.$transaction([
    prisma.billImage.updateMany({ where: { id: { in: images.map((i) => i.id) } }, data: { deletedAt: now } }),
    prisma.shareEvent.updateMany({ where: { id: { in: events.map((e) => e.id) } }, data: { imagePath: null } }),
  ]);
  await deleteImages([...images.map((i) => i.path), ...events.map((e) => e.imagePath)]);
  return images.length + events.length;
}

let lastRun = 0;

/** Gọi khi mở trang (tối đa 1 lần/giờ) — để vẫn đúng hạn khi server không chạy liên tục */
export async function cleanupImagesIfDue() {
  if (Date.now() - lastRun < 60 * 60 * 1000) return;
  lastRun = Date.now();
  await deleteExpiredImages().catch((err) => console.error("[imageCleanup]", err));
}
