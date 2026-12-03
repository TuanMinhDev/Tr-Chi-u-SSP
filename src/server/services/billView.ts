import "server-only";
import type { Prisma, User } from "@prisma/client";
import { dateToIsoDate } from "@/lib/date";
import { AUTO_CONFIRM_AFTER_MS, canAutoConfirm } from "@/lib/shareStatus";
import { transferNote, vietQrUrl } from "@/lib/vietqr";
import { roomInclude, toRoomMembers } from "./rooms";
import { bankOf, lookOf } from "./users";

const bankFields = { bankBin: true, bankAccountNo: true, bankAccountName: true } as const;

/** Dữ liệu cần để hiện chi tiết một hoá đơn */
export const billDetailInclude = {
  room: { include: roomInclude },
  payer: true,
  createdBy: { select: { id: true, displayName: true } },
  images: { orderBy: { sortOrder: "asc" }, select: { id: true, kind: true, deletedAt: true } },
  items: { orderBy: { sortOrder: "asc" }, include: { eaters: { select: { userId: true, portions: true } } } },
  extras: { orderBy: { sortOrder: "asc" } },
  shares: {
    orderBy: { id: "asc" },
    include: {
      user: { select: { id: true, displayName: true, fullName: true, gender: true, avatar: true, role: true, active: true, ...bankFields } },
      events: { orderBy: { createdAt: "asc" }, include: { actor: { select: { displayName: true } } } },
    },
  },
} satisfies Prisma.BillInclude;

export const billListInclude = {
  room: { select: { id: true, name: true, members: { select: { userId: true } } } },
  payer: { select: { id: true, displayName: true } },
  shares: { select: { userId: true, amount: true, paidAmount: true, status: true } },
  _count: { select: { images: { where: { kind: "BILL", deletedAt: null } } } },
} satisfies Prisma.BillInclude;

type BillDetailRow = Prisma.BillGetPayload<{ include: typeof billDetailInclude }>;
type BillListRow = Prisma.BillGetPayload<{ include: typeof billListInclude }>;
type ShareRow = BillDetailRow["shares"][number];

type Viewable = {
  status: string;
  createdById: number;
  payerId: number;
  shares: { userId: number }[];
  room: { members: { userId: number }[] };
};

/**
 * Nháp chỉ người tạo (và admin) thấy. Đã gửi thì thành viên phòng thấy, và người trả /
 * người tham gia vẫn thấy dù đã rời phòng.
 */
export function canViewBill(bill: Viewable, viewer: User): boolean {
  if (viewer.role === "ADMIN" || bill.createdById === viewer.id) return true;
  if (bill.status === "DRAFT") return false;
  return (
    bill.payerId === viewer.id ||
    bill.shares.some((s) => s.userId === viewer.id) ||
    bill.room.members.some((m) => m.userId === viewer.id)
  );
}

function toShare(bill: BillDetailRow, s: ShareRow, viewer: User) {
  const left = s.amount - s.paidAmount;
  const isPayer = bill.payerId === viewer.id;
  const debtorBank = bankOf(s.user);
  return {
    id: s.id,
    userId: s.userId,
    displayName: s.user.displayName,
    fullName: s.user.fullName,
    amount: s.amount,
    /** Chia đều: trả mấy phần */
    parts: s.parts,
    paidAmount: s.paidAmount,
    /** Còn nợ (âm = cần hoàn lại) */
    outstanding: left,
    claimAmount: s.claimAmount,
    status: s.status,
    claimedAt: s.claimedAt?.toISOString() ?? null,
    // Báo nhiều hơn số còn nợ thì không tự duyệt (người trả quán phải tự kiểm tra)
    autoConfirmAt:
      s.status === "CLAIMED" && s.claimedAt && canAutoConfirm(s) ? new Date(s.claimedAt.getTime() + AUTO_CONFIRM_AFTER_MS).toISOString() : null,
    /** Người trả quán cần hoàn tiền thừa → QR vào tài khoản người này */
    refundQrUrl:
      (isPayer || viewer.role === "ADMIN") && left < 0 && debtorBank
        ? vietQrUrl({ ...debtorBank, amount: -left, note: `HOAN ${transferNote(bill.id, s.user.displayName)}` })
        : null,
    events: s.events.map((e) => ({
      id: e.id,
      type: e.type,
      actor: e.actor?.displayName ?? null,
      amount: e.amount,
      note: e.note,
      hasImage: e.imagePath !== null,
      createdAt: e.createdAt.toISOString(),
    })),
  };
}

