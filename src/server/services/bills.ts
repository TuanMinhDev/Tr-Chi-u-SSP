import "server-only";
import { after } from "next/server";
import { IMAGE_KEEP_DAYS, MAX_BILL_IMAGES } from "@/lib/constants";
import type { Prisma, User } from "@prisma/client";
import { formatDate, isoDateToDate, todayVn } from "@/lib/date";
import { badRequest, conflict, forbidden, notFound } from "../http";
import { prisma } from "../prisma";
import { autoConfirmIfDue } from "./autoConfirm";
import { cleanupImagesIfDue } from "./imageCleanup";
import { isGrabSelf, matchMember } from "@/lib/nameMatch";
import { scanBill, type ScanProgress } from "./billScan";
import { billDetailInclude, billListInclude, canViewBill, toBillDetail, toBillSummary } from "./billView";
import { deleteImages, prepareImage, readImage, saveImage } from "./images";
import { notify } from "./notifications";
import { assertCanCreateBillIn } from "./rooms";

const defaultTitle = () => `Trà chiều ${formatDate(todayVn()).slice(0, 5)}`;

export async function findBillForViewer(viewer: User, id: number) {
  const bill = await prisma.bill.findUnique({ where: { id }, include: billDetailInclude });
  if (!bill || !canViewBill(bill, viewer)) throw notFound("Không tìm thấy hoá đơn");
  return bill;
}

export async function getBillDetail(viewer: User, id: number) {
  await autoConfirmIfDue();
  // Chạy sau khi trả kết quả (Vercel giữ hàm sống tới khi xong; `void` thì có thể bị cắt ngang)
  after(cleanupImagesIfDue);
  return toBillDetail(await findBillForViewer(viewer, id), viewer);
}

export type PreparedScan = Awaited<ReturnType<typeof prepareBillScan>>;

/** Bước 1 (trước khi stream): kiểm tra phòng, nén + lưu 1–MAX_BILL_IMAGES (6) ảnh. Lỗi ở đây trả JSON 400 bình thường. */
export async function prepareBillScan(user: User, roomId: number, files: File[]) {
  if (files.length === 0) throw badRequest("Chưa có ảnh hoá đơn");
  if (files.length > MAX_BILL_IMAGES) throw badRequest(`Tối đa ${MAX_BILL_IMAGES} ảnh cho một hoá đơn`);
  const room = await assertCanCreateBillIn(user, roomId);
  const buffers = await Promise.all(files.map(prepareImage));
  const paths = await Promise.all(buffers.map((b) => saveImage("bills", b)));
  return { roomId, room, buffers, paths };
}

/**
 * Bước 2: AI đọc (báo dần từng món qua `onProgress`) → ghép tên trên đơn nhóm Grab với thành viên phòng
 * → tạo hoá đơn nháp có sẵn người cho từng món. AI đọc hỏng vẫn tạo nháp (giữ ảnh) để nhập tay.
 * Người dùng huỷ giữa chừng (`signal`) thì xoá ảnh, không tạo gì.
 */
export async function finishBillScan(user: User, prep: PreparedScan, onProgress: (p: ScanProgress) => void, signal?: AbortSignal) {
  const scan = await scanBill(prep.buffers, onProgress);
  if (signal?.aborted) {
    await deleteImages(prep.paths);
    return null;
  }
  const read = scan.ok ? scan.bill : null;
  const members = prep.room.members;
  const items = (read?.items ?? []).map((item) => ({
    ...item,
    // Thẻ "Bạn" là chính người chụp đơn (nếu họ ở trong phòng); tên khác thì ghép với thành viên phòng
    memberId: !item.personName ? null : isGrabSelf(item.personName) ? (prep.room.isMember ? user.id : null) : matchMember(item.personName, members),
  }));
  const participants = new Set<number>(prep.room.isMember ? [user.id] : []);
  for (const item of items) if (item.memberId) participants.add(item.memberId);

  const bill = await prisma.bill.create({
    data: {
      title: read?.storeName ?? defaultTitle(),
      billDate: isoDateToDate(read?.billDate ?? todayVn()),
      printedTotal: read?.total ?? 0,
      // Đơn Grab thường mỗi người một món → chia theo "ai uống gì"
      splitMode: "ITEMS",
      ...(scan.ok ? { scanRaw: scan.raw as Prisma.InputJsonValue } : {}),
      roomId: prep.roomId,
      payerId: user.id,
      createdById: user.id,
      images: { create: prep.paths.map((path, i) => ({ path, sortOrder: i })) },
      items: {
        create: items.map(({ memberId, ...item }, i) => ({
          ...item,
          sortOrder: i,
          ...(memberId ? { eaters: { create: [{ userId: memberId, portions: item.portions }] } } : {}),
        })),
      },
      shares: { create: [...participants].map((userId) => ({ userId })) },
    },
  });

  const nameOf = (id: number | null) => (id ? (members.find((m) => m.id === id)?.displayName ?? null) : null);
  return {
    billId: bill.id,
    scanError: scan.ok ? null : scan.error,
    isGroupOrder: read?.isGroupOrder ?? false,
    total: read?.total ?? 0,
    items: items.map((i) => ({
      name: i.name,
      personName: i.personName,
      quantity: i.quantity,
      amount: i.amount,
      listPrice: i.listPrice,
      salePrice: i.salePrice,
      member: nameOf(i.memberId),
    })),
  };
}

