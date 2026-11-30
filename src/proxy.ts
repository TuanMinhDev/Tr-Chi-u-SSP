import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";

const PUBLIC_PAGES = new Set(["/login", "/register"]);

/**
 * Chưa có cookie phiên thì chuyển về /login (trang đăng nhập / đăng ký thì cho qua).
 * Chỉ kiểm tra có cookie hay không — kiểm tra thật (chữ ký, khoá, đổi mật khẩu) nằm ở API.
 */
export function proxy(req: NextRequest) {
  if (!PUBLIC_PAGES.has(req.nextUrl.pathname) && !req.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  // Bỏ qua API, file tĩnh, icon và manifest
  matcher: ["/((?!api|_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|.*\\.(?:png|svg|jpg|ico)$).*)"],
};
