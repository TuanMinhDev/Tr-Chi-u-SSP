import "server-only";
import type { User } from "@prisma/client";
import { prisma } from "../prisma";
import { lookOf } from "./users";

/**
 * Avatar + tên của những người mình gặp trong app: người cùng phòng (admin: mọi người).
 * Trình duyệt tải một lần rồi tra theo id để vẽ avatar ở mọi màn.
 */
export async function listPeople(viewer: User) {
  const users = await prisma.user.findMany({
    where:
      viewer.role === "ADMIN"
        ? {}
        : { OR: [{ id: viewer.id }, { rooms: { some: { room: { members: { some: { userId: viewer.id } } } } } }] },
    select: { id: true, displayName: true, gender: true, avatar: true },
  });
  return users.map((u) => ({ id: u.id, displayName: u.displayName, avatar: lookOf(u) }));
}
