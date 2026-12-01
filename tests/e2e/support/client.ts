import { randomInt } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { randomLook, seededRandom, type Gender } from "../../../src/lib/avatar/look";
import { ADMIN_PASSWORD, ADMIN_PHONE, BASE_URL, DATABASE_URL, E2E_ROOM, GEMINI_URL } from "./env";

/** Prisma trỏ vào database test — để chuẩn bị dữ liệu (vd lùi giờ báo chuyển) và kiểm tra kết quả */
export const db = new PrismaClient({ datasourceUrl: DATABASE_URL });

export interface ApiResult<T = any> {
  status: number;
  data: T;
  error?: { code: string; message: string };
}

/** Một người dùng app: giữ cookie phiên như trình duyệt */
export class Client {
  cookie: string | null = null;
  constructor(readonly name = "khách") {}

  async request<T = any>(method: string, path: string, body?: unknown, extraHeaders: Record<string, string> = {}): Promise<ApiResult<T>> {
    const headers: Record<string, string> = { Origin: BASE_URL, ...extraHeaders };
    if (this.cookie) headers.Cookie = this.cookie;
    let payload: BodyInit | undefined;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
    const res = await fetch(`${BASE_URL}/api${path}`, { method, headers, body: payload });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) this.cookie = setCookie.split(";")[0];
    const text = await res.text();
    let json: any = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { raw: text };
    }
    return { status: res.status, data: json.data, error: json.error };
  }

  get = <T = any>(path: string) => this.request<T>("GET", path);
  post = <T = any>(path: string, body?: unknown) => this.request<T>("POST", path, body);
  put = <T = any>(path: string, body?: unknown) => this.request<T>("PUT", path, body);
  patch = <T = any>(path: string, body?: unknown) => this.request<T>("PATCH", path, body);
  del = <T = any>(path: string) => this.request<T>("DELETE", path);

  /** Tải file (ảnh) — trả mã HTTP + loại nội dung */
  async fetchRaw(path: string) {
    const res = await fetch(`${BASE_URL}/api${path}`, { headers: this.cookie ? { Cookie: this.cookie } : {} });
    return { status: res.status, type: res.headers.get("content-type") };
  }

  async login(phone: string, password: string) {
    return this.post("/auth/login", { phone, password });
  }
}

/**
 * Bắt đầu ngẫu nhiên trong 100 triệu số (mỗi file test tự khởi tạo lại): trước đây dùng Date.now() % 1 triệu nên
 * database test chạy nhiều lần (hàng nghìn tài khoản) hay sinh trùng SĐT → đăng ký báo 409.
 */
let seq = randomInt(0, 99_000_000);
/** SĐT di động chưa ai dùng (đầu 09, 10 số) */
export const freshPhone = () => `09${String(++seq).padStart(8, "0").slice(-8)}`;

/** Ảnh PNG nhỏ có chữ — dùng làm ảnh hoá đơn / ảnh bill chuyển khoản */
export async function pngImage(text = "Hoá đơn"): Promise<Blob> {
  const svg = `<svg width="300" height="420"><rect width="300" height="420" fill="#fff"/><text x="20" y="60" font-size="24" font-family="Arial">${text}</text></svg>`;
  const buf = await sharp({ create: { width: 300, height: 420, channels: 3, background: "#ffffff" } })
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .png()
    .toBuffer();
  return new Blob([new Uint8Array(buf)], { type: "image/png" });
}

export function form(fields: Record<string, string | number>, files: Record<string, Blob | Blob[]> = {}) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, String(v));
  for (const [k, v] of Object.entries(files)) for (const blob of [v].flat()) f.append(k, blob, `${k}.png`);
  return f;
}

export async function adminClient() {
  const c = new Client("admin");
  const r = await c.login(ADMIN_PHONE, ADMIN_PASSWORD);
  if (r.status !== 200) throw new Error(`Admin test không đăng nhập được: ${r.status} ${r.error?.message}`);
  return c;
}

/** Phòng dùng chung cho test (admin thấy mọi phòng; tìm theo tên) */
export async function mainRoom(admin: Client) {
  const rooms = await admin.get("/rooms");
  return rooms.data.find((r: { name: string }) => r.name === E2E_ROOM) as { id: number; name: string; joinCode: string; members: { id: number; displayName: string }[] };
}

let lookSeed = 1;
export interface NewUser {
  client: Client;
  id: number;
  phone: string;
  password: string;
  displayName: string;
  fullName: string;
}

