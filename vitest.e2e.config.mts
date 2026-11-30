import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Test đầu-cuối: gọi API của app đang chạy (E2E_BASE_URL) với database test riêng (E2E_DATABASE_URL).
 * Chạy lần lượt từng file vì các file dùng chung một phòng và một bộ key AI. Xem docs/use-cases.md.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["tests/e2e/**/*.e2e.test.ts"],
    globalSetup: ["tests/e2e/support/globalSetup.ts"],
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 60_000,
    // Code server dùng trực tiếp trong test (vd tự duyệt sau 2 ngày) phải trỏ đúng database test
    env: { DATABASE_URL: process.env.E2E_DATABASE_URL ?? "" },
  },
});
