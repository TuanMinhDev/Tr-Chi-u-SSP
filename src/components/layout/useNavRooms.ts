"use client";

import { useGetMe } from "@/client/auth/auth.api";
import { useGetRooms } from "@/client/rooms/rooms.api";
import type { NavRooms } from "./navItems";

/** Mình đang ở phòng chia tiền / phòng bốc thăm nào — để chọn thanh menu (phòng chờ duyệt phí cũng tính) */
export function useNavRooms(): NavRooms {
  const me = useGetMe().data;
  const rooms = useGetRooms().data ?? [];
  return {
    hasBill: rooms.some((r) => r.kind === "BILL"),
    hasDraw: rooms.some((r) => r.kind === "DRAW"),
    isAdmin: me?.role === "ADMIN",
  };
}
