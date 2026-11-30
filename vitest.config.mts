import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/server-only-stub.ts", import.meta.url)),
    },
  },
  // Test đầu-cuối (tests/e2e) cần app đang chạy → chạy riêng bằng `npm run test:e2e`
  test: { include: ["tests/**/*.test.ts"], exclude: ["tests/e2e/**", "**/node_modules/**"] },
});
