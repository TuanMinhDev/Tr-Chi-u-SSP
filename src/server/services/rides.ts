import "server-only";
import { IMAGE_KEEP_DAYS } from "@/lib/constants";
import type { User } from "@prisma/client";
import { badRequest, notFound } from "../http";
import { prisma } from "../prisma";
import { findBillForViewer } from "./bills";
import { scanRide } from "./billScan/ride";
import { deleteImages, prepareImage, readImage, saveImage } from "./images";

const MAX_RIDES = 10;

/** Thêm tiền xe: nháp → người tạo hoặc admin; hoá đơn đã gửi → chỉ admin (đang sửa hoá đơn) */
async function assertCanEditRides(viewer: User, billId: number) {
  const bill = await prisma.bill.findUnique({ where: { id: billId }, select: { status: true, createdById: true } });
  const isAdmin = viewer.role === "ADMIN";
  const allowed = bill && (bill.status === "DRAFT" ? isAdmin || bill.createdById === viewer.id : isAdmin);
  if (!allowed) throw notFound("Không tìm thấy hoá đơn");
}

/**
 * Chụp hoá đơn xe: lưu ảnh (loại RIDE) rồi nhờ AI đọc tên dịch vụ + số tiền.
 * AI đọc hỏng thì vẫn trả ảnh để người dùng tự nhập số tiền. Chuyến xe chỉ thật sự vào hoá đơn khi lưu form.
 */
export async function addRide(viewer: User, billId: number, file: File | null) {
  if (!file) throw badRequest("Chụp hoặc chọn ảnh hoá đơn xe");
  await assertCanEditRides(viewer, billId);
  const count = await prisma.billImage.count({ where: { billId, kind: "RIDE" } });
  if (count >= MAX_RIDES) throw badRequest(`Tối đa ${MAX_RIDES} chuyến xe cho một hoá đơn`);

  const buffer = await prepareImage(file);
  const path = await saveImage("bills", buffer);
  const image = await prisma.billImage.create({ data: { billId, path, kind: "RIDE", sortOrder: 100 + count } });
  const scan = await scanRide(buffer);
  return scan.ok
    ? { imageId: image.id, name: scan.name, amount: scan.amount, error: null }
    : { imageId: image.id, name: "Xe", amount: 0, error: scan.error };
}

export async function getRideImage(viewer: User, billId: number, imageId: number): Promise<Buffer> {
  await findBillForViewer(viewer, billId);
  const image = await prisma.billImage.findFirst({ where: { id: imageId, billId, kind: "RIDE", deletedAt: null } });
  const data = image ? await readImage(image.path) : null;
  if (!data) throw notFound(`Không có ảnh này (ảnh tự xoá sau ${IMAGE_KEEP_DAYS} ngày)`);
  return data;
}

/** Ảnh xe của bill hợp lệ (dùng khi lưu: chuyến xe phải trỏ tới ảnh xe của chính hoá đơn này) */
export async function assertRideImages(billId: number, imageIds: number[]) {
  if (imageIds.length === 0) return;
  const unique = [...new Set(imageIds)];
  const found = await prisma.billImage.count({ where: { billId, kind: "RIDE", id: { in: unique } } });
  if (found !== unique.length) throw badRequest("Ảnh hoá đơn xe không hợp lệ — chụp lại giúp nhé");
}

/** Xoá ảnh xe không còn chuyến nào dùng (người dùng đã bỏ chuyến đó khỏi hoá đơn) */
export async function cleanupRideImages(billId: number) {
  const [images, items] = await Promise.all([
    prisma.billImage.findMany({ where: { billId, kind: "RIDE" }, select: { id: true, path: true } }),
    prisma.billItem.findMany({ where: { billId, kind: "RIDE" }, select: { imageId: true } }),
  ]);
  const used = new Set(items.map((i) => i.imageId));
  const orphans = images.filter((i) => !used.has(i.id));
  if (orphans.length === 0) return;
  await prisma.billImage.deleteMany({ where: { id: { in: orphans.map((o) => o.id) } } });
  await deleteImages(orphans.map((o) => o.path));
}
