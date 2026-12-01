import bcrypt from "bcryptjs";
import { beforeAll, describe, expect, it } from "vitest";
import { randomLook, seededRandom } from "@/lib/avatar/look";
import { adminClient, Client, db, freshPhone, mainRoom, registerUser } from "./support/client";

let admin: Client;
let room: Awaited<ReturnType<typeof mainRoom>>;
beforeAll(async () => {
  admin = await adminClient();
  room = await mainRoom(admin);
});

const tag = () => Math.random().toString(36).slice(2, 6);
const body = (over: Record<string, unknown> = {}) => ({
  fullName: "Đỗ Hải Vân",
  displayName: `Vân ${tag()}`,
  phone: freshPhone(),
  bankBin: "970407",
  bankAccountNo: "19034567890",
  password: "trachieu",
  gender: "FEMALE",
  avatar: randomLook("FEMALE", seededRandom(3)),
  roomCode: "",
  ...over,
});
const adminSaw = async (text: string) => (await admin.get("/notifications")).data.items.some((n: { message: string }) => n.message.includes(text));

describe("UC01 Đăng ký", () => {
  it("TC01.1 đủ thông tin + mã phòng đúng → đăng nhập luôn, vào thẳng phòng, admin được báo", async () => {
    const c = new Client();
    const b = body({ roomCode: room.joinCode });
    const r = await c.post("/auth/register", b);
    expect(r.status).toBe(201);
    expect((await c.get("/auth/me")).status).toBe(200);
    expect((await c.get("/rooms")).data.map((x: { id: number }) => x.id)).toContain(room.id);
    expect(await adminSaw(`${b.displayName} vừa vào`)).toBe(true);
  });

  it("TC01.2 mã phòng viết thường, có dấu cách / gạch ngang vẫn vào được", async () => {
    const c = new Client();
    const messy = ` ${room.joinCode.slice(0, 3).toLowerCase()}-${room.joinCode.slice(3)} `;
    expect((await c.post("/auth/register", body({ roomCode: messy }))).status).toBe(201);
    expect((await c.get("/rooms")).data).toHaveLength(1);
  });

  it("TC01.3 bỏ trống mã → chưa ở phòng nào, admin được báo có người mới", async () => {
    const c = new Client();
    const b = body();
    expect((await c.post("/auth/register", b)).status).toBe(201);
    expect((await c.get("/rooms")).data).toHaveLength(0);
    expect(await adminSaw(`${b.displayName} (${b.fullName}) vừa đăng ký`)).toBe(true);
  });

  it("TC01.4 mã phòng sai → 400, không tạo tài khoản", async () => {
    const b = body({ roomCode: "ZZZZZZ" });
    const r = await new Client().post("/auth/register", b);
    expect(r.status).toBe(400);
    expect(r.error?.code).toBe("BAD_ROOM_CODE");
    expect(await db.user.findUnique({ where: { phone: b.phone } })).toBeNull();
  });

  it("TC01.5 SĐT đã có tài khoản → 409", async () => {
    const b = body();
    expect((await new Client().post("/auth/register", b)).status).toBe(201);
    expect((await new Client().post("/auth/register", { ...b, displayName: "Khác" })).status).toBe(409);
  });

  it("TC01.6 SĐT sai định dạng → 400", async () => {
    expect((await new Client().post("/auth/register", body({ phone: "12345" }))).status).toBe(400);
  });

  it("TC01.7 mật khẩu dưới 6 ký tự → 400", async () => {
    expect((await new Client().post("/auth/register", body({ password: "123" }))).status).toBe(400);
  });

  it("TC01.8 ngân hàng không có trong danh sách → 400", async () => {
    expect((await new Client().post("/auth/register", body({ bankBin: "000000" }))).status).toBe(400);
  });

  it("TC01.9 thiếu giới tính / avatar lệch giới tính / avatar sai định dạng → 400", async () => {
    const { gender: _g, ...noGender } = body();
    expect((await new Client().post("/auth/register", noGender)).status).toBe(400);
    expect((await new Client().post("/auth/register", body({ avatar: randomLook("MALE", seededRandom(9)) }))).status).toBe(400);
    expect((await new Client().post("/auth/register", body({ avatar: { hair: "mohawk" } }))).status).toBe(400);
  });

  it("TC01.10 tên chủ tài khoản trên mã QR lấy từ họ tên, viết hoa không dấu", async () => {
    const c = new Client();
    await c.post("/auth/register", body({ fullName: "Đỗ Hải Vân" }));
    const me = await c.get("/auth/me");
    expect(me.data.bank.accountName).toBe("DO HAI VAN");
    expect(me.data.receiveQrUrl).toContain("img.vietqr.io");
  });
});