export function toBillDetail(bill: BillDetailRow, viewer: User) {
  const isAdmin = viewer.role === "ADMIN";
  const isPayer = bill.payerId === viewer.id;
  const payerBank = bankOf(bill.payer);
  const shares = bill.shares.map((s) => toShare(bill, s, viewer));
  const mine = shares.find((s) => s.userId === viewer.id);

  // Khoản của người đang xem (khi họ nợ người trả): QR theo đúng phần còn nợ
  const canPay = mine && mine.outstanding > 0 && (mine.status === "PENDING" || mine.status === "DISPUTED");
  const note = transferNote(bill.id, viewer.displayName);
  const myShare =
    mine && !isPayer && bill.status !== "DRAFT"
      ? {
          ...mine,
          note,
          qrUrl: canPay && payerBank ? vietQrUrl({ ...payerBank, amount: mine.outstanding, note }) : null,
          lastRejectNote: [...mine.events].reverse().find((e) => e.type === "REJECT")?.note ?? null,
        }
      : null;

  return {
    id: bill.id,
    title: bill.title,
    billDate: dateToIsoDate(bill.billDate),
    status: bill.status,
    splitMode: bill.splitMode,
    printedTotal: bill.printedTotal,
    total: bill.total,
    imageCount: bill.images.filter((i) => i.kind === "BILL" && !i.deletedAt).length,
    /** Ảnh hoá đơn đã tự xoá sau IMAGE_KEEP_DAYS ngày */
    expiredImageCount: bill.images.filter((i) => i.kind === "BILL" && i.deletedAt).length,
    sentAt: bill.sentAt?.toISOString() ?? null,
    createdAt: bill.createdAt.toISOString(),
    createdBy: bill.createdBy,
    room: { id: bill.room.id, name: bill.room.name, members: toRoomMembers(bill.room) },
    payer: { id: bill.payer.id, displayName: bill.payer.displayName, bank: payerBank },
    items: bill.items.filter((i) => i.kind === "FOOD").map((i) => ({
      id: i.id,
      name: i.name,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      amount: i.amount,
      listPrice: i.listPrice,
      salePrice: i.salePrice,
      portions: i.portions,
      personName: i.personName,
      eaters: i.eaters.map((e) => ({ userId: e.userId, portions: e.portions })),
    })),
    /** Tiền xe: mỗi chuyến chia đều cho người đi chuyến đó */
    rides: bill.items
      .filter((i) => i.kind === "RIDE" && i.imageId !== null)
      .map((i) => ({ id: i.id, name: i.name, amount: i.amount, imageId: i.imageId!, riderIds: i.eaters.map((e) => e.userId) })),
    extras: bill.extras.map((e) => ({ id: e.id, name: e.name, amount: e.amount })),
    /** Người đang nằm trong danh sách chia (người admin đã bỏ ra mà còn giữ khoản để hoàn tiền thì không tính) */
    participantIds: bill.shares.filter((s) => s.participant).map((s) => s.userId),
    /** Chia đều: ai trả nhiều hơn 1 phần */
    participantParts: bill.shares.filter((s) => s.participant && s.parts > 1).map((s) => ({ userId: s.userId, parts: s.parts })),
    people: billPeople(bill),
    shares,
    isPayer,
    isAdmin,
    /** Sửa nháp: người tạo / admin */
    canEdit: bill.status === "DRAFT" && (bill.createdById === viewer.id || isAdmin),
    /** Sửa hoá đơn đã gửi (chọn sai người, sai món…): chỉ admin */
    canRevise: bill.status !== "DRAFT" && isAdmin,
    canDelete: (bill.status === "DRAFT" && bill.createdById === viewer.id) || isAdmin,
    myShare,
  };
}

/**
 * Người chọn được trong màn sửa hoá đơn: thành viên đang hoạt động của phòng + người đã có trong hoá đơn nhưng
 * đã rời phòng / bị khoá (`left: true`) — sửa hoá đơn không được làm mất nợ của họ.
 */
function billPeople(bill: BillDetailRow) {
  const members = toRoomMembers(bill.room).filter((m) => !m.isAdmin).map((m) => ({ ...m, left: false }));
  const inRoom = new Set(members.map((m) => m.id));
  const kept = bill.shares
    .filter((s) => s.participant && !inRoom.has(s.userId))
    .map(({ user }) => ({
      id: user.id,
      displayName: user.displayName,
      fullName: user.fullName,
      hasBank: bankOf(user) !== null,
      bankBin: user.bankBin,
      isAdmin: user.role === "ADMIN",
      avatar: lookOf(user),
      left: true,
    }));
  const people = [...members, ...kept];
  if (bill.status !== "DRAFT" && !people.some((p) => p.id === bill.payerId)) {
    const p = bill.payer;
    people.push({
      id: p.id,
      displayName: p.displayName,
      fullName: p.fullName,
      hasBank: bankOf(p) !== null,
      bankBin: p.bankBin,
      isAdmin: p.role === "ADMIN",
      avatar: lookOf(p),
      left: true,
    });
  }
  return people;
}

export function toBillSummary(bill: BillListRow, viewer: User) {
  const mine = bill.shares.find((s) => s.userId === viewer.id);
  return {
    id: bill.id,
    title: bill.title,
    billDate: dateToIsoDate(bill.billDate),
    status: bill.status,
    total: bill.total,
    room: { id: bill.room.id, name: bill.room.name },
    payer: bill.payer,
    isPayer: bill.payerId === viewer.id,
    participantCount: bill.shares.length,
    /** Có ảnh hoá đơn → hiện ảnh thu nhỏ trong danh sách */
    hasImage: bill._count.images > 0,
    unpaidCount: bill.shares.filter((s) => s.status !== "CONFIRMED").length,
    myShare: mine ? { amount: mine.amount, outstanding: mine.amount - mine.paidAmount, status: mine.status } : null,
  };
}
