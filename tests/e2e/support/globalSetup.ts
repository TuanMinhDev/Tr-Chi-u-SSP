import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { generateJoinCode } from "../../../src/lib/joinCode";
import { ADMIN_PASSWORD, ADMIN_PHONE, assertTestEnv, BASE_URL, DATABASE_URL, E2E_ROOM, GEMINI_PORT } from "./env";
import { startFakeGemini } from "./fakeGemini";

/**
 * Trước khi chạy: kiểm tra đang dùng database test, bật Gemini giả, tạo admin riêng cho test
 * (admin không ở phòng nào) và phòng dùng chung cho test.
 */
export default async function setup() {
  assertTestEnv();
  const ping = await fetch(`${BASE_URL}/login`).catch(() => null);
  if (!ping?.ok) throw new Error(`App chưa chạy ở ${BASE_URL} — xem docs/use-cases.md mục "Chạy test"`);

  const gemini = await startFakeGemini(GEMINI_PORT);
  const prisma = new PrismaClient({ datasourceUrl: DATABASE_URL });
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const admin = await prisma.user.upsert({
    where: { phone: ADMIN_PHONE },
    create: {
      phone: ADMIN_PHONE,
      fullName: "Quản Trị Test",
      displayName: "Admin Test",
      role: "ADMIN",
      passwordHash,
      bankBin: "970436",
      bankAccountNo: "0900000099",
      bankAccountName: "QUAN TRI TEST",
      gender: "MALE",
    },
    update: { role: "ADMIN", active: true, passwordHash, mustChangePassword: false, tokenVersion: { increment: 1 } },
  });
  await prisma.roomMember.deleteMany({ where: { user: { role: "ADMIN" } } });
  if (!(await prisma.room.findFirst({ where: { name: E2E_ROOM, archived: false } }))) {
    await prisma.room.create({ data: { name: E2E_ROOM, createdById: admin.id, joinCode: generateJoinCode() } });
  }
  // Mỗi lần chạy tự đăng ký người mới → bỏ người của các lần trước khỏi phòng test (giới hạn 200 người/phòng)
  await prisma.roomMember.deleteMany({ where: { room: { name: E2E_ROOM } } });
  await prisma.$disconnect();

  return async () => {
    await new Promise((resolve) => gemini.close(resolve));
  };
}
