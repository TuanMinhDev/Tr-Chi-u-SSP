import "server-only";
import type { Prisma, User } from "@prisma/client";
import { badRequest, conflict, notFound } from "../http";
import { prisma } from "../prisma";
import type { CreateRoomInput, UpdateRoomInput } from "../validators/rooms";
import { ensureJoinCodes } from "./roomJoin";
import { bankOf, lookOf } from "./users";

const memberUser = {
  select: {
    id: true,
    displayName: true,
    fullName: true,
    active: true,
    bankBin: true,
    bankAccountNo: true,
    bankAccountName: true,
    gender: true,
    avatar: true,
    role: true,
  },
} satisfies Prisma.UserDefaultArgs;

export const roomInclude = {
  members: { include: { user: memberUser }, orderBy: { joinedAt: "asc" } },
} satisfies Prisma.RoomInclude;

type RoomRow = Prisma.RoomGetPayload<{ include: typeof roomInclude }>;

/** Thành viên đang hoạt động của phòng (người bị khoá thì ẩn) */
export function toRoomMembers(room: { members: { user: Prisma.UserGetPayload<typeof memberUser> }[] }) {
  return room.members
    .filter((m) => m.user.active)
    .map(({ user }) => ({
      id: user.id,
      displayName: user.displayName,
      fullName: user.fullName,
      hasBank: bankOf(user) !== null,
      bankBin: user.bankBin,
      isAdmin: user.role === "ADMIN",
      avatar: lookOf(user),
    }));
}

function toRoom(room: RoomRow, viewer: User) {
  const members = toRoomMembers(room);
  return {
    id: room.id,
    name: room.name,
    description: room.description,
    archived: room.archived,
    /** Mã vào phòng — người mới nhập lúc đăng ký là vào thẳng phòng */
    joinCode: room.joinCode,
    members,
    isMember: members.some((m) => m.id === viewer.id),
  };
}

/**
 * Phòng của tôi (admin: mọi phòng đang hoạt động), kèm số hoá đơn đang chờ trả và món mỗi người hay gọi.
 * App hiện chỉ dùng 1 phòng nhưng vẫn trả dạng danh sách để sau này một người ở nhiều phòng.
 */
export async function listRooms(viewer: User) {
  await ensureJoinCodes();
  const rooms = await prisma.room.findMany({
    where: viewer.role === "ADMIN" ? { archived: false } : { archived: false, members: { some: { userId: viewer.id } } },
    include: { ...roomInclude, _count: { select: { bills: { where: { status: "SENT" } } } } },
    orderBy: { name: "asc" },
  });
  return Promise.all(
    rooms.map(async (r) => ({ ...toRoom(r, viewer), openBillCount: r._count.bills, favorites: await favoriteItems(r.id) })),
  );
}

/** Món mỗi người hay gọi nhất trong phòng (đếm theo số lần có tên trong món), để vẽ ly trước mặt nhân vật */
async function favoriteItems(roomId: number): Promise<Record<number, string>> {
  const rows = await prisma.billItemShare.findMany({
    where: { item: { kind: "FOOD", bill: { roomId, status: { not: "DRAFT" } } } },
    select: { userId: true, item: { select: { name: true } } },
    take: 2000,
  });
  const counts = new Map<number, Map<string, number>>();
  for (const { userId, item } of rows) {
    const mine = counts.get(userId) ?? new Map<string, number>();
    mine.set(item.name, (mine.get(item.name) ?? 0) + 1);
    counts.set(userId, mine);
  }
  const result: Record<number, string> = {};
  for (const [userId, names] of counts) result[userId] = [...names].sort((a, b) => b[1] - a[1])[0][0];
  return result;
}

export async function getRoom(viewer: User, id: number) {
  const room = await prisma.room.findUnique({ where: { id }, include: roomInclude });
  if (!room) throw notFound("Không tìm thấy phòng");
  const result = toRoom(room, viewer);
  if (!result.isMember && viewer.role !== "ADMIN") throw notFound("Không tìm thấy phòng");
  return result;
}

/** Phòng dùng được để tạo hoá đơn: chưa lưu trữ, người tạo là thành viên (admin tạo ở phòng nào cũng được) */
export async function assertCanCreateBillIn(viewer: User, roomId: number) {
  const room = await getRoom(viewer, roomId);
  if (room.archived) throw badRequest("Phòng đã lưu trữ, không tạo hoá đơn mới được");
  return room;
}

// ---------- Admin ----------

export async function adminListRooms(viewer: User) {
  const rooms = await prisma.room.findMany({
    include: roomInclude,
    orderBy: [{ archived: "asc" }, { name: "asc" }],
  });
  return rooms.map((r) => toRoom(r, viewer));
}

