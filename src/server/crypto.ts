import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { config } from "./config";

/** Khoá AES-256 suy ra từ JWT_SECRET — đổi JWT_SECRET thì key Gemini cũ không giải mã được nữa */
function secretKey(): Buffer {
  return createHash("sha256").update(`${config.jwtSecret()}:ai-keys`).digest();
}

/** Mã hoá AES-256-GCM → "iv.tag.data" (base64url) */
export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKey(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

/** Giải mã; null nếu hỏng hoặc JWT_SECRET đã đổi */
export function decryptSecret(encrypted: string): string | null {
  try {
    const [iv, tag, data] = encrypted.split(".").map((part) => Buffer.from(part, "base64url"));
    const decipher = createDecipheriv("aes-256-gcm", secretKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
