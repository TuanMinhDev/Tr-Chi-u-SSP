import "server-only";
import type { Prisma, User } from "@prisma/client";
import { vnDayKey, vnDayStart } from "@/lib/history";
import { notFound } from "../http";
import { prisma } from "../prisma";

/**
 * Vòng quay ý kiến của phòng — phần đọc. Trình duyệt hỏi lại mỗi WHEEL_POLL_MS nên giữ truy vấn gọn:
 * vòng đang dùng (ý kiến + các lần quay) và vài vòng trước có quay.
 */

const PREVIOUS_ROUNDS = 5;

export type Db = Prisma.TransactionClient | typeof prisma;

const person = { select: { id: true, fullName: true, displayName: true } } as const;
const entryInclude = { user: person } satisfies Prisma.WheelEntryInclude;
const spinInclude = { spunBy: person, entry: { include: entryInclude } } satisfies Prisma.WheelSpinInclude;

type EntryRow = Prisma.WheelEntryGetPayload<{ include: typeof entryInclude }>;
type SpinRow = Prisma.WheelSpinGetPayload<{ include: typeof spinInclude }>;

/** Vòng đang dùng: tạo trong hôm nay (giờ VN) và chưa ai bấm "Vòng mới" */
export function currentRoundWhere(roomId: number): Prisma.WheelRoundWhereInput {
  return { roomId, closedAt: null, createdAt: { gte: vnDayStart(vnDayKey(new Date())) } };
}

export function currentRound(db: Db, roomId: number) {
  return db.wheelRound.findFirst({ where: currentRoundWhere(roomId), orderBy: { id: "desc" } });
}

/** Phòng người xem dùng được vòng quay: thành viên phòng, admin thì phòng nào cũng được */
export async function wheelRoom(viewer: User, roomId: number) {
  const room = await prisma.room.findFirst({
    where: { id: roomId, ...(viewer.role === "ADMIN" ? {} : { members: { some: { userId: viewer.id } } }) },
    select: { id: true, archived: true },
  });
  if (!room) throw notFound("Không tìm thấy phòng");
  return room;
}

function toEntry(e: EntryRow) {
  return { id: e.id, text: e.text, createdAt: e.createdAt.toISOString(), user: e.user };
}

function toSpin(s: SpinRow) {
  return {
    id: s.id,
    /** Lần quay thứ mấy trong vòng */
    number: s.number,
    createdAt: s.createdAt.toISOString(),
    entryCount: s.entryCount,
    spunBy: s.spunBy,
    /** Ý kiến trúng; `removed` = sau đó đã bị bỏ khỏi vòng */
    entry: { ...toEntry(s.entry), removed: s.entry.removedAt !== null },
  };
}

/** Trạng thái vòng quay của phòng: ý kiến trên vòng, các lần quay (lần 1, lần 2…), vài vòng trước */
export async function getWheel(viewer: User, roomId: number) {
  const room = await wheelRoom(viewer, roomId);
  const round = await prisma.wheelRound.findFirst({
    where: currentRoundWhere(roomId),
    orderBy: { id: "desc" },
    include: {
      entries: { where: { removedAt: null }, orderBy: { id: "asc" }, include: entryInclude },
      spins: { orderBy: { number: "asc" }, include: spinInclude },
    },
  });
  const previous = await prisma.wheelRound.findMany({
    where: { roomId, spins: { some: {} }, ...(round ? { id: { not: round.id } } : {}) },
    orderBy: { id: "desc" },
    take: PREVIOUS_ROUNDS,
    include: { spins: { orderBy: { number: "asc" }, include: spinInclude } },
  });
  return {
    /** Giờ máy chủ lúc trả — để trình duyệt biết lần quay mới xảy ra bao lâu rồi (còn kịp xem quay không) */
    serverTime: new Date().toISOString(),
    roomId,
    archived: room.archived,
    round: round ? { id: round.id, createdAt: round.createdAt.toISOString() } : null,
    entries: round?.entries.map(toEntry) ?? [],
    spins: round?.spins.map(toSpin) ?? [],
    previous: previous.map((r) => ({ id: r.id, createdAt: r.createdAt.toISOString(), spins: r.spins.map(toSpin) })),
  };
}