/** Đăng ký một thành viên mới (mặc định có mã phòng → vào thẳng phòng) */
export async function registerUser(
  displayName: string,
  opts: { roomCode?: string; gender?: Gender; fullName?: string; bankBin?: string } = {},
): Promise<NewUser> {
  const client = new Client(displayName);
  const phone = freshPhone();
  const password = "trachieu";
  const gender = opts.gender ?? "FEMALE";
  const fullName = opts.fullName ?? `Nguyễn ${displayName}`;
  const r = await client.post("/auth/register", {
    fullName,
    displayName,
    phone,
    bankBin: opts.bankBin ?? "970407",
    bankAccountNo: `1903${phone.slice(-8)}`,
    password,
    gender,
    avatar: randomLook(gender, seededRandom(++lookSeed)),
    roomCode: opts.roomCode ?? "",
  });
  if (r.status !== 201) throw new Error(`Đăng ký ${displayName} lỗi: ${r.status} ${r.error?.message}`);
  return { client, id: r.data.id, phone, password, displayName, fullName };
}

/** Món cho payload hoá đơn */
export const item = (name: string, amount: number, eaters: { userId: number; portions: number }[] = [], quantity = 1, portions = quantity) => ({
  name,
  quantity,
  unitPrice: Math.round(amount / quantity),
  amount,
  portions,
  personName: null,
  eaters,
});

export function billPayload(payerId: number, participantIds: number[], items: ReturnType<typeof item>[], extra: Record<string, unknown> = {}) {
  return {
    title: "Trà chiều test",
    billDate: "2026-11-27",
    payerId,
    splitMode: "EQUAL",
    printedTotal: 0,
    participantIds,
    items,
    extras: [],
    rides: [],
    ...extra,
  };
}

/** Tạo hoá đơn nhập tay rồi gửi luôn. Trả hoá đơn chi tiết (góc nhìn người trả quán) */
export async function createSentBill(payer: Client, roomId: number, payload: ReturnType<typeof billPayload>) {
  const created = await payer.post("/bills", { roomId });
  if (created.status !== 201) throw new Error(`Tạo hoá đơn lỗi: ${created.status} ${created.error?.message}`);
  const sent = await payer.post(`/bills/${created.data.id}/send`, payload);
  if (sent.status !== 200) throw new Error(`Gửi hoá đơn lỗi: ${sent.status} ${sent.error?.message}`);
  return sent.data;
}

/** Khoản của một người trong hoá đơn (dữ liệu API, kiểu lỏng cho gọn test) */
export const shareOf = (bill: { shares: any[] }, userId: number): any => bill.shares.find((s) => s.userId === userId);

/** Gemini giả: đặt nội dung trả về / xem các key đã gọi */
export async function setGemini(scenario: Record<string, unknown> = {}) {
  await fetch(`${GEMINI_URL}/__scenario`, { method: "POST", body: JSON.stringify(scenario) });
}
export async function geminiCalls(): Promise<string[]> {
  return (await fetch(`${GEMINI_URL}/__calls`)).json();
}
/** Ảnh đang có trên Cloudinary giả: public_id → chế độ (authenticated / upload) */
export async function cloudImages(): Promise<Record<string, string>> {
  return (await fetch(`${GEMINI_URL}/__cloudinary`)).json();
}
/** Lần gọi OpenRouter giả gần nhất */
export async function lastOpenRouterCall(): Promise<{ model: string; images: number; stream: boolean } | null> {
  return (await fetch(`${GEMINI_URL}/__last`)).json();
}

/** Bảo đảm chỉ có đúng các key AI cho trước (theo thứ tự) */
export async function useAiKeys(admin: Client, keys: { label: string; apiKey: string; provider?: "GEMINI" | "OPENROUTER" }[]) {
  const list = await admin.get("/admin/ai/keys");
  for (const k of list.data) await admin.del(`/admin/ai/keys/${k.id}`);
  const ids: number[] = [];
  for (const k of keys) ids.push((await admin.post("/admin/ai/keys", k)).data.id);
  return ids;
}
export const OK_KEY = { label: "Key tốt", apiKey: "AIzaSyTEST_good_key_for_e2e_0001" };
export const OR_KEY = { label: "OpenRouter tốt", apiKey: "sk-or-v1-TEST_good_openrouter_e2e_0001", provider: "OPENROUTER" as const };

/** Gửi ảnh để AI đọc, đọc hết luồng NDJSON trả về */
export async function scan(client: Client, roomId: number, images: Blob[]) {
  const res = await fetch(`${BASE_URL}/api/bills/scan`, {
    method: "POST",
    headers: { Origin: BASE_URL, Cookie: client.cookie ?? "" },
    body: form({ roomId }, { images }),
  });
  const text = await res.text();
  const events = res.headers.get("content-type")?.includes("json") && !text.includes("\n{")
    ? [JSON.parse(text)]
    : text.split("\n").filter(Boolean).map((line) => JSON.parse(line));
  return { status: res.status, events, done: events.find((e) => e.type === "done") };
}