/** Hoá đơn nháp trống để nhập tay */
export async function createManualBill(user: User, roomId: number) {
  const room = await assertCanCreateBillIn(user, roomId);
  const bill = await prisma.bill.create({
    data: {
      title: defaultTitle(),
      billDate: isoDateToDate(todayVn()),
      splitMode: "ITEMS",
      roomId,
      payerId: user.id,
      createdById: user.id,
      shares: { create: room.isMember ? [{ userId: user.id }] : [] },
    },
  });
  return { id: bill.id };
}

/** 50 hoá đơn gần nhất người xem thấy được (lọc theo phòng nếu có), cùng quy tắc với canViewBill */
export async function listBills(viewer: User, roomId?: number) {
  await autoConfirmIfDue();
  const sent: Prisma.BillWhereInput =
    viewer.role === "ADMIN"
      ? { status: { not: "DRAFT" } }
      : {
          status: { not: "DRAFT" },
          OR: [
            { payerId: viewer.id },
            { shares: { some: { userId: viewer.id } } },
            { room: { members: { some: { userId: viewer.id } } } },
          ],
        };
  const bills = await prisma.bill.findMany({
    where: { ...(roomId ? { roomId } : {}), OR: [{ createdById: viewer.id }, sent] },
    include: billListInclude,
    orderBy: [{ billDate: "desc" }, { id: "desc" }],
    take: 50,
  });
  return bills.map((b) => toBillSummary(b, viewer));
}

/**
 * Xoá hoá đơn + mọi ảnh (ảnh hoá đơn, ảnh bill chuyển khoản, ảnh admin).
 * Đã có người trả / đang báo chuyển / đang mâu thuẫn / cần hoàn thì KHÔNG cho xoá (mất dấu tiền đã trả) —
 * muốn bỏ người hay món thì dùng Sửa. Xoá hoá đơn đã gửi thì báo cho người đang nợ.
 */
export async function deleteBill(viewer: User, id: number) {
  const bill = await findBillForViewer(viewer, id);
  if (!toBillDetail(bill, viewer).canDelete) throw forbidden("Hoá đơn đã gửi chỉ admin mới xoá được");
  const touched = bill.shares.filter(
    (s) => s.userId !== bill.payerId && (s.paidAmount > 0 || s.status === "CLAIMED" || s.status === "DISPUTED" || s.status === "REFUND"),
  );
  if (bill.status !== "DRAFT" && touched.length > 0) {
    throw conflict(
      `${touched.map((s) => s.user.displayName).join(", ")} đã trả hoặc đang báo chuyển cho hoá đơn này — không xoá được (mất dấu tiền đã trả). ` +
        "Muốn bỏ người hay món thì bấm Sửa.",
      "BILL_HAS_PAYMENTS",
    );
  }
  const debtors = bill.status === "DRAFT" ? [] : bill.shares.filter((s) => s.userId !== bill.payerId && s.amount > 0).map((s) => s.userId);
  const [images, events] = await Promise.all([
    prisma.billImage.findMany({ where: { billId: id }, select: { path: true } }),
    prisma.shareEvent.findMany({ where: { share: { billId: id } }, select: { imagePath: true } }),
  ]);
  await prisma.$transaction(async (tx) => {
    await tx.bill.delete({ where: { id } });
    // billId = null: hoá đơn không còn để mở
    await notify(tx, debtors, null, `${viewer.displayName} đã xoá hoá đơn "${bill.title}" — bạn không còn nợ khoản này`);
  });
  await deleteImages([...images.map((i) => i.path), ...events.map((e) => e.imagePath)]);
}

/** Ảnh thứ `index` (0, 1, 2) của hoá đơn */
export async function getBillImage(viewer: User, id: number, index: number): Promise<Buffer> {
  await findBillForViewer(viewer, id);
  const image = await prisma.billImage.findFirst({
    where: { billId: id, kind: "BILL", deletedAt: null },
    orderBy: { sortOrder: "asc" },
    skip: index,
  });
  const data = image ? await readImage(image.path) : null;
  if (!data) throw notFound(`Không có ảnh này (ảnh tự xoá sau ${IMAGE_KEEP_DAYS} ngày)`);
  return data;
}

/** Ảnh đính kèm trong lịch sử khoản (bill chuyển khoản / ảnh admin) — ai xem được hoá đơn thì xem được */
export async function getShareEventImage(viewer: User, eventId: number): Promise<Buffer> {
  const event = await prisma.shareEvent.findUnique({ where: { id: eventId }, include: { share: true } });
  if (!event?.imagePath) throw notFound("Không có ảnh");
  await findBillForViewer(viewer, event.share.billId);
  const data = await readImage(event.imagePath);
  if (!data) throw notFound("Không có ảnh");
  return data;
}