/** Admin tạo phòng: tên + mã phòng tự nhập (không trùng). Admin không là thành viên phòng. */
export async function createRoom(admin: User, input: CreateRoomInput) {
  const memberIds = await validMemberIds(input.memberIds);
  await assertCodeFree(input.joinCode);
  const room = await prisma.room.create({
    data: {
      name: input.name,
      joinCode: input.joinCode,
      description: input.description || null,
      createdById: admin.id,
      members: { create: memberIds.map((userId) => ({ userId })) },
    },
  });
  return { id: room.id };
}

export async function updateRoom(id: number, input: UpdateRoomInput) {
  const room = await findRoomOrThrow(id);
  if (input.joinCode) await assertCodeFree(input.joinCode, id);
  // Mở lại phòng đã lưu trữ: thành viên cũ có thể đã vào phòng khác (mỗi người một phòng)
  if (input.archived === false && room.archived) {
    const busy = await prisma.roomMember.findMany({
      where: { roomId: id, user: { rooms: { some: { roomId: { not: id }, room: { archived: false } } } } },
      select: { user: { select: { displayName: true } } },
    });
    if (busy.length > 0) {
      throw conflict(
        `${busy.map((b) => b.user.displayName).join(", ")} đang ở phòng khác — bỏ họ khỏi phòng này hoặc phòng kia trước khi mở lại (mỗi người một phòng)`,
        "ROOM_MEMBER_BUSY",
      );
    }
  }
  await prisma.room.update({
    where: { id },
    data: { ...input, ...(input.description !== undefined ? { description: input.description || null } : {}) },
  });
}

/**
 * Đặt lại danh sách thành viên. Người đã rời phòng vẫn xem được hoá đơn cũ mình tham gia.
 * Người bị khoá không hiện trong màn chọn nên được GIỮ nguyên (mở khoá là quay lại phòng);
 * admin còn sót trong phòng thì bị bỏ ra (admin không ở phòng nào).
 */
export async function setRoomMembers(id: number, ids: number[]) {
  await findRoomOrThrow(id);
  const memberIds = await validMemberIds(ids, id);
  await prisma.$transaction([
    prisma.roomMember.deleteMany({
      where: { roomId: id, OR: [{ userId: { notIn: memberIds }, user: { active: true } }, { user: { role: "ADMIN" } }] },
    }),
    prisma.roomMember.createMany({ data: memberIds.map((userId) => ({ roomId: id, userId })), skipDuplicates: true }),
  ]);
}

async function findRoomOrThrow(id: number) {
  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) throw notFound("Không tìm thấy phòng");
  return room;
}

/**
 * Người được thêm vào phòng: đang hoạt động, không phải admin (admin không ở phòng nào),
 * và chưa ở phòng khác (mỗi người một phòng — dữ liệu vẫn nhiều-nhiều để sau này mở rộng).
 */
async function validMemberIds(ids: number[], roomId?: number) {
  const unique = [...new Set(ids)];
  const users = await prisma.user.findMany({
    where: { id: { in: unique }, active: true },
    select: {
      displayName: true,
      role: true,
      rooms: { where: { room: { archived: false }, ...(roomId ? { roomId: { not: roomId } } : {}) }, select: { room: { select: { name: true } } } },
    },
  });
  if (users.length !== unique.length) throw badRequest("Có thành viên không tồn tại hoặc đã bị khoá");
  const admin = users.find((u) => u.role === "ADMIN");
  if (admin) throw badRequest(`${admin.displayName} là admin — admin không ở phòng nào`);
  const busy = users.find((u) => u.rooms.length > 0);
  if (busy) throw badRequest(`${busy.displayName} đang ở ${busy.rooms[0].room.name} — mỗi người chỉ ở một phòng`);
  return unique;
}

/** Phòng (kể cả phòng đã lưu trữ) đang dùng mã này, trừ phòng đang sửa */
async function codeOwner(joinCode: string, exceptRoomId?: number) {
  const owner = await prisma.room.findUnique({ where: { joinCode }, select: { id: true, name: true } });
  return owner && owner.id !== exceptRoomId ? owner : null;
}

/** Mã phòng không được trùng với phòng khác */
async function assertCodeFree(joinCode: string, exceptRoomId?: number) {
  const owner = await codeOwner(joinCode, exceptRoomId);
  if (owner) throw conflict(`Mã ${joinCode} đã có ${owner.name} dùng — nhập mã khác`, "ROOM_CODE_TAKEN");
}

/** Admin gõ mã trong form tạo / sửa phòng: báo ngay mã đã có phòng dùng chưa */
export async function checkRoomCode(joinCode: string, exceptRoomId?: number) {
  const owner = await codeOwner(joinCode, exceptRoomId);
  return { joinCode, available: !owner, roomName: owner?.name ?? null };
}
