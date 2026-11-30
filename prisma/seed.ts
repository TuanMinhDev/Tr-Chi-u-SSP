/**
 * Tạo tài khoản admin đầu tiên ngay trong DB (role ADMIN). Admin tự tạo phòng trong app.
 * Đăng nhập: admin / admin123 — dùng được luôn, không bắt đổi mật khẩu hay nhập SĐT (người dùng chốt 27/11/2026).
 * Chạy lại nhiều lần không sao: đã có tài khoản "admin" thì bỏ qua.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

/** Gõ "admin" vào ô số điện thoại để đăng nhập. Muốn đổi sang SĐT thật thì nhập ở mục Tôi (không bắt buộc) */
const ADMIN_LOGIN = "admin";
const ADMIN_PASSWORD = "admin123";

const prisma = new PrismaClient();

async function main() {
  // Admin không ở phòng nào; phòng do admin tạo trong app (tên + mã phòng)
  if (!(await prisma.user.findFirst({ where: { role: "ADMIN" } }))) await createAdmin();
  else console.log("Đã có admin — bỏ qua");
}

async function createAdmin() {
  const existing = await prisma.user.findUnique({ where: { phone: ADMIN_LOGIN } });
  if (existing) return existing;
  const admin = await prisma.user.create({
    data: {
      phone: ADMIN_LOGIN,
      fullName: "Quản trị viên",
      displayName: "Admin",
      role: "ADMIN",
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
      mustChangePassword: false,
    },
  });
  console.log(`Đã tạo admin: ${ADMIN_LOGIN} / ${ADMIN_PASSWORD} (dùng được luôn)`);
  return admin;
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
