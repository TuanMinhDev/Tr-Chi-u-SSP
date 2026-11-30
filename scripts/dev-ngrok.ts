/**
 * `npm run dev:ngrok` — chạy `next dev` + mở đường hầm ngrok (link HTTPS công khai) tới nó,
 * để mở app trên điện thoại ở mạng bất kỳ, thử "Thêm vào màn hình chính" và chia sẻ sang Zalo.
 *
 * Cần NGROK_AUTHTOKEN trong .env. Tuỳ chọn NGROK_DOMAIN (domain tĩnh miễn phí của tài khoản ngrok)
 * để link giữ nguyên giữa các lần chạy. Ctrl+C tắt cả hai.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import * as ngrok from "@ngrok/ngrok";

const port = Number(process.env.PORT ?? 3000);
const authtoken = process.env.NGROK_AUTHTOKEN?.trim();
const domain = process.env.NGROK_DOMAIN?.trim() || undefined;
/** Không thấy dòng "Ready" của Next sau chừng này thì vẫn in link */
const READY_FALLBACK_MS = 30_000;

function main() {
  if (!authtoken) {
    console.error(
      [
        "Thiếu NGROK_AUTHTOKEN trong .env.",
        "Lấy token miễn phí ở https://dashboard.ngrok.com/get-started/your-authtoken rồi thêm dòng:",
        "  NGROK_AUTHTOKEN=<token của bạn>",
      ].join("\n"),
    );
    process.exit(1);
  }

  // Next không cần token ngrok
  const { NGROK_AUTHTOKEN: _token, ...nextEnv } = process.env;
  const dev = spawn(
    path.join(process.cwd(), "node_modules", ".bin", "next"),
    ["dev", "--hostname", "0.0.0.0", "--port", String(port)],
    { stdio: ["inherit", "pipe", "inherit"], env: { ...nextEnv, FORCE_COLOR: "1" } },
  );

  let publicUrl: string | null = null;
  let nextReady = false;
  let shown = false;
  const showUrl = () => {
    if (shown || !publicUrl || !nextReady) return;
    shown = true;
    console.log(
      [
        "",
        `  ngrok   ${publicUrl}  →  http://localhost:${port}`,
        "  Mở link trên điện thoại. Lần đầu ngrok hiện trang cảnh báo: bấm \"Visit Site\".",
        "",
      ].join("\n"),
    );
  };

  dev.stdout.on("data", (chunk: Buffer) => {
    process.stdout.write(chunk);
    if (!nextReady && /Ready in/.test(chunk.toString().replace(/\x1b\[[0-9;]*m/g, ""))) {
      nextReady = true;
      showUrl();
    }
  });
  setTimeout(() => {
    nextReady = true;
    showUrl();
  }, READY_FALLBACK_MS).unref();

  let stopping = false;
  const stop = async (code: number) => {
    if (stopping) return;
    stopping = true;
    await ngrok.disconnect().catch(() => undefined);
    if (dev.exitCode === null) dev.kill("SIGINT");
    process.exit(code);
  };
  process.on("SIGINT", () => void stop(0));
  process.on("SIGTERM", () => void stop(0));
  dev.on("exit", (code) => void stop(code ?? 0));

  ngrok
    .forward({ addr: port, authtoken, domain })
    .then((listener) => {
      publicUrl = listener.url();
      showUrl();
    })
    .catch((err: unknown) => {
      console.error("\nKhông mở được ngrok:", err instanceof Error ? err.message : err);
      console.error("Kiểm tra NGROK_AUTHTOKEN / NGROK_DOMAIN trong .env (domain phải thuộc tài khoản ngrok của bạn).");
      void stop(1);
    });
}

main();
