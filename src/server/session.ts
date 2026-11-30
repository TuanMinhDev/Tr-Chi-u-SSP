import "server-only";
import type { User } from "@prisma/client";
import { jwtVerify, SignJWT } from "jose";
import { cookies, headers } from "next/headers";
import { SESSION_COOKIE } from "@/lib/constants";
import { config } from "./config";
import { forbidden, HttpError, unauthorized } from "./http";
import { prisma } from "./prisma";

const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

const jwtKey = () => new TextEncoder().encode(config.jwtSecret());

/** Next tự gắn x-forwarded-proto; sau reverse proxy (nginx) cần proxy_set_header X-Forwarded-Proto */
async function isHttps(): Promise<boolean> {
  const proto = (await headers()).get("x-forwarded-proto") ?? "";
  return proto.split(",")[0].trim() === "https";
}

/** Ghi cookie phiên (JWT, httpOnly) sau khi đăng nhập / đổi mật khẩu */
export async function createSession(user: Pick<User, "id" | "tokenVersion">) {
  const token = await new SignJWT({ uid: user.id, tv: user.tokenVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(jwtKey());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Chạy qua HTTPS (production) thì cookie chỉ gửi qua HTTPS; chạy http trong mạng LAN vẫn đăng nhập được
    secure: await isHttps(),
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/**
 * Người đang đăng nhập, hoặc null.
 * Phiên mất hiệu lực khi tài khoản bị khoá hoặc tokenVersion đổi (đổi / reset mật khẩu).
 */
async function readSession(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  let uid: unknown;
  let tv: unknown;
  try {
    ({ uid, tv } = (await jwtVerify(token, jwtKey())).payload);
  } catch {
    return null;
  }
  if (typeof uid !== "number" || typeof tv !== "number") return null;
  const user = await prisma.user.findUnique({ where: { id: uid } });
  if (!user || !user.active || user.tokenVersion !== tv) return null;
  return user;
}

/** Đã đăng nhập — kể cả khi còn phải đổi mật khẩu (dùng cho /auth/me, đổi mật khẩu) */
export async function requireSession(): Promise<User> {
  const user = await readSession();
  if (!user) throw unauthorized();
  return user;
}

/** Đã đăng nhập và đã đổi mật khẩu tạm */
export async function requireUser(): Promise<User> {
  const user = await requireSession();
  if (user.mustChangePassword) {
    throw new HttpError(403, "MUST_CHANGE_PASSWORD", "Bạn cần đổi mật khẩu trước khi dùng tiếp");
  }
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw forbidden("Chỉ admin mới làm được việc này");
  return user;
}
