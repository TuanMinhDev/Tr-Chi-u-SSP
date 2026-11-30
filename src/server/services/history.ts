import "server-only";
import type { Prisma, ShareEventType, User } from "@prisma/client";
import { dateToIsoDate } from "@/lib/date";
import { addDays, vnDayKey, vnDayStart } from "@/lib/history";
import { prisma } from "../prisma";
import type { HistoryKind, HistoryQuery } from "../validators/history";
import { autoConfirmIfDue } from "./autoConfirm";

/**
 * Lịch sử hoạt động theo ngày giờ: ai chụp hoá đơn, chốt gửi, báo chuyển khoản / tiền mặt,
 * duyệt, báo chưa nhận, hoàn tiền thừa, admin xử lý / sửa hoá đơn.
 * Mỗi trang lấy trọn 7 ngày có hoạt động (tính từ ngày gần nhất) nên không bao giờ cắt đôi một ngày.
 */
const WINDOW_DAYS = 7;

/** Sự kiện khoản thuộc nhóm "hoá đơn"; còn lại thuộc nhóm "trả tiền" */
const BILL_EVENT_TYPES: ShareEventType[] = ["BILL_REVISED"];
const PAY_EVENT_TYPES: ShareEventType[] = [
  "CLAIM",
  "CLAIM_NO_PROOF",
  "CLAIM_CASH",
  "CONFIRM",
  "RECEIVE_CASH",
  "AUTO_CONFIRM",
  "REJECT",
  "REFUND_SENT",
  "ADMIN_RESOLVE",
];

function eventTypes(kind: HistoryKind): ShareEventType[] {
  if (kind === "scan") return BILL_EVENT_TYPES;
  if (kind === "pay") return PAY_EVENT_TYPES;
  return [...BILL_EVENT_TYPES, ...PAY_EVENT_TYPES];
}

/** Hoá đơn người xem thấy được — cùng quy tắc với danh sách hoá đơn (nháp chỉ người tạo thấy) */
export function visibleBillsWhere(viewer: User): Prisma.BillWhereInput {
  const sent: Prisma.BillWhereInput = { status: { not: "DRAFT" } };
  if (viewer.role === "ADMIN") return { OR: [{ createdById: viewer.id }, sent] };
  return {
    OR: [
      { createdById: viewer.id },
      {
        ...sent,
        OR: [
          { payerId: viewer.id },
          { shares: { some: { userId: viewer.id } } },
          { room: { members: { some: { userId: viewer.id } } } },
        ],
      },
    ],
  };
}

type Range = { gte?: Date; lt?: Date };

/** Điều kiện của 3 nguồn hoạt động (chụp, chốt gửi, sự kiện khoản), đã lọc theo người xem + người được chọn */
function sources(viewer: User, { userId: p, kind }: HistoryQuery) {
  const visible = visibleBillsWhere(viewer);
  // Lịch sử một người: hoá đơn họ chụp / trả quán; lúc chốt thì cả hoá đơn có phần của họ
  const scanned: Prisma.BillWhereInput[] = [visible, ...(p ? [{ OR: [{ createdById: p }, { payerId: p }] }] : [])];
  const sent: Prisma.BillWhereInput[] = [
    visible,
    ...(p ? [{ OR: [{ createdById: p }, { payerId: p }, { shares: { some: { userId: p } } }] }] : []),
  ];
  // Sự kiện của một người: họ làm, khoản của họ, hoặc khoản trả cho hoá đơn họ trả quán
  const events: Prisma.ShareEventWhereInput[] = [
    { type: { in: eventTypes(kind) } },
    { share: { bill: visible } },
    ...(p ? [{ OR: [{ actorId: p }, { share: { userId: p } }, { share: { bill: { payerId: p } } }] }] : []),
  ];
  const withBills = kind !== "pay";
  return {
    scanned: withBills ? (r: Range): Prisma.BillWhereInput => ({ AND: [...scanned, { createdAt: r }] }) : null,
    sent: withBills ? (r: Range): Prisma.BillWhereInput => ({ AND: [...sent, { sentAt: { not: null, ...r } }] }) : null,
    events: (r: Range): Prisma.ShareEventWhereInput => ({ AND: [...events, { createdAt: r }] }),
  };
}

type Sources = ReturnType<typeof sources>;

/** Thời điểm hoạt động gần nhất trước `before` (không có thì null) */
async function latestBefore(src: Sources, before: Date | undefined): Promise<Date | null> {
  const r = { lt: before };
  const [scanned, sent, events] = await Promise.all([
    src.scanned ? prisma.bill.aggregate({ where: src.scanned(r), _max: { createdAt: true } }) : null,
    src.sent ? prisma.bill.aggregate({ where: src.sent(r), _max: { sentAt: true } }) : null,
    prisma.shareEvent.aggregate({ where: src.events(r), _max: { createdAt: true } }),
  ]);
  const times = [scanned?._max.createdAt, sent?._max.sentAt, events._max.createdAt]
    .filter((t): t is Date => t != null)
    .map((t) => t.getTime());
  return times.length > 0 ? new Date(Math.max(...times)) : null;
}

const person = { select: { id: true, displayName: true } } as const;
const billRefSelect = {
  id: true,
  title: true,
  billDate: true,
  room: { select: { name: true } },
  payer: person,
} as const;

