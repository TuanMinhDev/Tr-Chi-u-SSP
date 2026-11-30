import "server-only";
import { Prisma } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";

/** Lỗi có chủ đích, trả về client dạng { error: { code, message } } */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (message: string, code = "BAD_REQUEST") => new HttpError(400, code, message);
export const unauthorized = (message = "Bạn cần đăng nhập") => new HttpError(401, "UNAUTHORIZED", message);
export const forbidden = (message = "Bạn không có quyền làm việc này") => new HttpError(403, "FORBIDDEN", message);
export const notFound = (message = "Không tìm thấy") => new HttpError(404, "NOT_FOUND", message);
export const conflict = (message: string, code = "CONFLICT") => new HttpError(409, code, message);

/** Trả dữ liệu dạng { data } */
export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, init);
}

type Handler<P> = (req: NextRequest, params: P) => Promise<Response>;

/**
 * Bọc route handler: chặn POST/PUT/PATCH/DELETE từ trang khác (CSRF),
 * đổi mọi lỗi thành JSON thống nhất.
 */
export function route<P extends Record<string, string> = Record<string, never>>(handler: Handler<P>) {
  return async (req: NextRequest, ctx: { params: Promise<P> }) => {
    try {
      assertSameOrigin(req);
      return await handler(req, await ctx.params);
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}

/** Đọc body JSON và kiểm tra bằng zod */
export async function readJson<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  const body: unknown = await req.json().catch(() => {
    throw badRequest("Dữ liệu gửi lên không phải JSON hợp lệ");
  });
  return schema.parse(body);
}

/** Đọc form multipart (gửi ảnh) */
export async function readForm(req: NextRequest): Promise<FormData> {
  return req.formData().catch(() => {
    throw badRequest("Dữ liệu gửi lên không hợp lệ");
  });
}

/** Các file ảnh trong form theo tên trường (bỏ ô trống) */
export function formFiles(form: FormData, name: string): File[] {
  return form.getAll(name).filter((v): v is File => v instanceof File && v.size > 0);
}

/** Lấy các trường chữ của form thành object để kiểm tra bằng zod */
export function formFields(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of form.entries()) if (typeof value === "string") out[key] = value;
  return out;
}

/** "12" → 12; sai thì 404 */
export function parseId(value: string): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw notFound();
  return id;
}

function assertSameOrigin(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) {
    throw forbidden("Yêu cầu không đến từ Trà Chiều SSP");
  }
}

function toErrorResponse(err: unknown) {
  if (err instanceof HttpError) {
    return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
  }
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    const where = issue?.path.length ? ` (${issue.path.join(".")})` : "";
    return NextResponse.json(
      { error: { code: "VALIDATION", message: `${issue?.message ?? "Dữ liệu không hợp lệ"}${where}` } },
      { status: 400 },
    );
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    return NextResponse.json({ error: { code: "CONFLICT", message: "Dữ liệu đã tồn tại" } }, { status: 409 });
  }
  console.error(err);
  return NextResponse.json({ error: { code: "INTERNAL", message: "Máy chủ gặp lỗi, thử lại sau" } }, { status: 500 });
}
