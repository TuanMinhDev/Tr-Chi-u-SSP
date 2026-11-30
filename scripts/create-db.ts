/** Tạo database PostgreSQL trong DATABASE_URL nếu chưa có (dùng cho máy / test; Supabase đã có sẵn database "postgres") */
import { PrismaClient } from "@prisma/client";

async function main() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("Thiếu DATABASE_URL trong .env");
  const url = new URL(raw);
  if (!/^postgres(ql)?:$/.test(url.protocol)) throw new Error("DATABASE_URL phải là PostgreSQL (postgresql://…)");
  const database = decodeURIComponent(url.pathname.slice(1));
  if (!/^[A-Za-z0-9_]+$/.test(database)) throw new Error(`Tên database không hợp lệ: "${database}"`);

  // Nối vào database quản trị "postgres" để tạo database mới
  const admin = new URL(raw);
  admin.pathname = "/postgres";
  const prisma = new PrismaClient({ datasourceUrl: admin.toString() });
  const found = await prisma.$queryRaw<{ n: number }[]>`SELECT 1 AS n FROM pg_database WHERE datname = ${database}`;
  if (found.length === 0) await prisma.$executeRawUnsafe(`CREATE DATABASE "${database}" ENCODING 'UTF8'`);
  await prisma.$disconnect();
  console.log(`Database "${database}" đã sẵn sàng`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
