import type { z } from "zod";
import type { adminListRooms, getRoom, listRooms } from "@/server/services/rooms";
import type { listPendingRooms, roomFeeInfo, roomFeeQuote } from "@/server/services/roomFee";
import type { lookupRoomByCode } from "@/server/services/roomJoin";
import type { createRoomSchema, memberCreateRoomSchema, updateRoomSchema } from "@/server/validators/rooms";

export type IRoom = Awaited<ReturnType<typeof listRooms>>[number];
export type IRoomDetail = Awaited<ReturnType<typeof getRoom>>;
export type IAdminRoom = Awaited<ReturnType<typeof adminListRooms>>[number];
export type IRoomMember = IRoomDetail["members"][number];
export type IRoomLookup = Awaited<ReturnType<typeof lookupRoomByCode>>;

export type CreateRoomPayload = z.input<typeof createRoomSchema>;
export type MemberCreateRoomPayload = z.input<typeof memberCreateRoomSchema>;
export type IRoomFeeQuote = Awaited<ReturnType<typeof roomFeeQuote>>;
export type IRoomFeeInfo = Awaited<ReturnType<typeof roomFeeInfo>>;
export type IPendingRoom = Awaited<ReturnType<typeof listPendingRooms>>[number];
export type UpdateRoomPayload = z.input<typeof updateRoomSchema> & { id: number };
export type SetRoomMembersPayload = { id: number; memberIds: number[] };

/** Kết quả kiểm mã phòng admin đang gõ */
export interface IRoomCodeCheck {
  joinCode: string;
  available: boolean;
  /** Phòng đang dùng mã này (nếu trùng) */
  roomName: string | null;
}