describe("UC01b Tài khoản ngân hàng không bắt buộc (trừ phòng chia tiền)", () => {
  it("TC01.11 không nhập ngân hàng: không mã / mã phòng bốc thăm → đăng ký được; mã phòng chia tiền → 400 BANK_REQUIRED, không tạo tài khoản", async () => {
    const free = new Client();
    expect((await free.post("/auth/register", body({ bankBin: "", bankAccountNo: "" }))).status).toBe(201);
    expect((await free.get("/auth/me")).data.bank).toBeNull();

    await admin.put("/admin/room-fee", { amount: 0 });
    const host = await registerUser("ChuBoc");
    const drawCode = `BOC${tag().toUpperCase()}`;
    expect((await host.client.post("/rooms", { kind: "DRAW", name: "Bốc không cần NH", joinCode: drawCode })).status).toBe(201);
    expect((await new Client().post("/auth/register", body({ bankBin: null, bankAccountNo: "", roomCode: drawCode }))).status).toBe(201);

    const phone = freshPhone();
    const bill = await new Client().post("/auth/register", body({ phone, bankBin: "", bankAccountNo: "", roomCode: room.joinCode }));
    expect(bill.status).toBe(400);
    expect(bill.error?.code).toBe("BANK_REQUIRED");
    expect(await db.user.findFirst({ where: { phone } })).toBeNull();
  });

  it("TC01.12 chọn ngân hàng mà thiếu số tài khoản (hoặc ngược lại) → 400", async () => {
    expect((await new Client().post("/auth/register", body({ bankAccountNo: "" }))).status).toBe(400);
    expect((await new Client().post("/auth/register", body({ bankBin: "" }))).status).toBe(400);
  });
});

describe("UC02 Đăng nhập", () => {
  it("TC02.1 đúng SĐT + mật khẩu → 200 và có phiên", async () => {
    const u = await registerUser("Login");
    const c = new Client();
    expect((await c.login(u.phone, u.password)).status).toBe(200);
    expect(c.cookie).toBeTruthy();
    expect((await c.get("/auth/me")).data.id).toBe(u.id);
  });

  it("TC02.2 sai mật khẩu → 401", async () => {
    const u = await registerUser("SaiMK");
    expect((await new Client().login(u.phone, "sai-mat-khau")).status).toBe(401);
  });

  it("TC02.3 SĐT chưa đăng ký → 401", async () => {
    expect((await new Client().login(freshPhone(), "trachieu")).status).toBe(401);
  });

  it("TC02.4 tài khoản bị khoá → 403", async () => {
    const u = await registerUser("Khoa");
    await admin.patch(`/admin/users/${u.id}`, { active: false });
    expect((await new Client().login(u.phone, u.password)).status).toBe(403);
  });

  it("TC02.5 nhập SĐT dạng +84 / có dấu cách vẫn đăng nhập được", async () => {
    const u = await registerUser("DinhDang");
    const intl = `+84 ${u.phone.slice(1, 4)} ${u.phone.slice(4, 7)} ${u.phone.slice(7)}`;
    expect((await new Client().login(intl, u.password)).status).toBe(200);
  });
});

describe("UC03 Đăng xuất", () => {
  it("TC03.1 đăng xuất rồi gọi API → 401", async () => {
    const u = await registerUser("Logout");
    expect((await u.client.post("/auth/logout")).status).toBe(200);
    expect((await u.client.get("/auth/me")).status).toBe(401);
  });
});

describe("UC04 Đổi mật khẩu", () => {
  it("TC04.1 đổi đúng → phiên ở máy khác bị đăng xuất, đăng nhập bằng mật khẩu mới được", async () => {
    const u = await registerUser("DoiMK");
    const other = new Client();
    await other.login(u.phone, u.password);
    const r = await u.client.post("/auth/change-password", { currentPassword: u.password, newPassword: "matkhau-moi" });
    expect(r.status).toBe(200);
    expect((await other.get("/auth/me")).status).toBe(401);
    expect((await new Client().login(u.phone, "matkhau-moi")).status).toBe(200);
  });

  it("TC04.2 mật khẩu hiện tại sai → 400", async () => {
    const u = await registerUser("SaiCu");
    expect((await u.client.post("/auth/change-password", { currentPassword: "khong-dung", newPassword: "abcdef" })).status).toBe(400);
  });

  it("TC04.3 mật khẩu mới trùng mật khẩu cũ → 400", async () => {
    const u = await registerUser("TrungMK");
    expect((await u.client.post("/auth/change-password", { currentPassword: u.password, newPassword: u.password })).status).toBe(400);
  });

  it("TC04.4 tài khoản admin tạo sẵn: dùng được luôn, đổi mật khẩu không bắt nhập SĐT; nhập SĐT thì đăng nhập bằng SĐT", async () => {
    const login = `admin${tag()}`;
    await db.user.create({
      data: { phone: login, fullName: "Admin Tạo Sẵn", displayName: "Admin 2", role: "ADMIN", passwordHash: await bcrypt.hash("admin123", 10) },
    });
    const c = new Client();
    expect((await c.login(login, "admin123")).status).toBe(200);
    expect((await c.get("/admin/users")).status).toBe(200);
    expect((await c.post("/auth/change-password", { currentPassword: "admin123", newPassword: "moi-123456", phone: "" })).status).toBe(200);
    expect((await new Client().login(login, "moi-123456")).status).toBe(200);
    const again = new Client();
    await again.login(login, "moi-123456");
    const phone = freshPhone();
    expect((await again.post("/auth/change-password", { currentPassword: "moi-123456", newPassword: "moi-654321", phone })).status).toBe(200);
    expect((await new Client().login(phone, "moi-654321")).status).toBe(200);
  });

  it("TC05.3 tài khoản admin tạo sẵn sửa hồ sơ, bỏ trống SĐT → vẫn đăng nhập bằng tên cũ", async () => {
    const login = `admin${tag()}`;
    await db.user.create({
      data: { phone: login, fullName: "Admin Ba", displayName: "Admin 3", role: "ADMIN", passwordHash: await bcrypt.hash("admin123", 10) },
    });
    const c = new Client();
    await c.login(login, "admin123");
    const r = await c.put("/me", { fullName: "Trần Quang Minh", displayName: "Minh", phone: "", bankBin: "970436", bankAccountNo: "0123456789" });
    expect(r.status).toBe(200);
    expect(r.data.phone).toBe(login);
    expect((await new Client().login(login, "admin123")).status).toBe(200);
  });
});

