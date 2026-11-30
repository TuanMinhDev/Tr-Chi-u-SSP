/** Tạo database trong DATABASE_URL nếu chưa có (utf8mb4 để lưu tiếng Việt + emoji) */
import mysql from "mysql2/promise";

async function main() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("Thiếu DATABASE_URL trong .env");
  const url = new URL(raw);
  const database = decodeURIComponent(url.pathname.slice(1));
  if (!/^[A-Za-z0-9_]+$/.test(database)) throw new Error(`Tên database không hợp lệ: "${database}"`);

  const conn = await mysql.createConnection({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
  });
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await conn.end();
  console.log(`Database "${database}" đã sẵn sàng`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
