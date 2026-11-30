import "server-only";
import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "../prisma";

type Db = PrismaClient | Prisma.TransactionClient;

/** Gửi thông báo trong app (gọi bên trong transaction của nghiệp vụ) */
export async function notify(db: Db, userIds: number[], billId: number | null, message: string) {
  if (userIds.length === 0) return;
  await db.notification.createMany({
    data: userIds.map((userId) => ({ userId, billId, message: message.slice(0, 255) })),
  });
}

/** Báo cho mọi admin đang hoạt động (người mới đăng ký, có mâu thuẫn cần xử lý…) */
export async function notifyAdmins(db: Db, billId: number | null, message: string, exceptUserId?: number) {
  const admins = await db.user.findMany({ where: { role: "ADMIN", active: true }, select: { id: true } });
  await notify(
    db,
    admins.map((a) => a.id).filter((id) => id !== exceptUserId),
    billId,
    message,
  );
}

export async function listNotifications(userId: number) {
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  return {
    unread,
    items: items.map((n) => ({
      id: n.id,
      billId: n.billId,
      message: n.message,
      read: n.readAt !== null,
      createdAt: n.createdAt.toISOString(),
    })),
  };
}

/** Đánh dấu đã đọc 1 thông báo, hoặc tất cả khi không truyền id */
export async function markRead(userId: number, id?: number) {
  await prisma.notification.updateMany({
    where: { userId, readAt: null, ...(id ? { id } : {}) },
    data: { readAt: new Date() },
  });
}