describe("UC05 Sửa hồ sơ", () => {
  it("TC05.1 đổi họ tên → tên chủ tài khoản tự cập nhật", async () => {
    const u = await registerUser("HoSo");
    const r = await u.client.put("/me", { fullName: "Trần Thị Hoa", displayName: "Hoa", phone: u.phone, bankBin: "970436", bankAccountNo: "0123456789" });
    expect(r.status).toBe(200);
    expect(r.data.bank).toMatchObject({ accountName: "TRAN THI HOA", shortName: "Vietcombank" });
  });

  it("TC05.4 bỏ trống ngân hàng: đang ở phòng chia tiền → 400; không ở phòng nào → được, nhưng chưa vào / tạo phòng chia tiền được", async () => {
    const inBill = await registerUser("NHPhong", { roomCode: room.joinCode });
    const blocked = await inBill.client.put("/me", { fullName: inBill.fullName, displayName: "NHPhong", phone: inBill.phone, bankBin: "", bankAccountNo: "" });
    expect(blocked.status).toBe(400);
    expect(blocked.error?.code).toBe("BANK_REQUIRED");

    const alone = await registerUser("NHLe");
    const cleared = await alone.client.put("/me", { fullName: alone.fullName, displayName: "NHLe", phone: alone.phone, bankBin: null, bankAccountNo: "" });
    expect(cleared.status).toBe(200);
    expect(cleared.data.bank).toBeNull();
    const join = await alone.client.post("/rooms/join", { code: room.joinCode });
    expect(join.status).toBe(400);
    expect(join.error?.code).toBe("BANK_REQUIRED");
    const create = await alone.client.post("/rooms", { kind: "BILL", name: "Phòng không NH", joinCode: `NH${tag().toUpperCase()}` });
    expect(create.status).toBe(400);
    expect(create.error?.code).toBe("BANK_REQUIRED");
  });

  it("TC05.2 đổi sang SĐT người khác → 409", async () => {
    const a = await registerUser("A5");
    const b = await registerUser("B5");
    const r = await a.client.put("/me", { fullName: a.fullName, displayName: "A5", phone: b.phone, bankBin: "970407", bankAccountNo: "1234567890" });
    expect(r.status).toBe(409);
  });
});

describe("UC06 Avatar", () => {
  it("TC06.1 đổi avatar hợp lệ", async () => {
    const u = await registerUser("Avatar");
    const look = randomLook("FEMALE", seededRandom(77));
    const r = await u.client.put("/me/avatar", { gender: "FEMALE", avatar: look });
    expect(r.status).toBe(200);
    expect(r.data.avatar).toEqual(look);
  });

  it("TC06.2 avatar lệch giới tính → 400", async () => {
    const u = await registerUser("LechGT");
    expect((await u.client.put("/me/avatar", { gender: "FEMALE", avatar: randomLook("MALE", seededRandom(5)) })).status).toBe(400);
  });

  it("TC06.3 thành viên thấy avatar người cùng phòng; người chưa vào phòng chỉ thấy mình", async () => {
    const member = await registerUser("CoPhong", { roomCode: room.joinCode });
    const people = (await member.client.get("/people")).data as { id: number; avatar: { hair: string } }[];
    expect(people.length).toBeGreaterThan(1);
    expect(people.every((p) => typeof p.avatar.hair === "string")).toBe(true);
    const loner = await registerUser("KhongPhong");
    const mine = (await loner.client.get("/people")).data as { id: number }[];
    expect(mine.map((p) => p.id)).toEqual([loner.id]);
  });
});