const billInclude = {
  room: { select: { name: true } },
  createdBy: person,
  payer: person,
  // Người bị admin bỏ khỏi hoá đơn còn khoản 0đ (participant = false) → không tính vào "chia cho N người"
  shares: {
    where: { participant: true },
    orderBy: { id: "asc" },
    select: { userId: true, amount: true, user: { select: { displayName: true } } },
  },
  // Chỉ ảnh hoá đơn — ảnh hoá đơn xe (RIDE) không tính là "chụp hoá đơn". Ảnh quá hạn có deletedAt.
  images: { where: { kind: "BILL" }, select: { deletedAt: true } },
} satisfies Prisma.BillInclude;

const eventInclude = {
  actor: person,
  share: { select: { amount: true, user: person, bill: { select: billRefSelect } } },
} satisfies Prisma.ShareEventInclude;

type BillRow = Prisma.BillGetPayload<{ include: typeof billInclude }>;
type EventRow = Prisma.ShareEventGetPayload<{ include: typeof eventInclude }>;
type BillRef = Pick<BillRow, "id" | "title" | "billDate" | "room" | "payer">;

function toBillRef(b: BillRef) {
  return { id: b.id, title: b.title, billDate: dateToIsoDate(b.billDate), room: b.room.name, payer: b.payer };
}

/** Chụp hoá đơn (hoặc tạo nhập tay) / chốt & gửi cho mọi người */
function toBillEntry(b: BillRow, type: "SCAN" | "SENT") {
  const at = type === "SCAN" ? b.createdAt : (b.sentAt ?? b.createdAt);
  const draft = b.status === "DRAFT";
  return {
    source: "bill" as const,
    key: `${type}-${b.id}`,
    at: at.toISOString(),
    type,
    actor: type === "SCAN" ? b.createdBy : null,
    bill: toBillRef(b),
    draft,
    /** Số ảnh đã chụp (kể cả ảnh đã tự xoá) — 0 = hoá đơn nhập tay */
    imageCount: b.images.length,
    /** Số ảnh còn xem được (ảnh tự xoá sau IMAGE_KEEP_DAYS ngày) */
    liveImageCount: b.images.filter((i) => !i.deletedAt).length,
    /** Nháp chưa chia → tổng in trên hoá đơn; đã gửi → tổng thực chia */
    total: draft ? b.printedTotal : b.total,
    /** Phần mỗi người lúc chốt (số hiện tại, đã tính cả lần admin sửa) */
    shares: type === "SENT" ? b.shares.map((s) => ({ userId: s.userId, displayName: s.user.displayName, amount: s.amount })) : [],
  };
}

type Batch = { id: string; count: number; total: number };

/** Trả gộp: claim-many ghi chung một batchId cho mọi sự kiện của cùng một lần chuyển */
function findBatches(events: EventRow[]): Map<number, Batch> {
  const groups = new Map<string, EventRow[]>();
  for (const e of events) if (e.batchId) groups.set(e.batchId, [...(groups.get(e.batchId) ?? []), e]);
  const byEvent = new Map<number, Batch>();
  for (const [id, group] of groups) {
    if (group.length < 2) continue;
    const batch = { id, count: group.length, total: group.reduce((t, e) => t + (e.amount ?? 0), 0) };
    for (const e of group) byEvent.set(e.id, batch);
  }
  return byEvent;
}

/** Một sự kiện trên khoản của một người */
function toPayEntry(e: EventRow, batch: Batch | null) {
  return {
    source: "share" as const,
    key: `event-${e.id}`,
    at: e.createdAt.toISOString(),
    type: e.type,
    eventId: e.id,
    /** null = hệ thống (tự duyệt) */
    actor: e.actor,
    bill: toBillRef(e.share.bill),
    /** Chủ khoản (người nợ người trả quán) */
    debtor: e.share.user,
    amount: e.amount,
    /** Phần phải trả hiện tại của khoản */
    shareAmount: e.share.amount,
    note: e.note,
    hasImage: e.imagePath !== null,
    /** Báo chuyển có ảnh bill nhưng ảnh đã tự xoá sau IMAGE_KEEP_DAYS ngày */
    imageExpired: e.type === "CLAIM" && e.imagePath === null,
    /** Trả gộp nhiều hoá đơn trong một lần chuyển (null = trả riêng) */
    batch,
  };
}

/** Một trang lịch sử, mới → cũ. `nextBefore` = truyền lại vào `before` để lấy 7 ngày cũ hơn */
export async function getHistory(viewer: User, q: HistoryQuery) {
  await autoConfirmIfDue();
  const src = sources(viewer, q);
  const latest = await latestBefore(src, q.before);
  if (!latest) return { entries: [], nextBefore: null };

  const from = vnDayStart(addDays(vnDayKey(latest), -(WINDOW_DAYS - 1)));
  const range: Range = { gte: from, lt: q.before };
  const [scanned, sent, events, older] = await Promise.all([
    src.scanned ? prisma.bill.findMany({ where: src.scanned(range), include: billInclude }) : [],
    src.sent ? prisma.bill.findMany({ where: src.sent(range), include: billInclude }) : [],
    prisma.shareEvent.findMany({ where: src.events(range), include: eventInclude }),
    latestBefore(src, from),
  ]);

  const batches = findBatches(events);
  const entries = [
    ...scanned.map((b) => toBillEntry(b, "SCAN")),
    ...sent.map((b) => toBillEntry(b, "SENT")),
    ...events.map((e) => toPayEntry(e, batches.get(e.id) ?? null)),
  ].sort((a, b) => b.at.localeCompare(a.at) || b.key.localeCompare(a.key));

  return { entries, nextBefore: older ? from.toISOString() : null };
}
