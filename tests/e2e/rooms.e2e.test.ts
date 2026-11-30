import { beforeAll, describe, expect, it } from "vitest";
import { adminClient, billPayload, Client, createSentBill, item, mainRoom, registerUser, type NewUser } from "./support/client";

let admin: Client;
let room: Awaited<ReturnType<typeof mainRoom>>;
let adminId: number;
beforeAll(async () => {
  admin = await adminClient();
  room = await mainRoom(admin);
  adminId = (await admin.get("/auth/me")).data.id;
});
const memberIds = async () => (await mainRoom(admin)).members.map((m) => m.id);
/** Mã phòng mới cho từng lần chạy (8 ký tự, không trùng mã cũ trong DB test) */
const newCode = () => `R${Math.random().toString(36).slice(2, 9).toUpperCase().padEnd(7, "Q")}`;
/** Admin tạo phòng phụ với mã tự nhập, trả id + mã */
const createRoom = async (name: string) => {
  const joinCode = newCode();
  const r = await admin.post("/admin/rooms", { name, joinCode });
  expect(r.status).toBe(201);
  return { id: r.data.id as number, joinCode };
};

describe("UC07 Xem phòng", () => {
  it("TC07.1 thành viên thấy mã phòng, người trong phòng kèm avatar, ngân hàng, món hay gọi", async () => {
    const m = await registerUser("HayGoi", { roomCode: room.joinCode });
    const p = await registerUser("TraQuan7", { roomCode: room.joinCode });
    await createSentBill(p.client, room.id, billPayload(p.id, [p.id, m.id], [item("Trà đào cam sả test", 50000, [{ userId: m.id, portions: 1 }])], { splitMode: "ITEMS" }));
    const r = (await m.client.get("/rooms")).data[0];
    expect(r.joinCode).toMatch(/^[A-Z0-9]{4,12}$/);
    const me = r.members.find((x: { id: number }) => x.id === m.id);
    expect(me).toMatchObject({ hasBank: true, bankBin: "970407" });
    expect(me.avatar.hair).toBeTruthy();
    expect(r.favorites[m.id]).toBe("Trà đào cam sả test");
  });

  it("TC07.2 người chưa vào phòng thấy danh sách rỗng", async () => {
    const u = await registerUser("ChuaVao");
    expect((await u.client.get("/rooms")).data).toEqual([]);
  });

  it("TC07.3 người ngoài phòng mở chi tiết phòng → 404", async () => {
    const u = await registerUser("NgoaiPhong");
    expect((await u.client.get(`/rooms/${room.id}`)).status).toBe(404);
  });
});

describe("UC08 Vào phòng bằng mã", () => {
  it("TC08.1 mã đúng → vào phòng, admin được báo", async () => {
    const u = await registerUser("NhapMa");
    const r = await u.client.post("/rooms/join", { code: room.joinCode.toLowerCase() });
    expect(r.status).toBe(200);
    expect((await u.client.get("/rooms")).data[0].id).toBe(room.id);
    const n = (await admin.get("/notifications")).data.items;
    expect(n.some((x: { message: string }) => x.message.includes("NhapMa vừa vào"))).toBe(true);
  });

  it("TC08.2 mã sai → 400", async () => {
    const u = await registerUser("MaSai");
    expect((await u.client.post("/rooms/join", { code: "ZZZZZZ" })).status).toBe(400);
  });

  it("TC08.4 admin nhập mã phòng → 400 (admin không ở phòng nào)", async () => {
    const r = await admin.post("/rooms/join", { code: room.joinCode });
    expect(r.status).toBe(400);
    expect(r.error?.code).toBe("ADMIN_NO_ROOM");
  });

  it("TC08.5 đang ở phòng khác mà nhập mã phòng này → 400 (mỗi người một phòng)", async () => {
    const other = await createRoom(`Phòng phụ ${Date.now() % 100000}`);
    const u = await registerUser("PhongKhac", { roomCode: other.joinCode });
    const r = await u.client.post("/rooms/join", { code: room.joinCode });
    expect(r.status).toBe(400);
    expect(r.error?.code).toBe("ALREADY_IN_ROOM");
  });

  it("TC08.3 đã ở phòng nhập lại mã → 200, không bị thêm trùng", async () => {
    const u = await registerUser("NhapLai", { roomCode: room.joinCode });
    const before = (await memberIds()).length;
    expect((await u.client.post("/rooms/join", { code: room.joinCode })).status).toBe(200);
    expect((await memberIds()).length).toBe(before);
  });
});

describe("UC09 Xem trước mã phòng", () => {
  it("TC09.1 mã đúng → tên phòng + số người, không cần đăng nhập", async () => {
    const r = await new Client().get(`/rooms/lookup?code=${room.joinCode}`);
    expect(r.status).toBe(200);
    expect(r.data.name).toBe(room.name);
    expect(r.data.memberCount).toBeGreaterThan(0);
  });

  it("TC09.2 mã sai / sai hình dạng → 404", async () => {
    expect((await new Client().get("/rooms/lookup?code=ZZZZZZ")).status).toBe(404);
    expect((await new Client().get("/rooms/lookup?code=AB")).status).toBe(404);
  });
});

describe("UC10 Admin thêm / bớt người", () => {
  let outsider: NewUser;
  it("TC10.1 thêm người chưa vào phòng → người đó thấy phòng", async () => {
    outsider = await registerUser("DuocThem");
    const r = await admin.put(`/admin/rooms/${room.id}/members`, { memberIds: [...(await memberIds()), outsider.id] });
    expect(r.status).toBe(200);
    expect((await outsider.client.get("/rooms")).data[0].id).toBe(room.id);
  });

  it("TC10.2 bớt người → không thấy phòng nữa nhưng vẫn xem được hoá đơn cũ mình tham gia", async () => {
    const q = await registerUser("TraQuan10", { roomCode: room.joinCode });
    const bill = await createSentBill(q.client, room.id, billPayload(q.id, [q.id, outsider.id], [item("Trà", 40000)]));
    await admin.put(`/admin/rooms/${room.id}/members`, { memberIds: (await memberIds()).filter((id) => id !== outsider.id) });
    expect((await outsider.client.get("/rooms")).data).toEqual([]);
    expect((await outsider.client.get(`/bills/${bill.id}`)).status).toBe(200);
  });

  it("TC10.3 thêm người đã bị khoá → 400", async () => {
    const locked = await registerUser("BiKhoa");
    await admin.patch(`/admin/users/${locked.id}`, { active: false });
    expect((await admin.put(`/admin/rooms/${room.id}/members`, { memberIds: [...(await memberIds()), locked.id] })).status).toBe(400);
  });

  it("TC10.5 thêm admin vào phòng → 400; TC10.6 thêm người đang ở phòng khác → 400", async () => {
    const asAdmin = await admin.put(`/admin/rooms/${room.id}/members`, { memberIds: [...(await memberIds()), adminId] });
    expect(asAdmin.status).toBe(400);
    expect(asAdmin.error?.message).toContain("admin không ở phòng nào");
    const other = await createRoom(`Phòng phụ B ${Date.now() % 100000}`);
    const u = await registerUser("OPhongB", { roomCode: other.joinCode });
    const busy = await admin.put(`/admin/rooms/${room.id}/members`, { memberIds: [...(await memberIds()), u.id] });
    expect(busy.status).toBe(400);
    expect(busy.error?.message).toContain("mỗi người chỉ ở một phòng");
  });

  it("TC10.4 thành viên thường thêm / bớt người → 403", async () => {
    const m = await registerUser("ThuongDan", { roomCode: room.joinCode });
    expect((await m.client.put(`/admin/rooms/${room.id}/members`, { memberIds: await memberIds() })).status).toBe(403);
  });
});

describe("UC11 Admin sửa phòng, đổi mã", () => {
  it("TC11.1 đổi tên phòng → mọi người thấy tên mới", async () => {
    const m = await registerUser("XemTen", { roomCode: room.joinCode });
    expect((await admin.patch(`/admin/rooms/${room.id}`, { name: "Phòng đổi tên" })).status).toBe(200);
    expect((await m.client.get("/rooms")).data[0].name).toBe("Phòng đổi tên");
    await admin.patch(`/admin/rooms/${room.id}`, { name: room.name });
  });

  it("TC11.2 admin tự nhập mã mới (gõ thường) → mã mới dùng được, mã cũ hết dùng", async () => {
    const mine = newCode();
    expect((await admin.patch(`/admin/rooms/${room.id}`, { joinCode: ` ${mine.toLowerCase()} ` })).status).toBe(200);
    expect((await new Client().get(`/rooms/lookup?code=${room.joinCode}`)).status).toBe(404);
    expect((await new Client().get(`/rooms/lookup?code=${mine}`)).data.name).toBe(room.name);
    room.joinCode = mine;
  });

  it("TC11.5 mở lại phòng đã lưu trữ mà thành viên đã sang phòng khác → 409 nêu tên", async () => {
    const old = await createRoom(`Phòng lưu trữ ${Date.now() % 100000}`);
    const u = await registerUser("SangPhongKhac", { roomCode: old.joinCode });
    expect((await admin.patch(`/admin/rooms/${old.id}`, { archived: true })).status).toBe(200);
    expect((await u.client.post("/rooms/join", { code: room.joinCode })).status).toBe(200);
    const r = await admin.patch(`/admin/rooms/${old.id}`, { archived: false });
    expect(r.status).toBe(409);
    expect(r.error?.message).toContain("SangPhongKhac");
  });

  it("TC11.3 thành viên thường đổi mã → 403", async () => {
    const m = await registerUser("DoiMa", { roomCode: room.joinCode });
    expect((await m.client.patch(`/admin/rooms/${room.id}`, { joinCode: newCode() })).status).toBe(403);
  });

  it("TC11.4 đổi sang mã phòng khác đang dùng → 409; lưu lại đúng mã của chính phòng → 200", async () => {
    const other = await createRoom(`Phòng phụ C ${Date.now() % 100000}`);
    const taken = await admin.patch(`/admin/rooms/${room.id}`, { joinCode: other.joinCode });
    expect(taken.status).toBe(409);
    expect(taken.error?.code).toBe("ROOM_CODE_TAKEN");
    expect((await admin.patch(`/admin/rooms/${room.id}`, { name: room.name, joinCode: room.joinCode })).status).toBe(200);
  });
});

describe("UC12 Admin tạo phòng (tên + mã phòng tự nhập)", () => {
  it("TC12.1 tên + mã tự nhập (gõ thường, có dấu cách) → tạo phòng, mã dùng được ngay, admin không ở trong phòng", async () => {
    const c = newCode();
    const r = await admin.post("/admin/rooms", { name: "Phòng Kinh doanh", joinCode: ` ${c.toLowerCase()} ` });
    expect(r.status).toBe(201);
    const lookup = await new Client().get(`/rooms/lookup?code=${c}`);
    expect(lookup.data).toMatchObject({ name: "Phòng Kinh doanh", memberCount: 0 });
    const created = (await admin.get("/rooms")).data.find((x: { id: number }) => x.id === r.data.id);
    expect(created).toMatchObject({ joinCode: c, members: [] });
  });

  it("TC12.2 bỏ trống mã → 400 (mã phòng bắt buộc)", async () => {
    expect((await admin.post("/admin/rooms", { name: "Không mã" })).status).toBe(400);
    const empty = await admin.post("/admin/rooms", { name: "Mã rỗng", joinCode: "  " });
    expect(empty.status).toBe(400);
    expect(empty.error?.message).toContain("Nhập mã phòng");
  });

  it("TC12.3 mã trùng phòng khác (kể cả khác hoa thường, phòng đã lưu trữ) → 409", async () => {
    const same = await admin.post("/admin/rooms", { name: "Trùng mã", joinCode: room.joinCode });
    expect(same.status).toBe(409);
    expect(same.error?.code).toBe("ROOM_CODE_TAKEN");
    expect(same.error?.message).toContain(room.name);
    expect((await admin.post("/admin/rooms", { name: "Trùng thường", joinCode: room.joinCode.toLowerCase() })).status).toBe(409);
    const old = await createRoom(`Phòng cũ ${Date.now() % 100000}`);
    await admin.patch(`/admin/rooms/${old.id}`, { archived: true });
    expect((await admin.post("/admin/rooms", { name: "Trùng phòng cũ", joinCode: old.joinCode })).status).toBe(409);
  });

  it("TC12.4 mã sai dạng (dưới 4 / quá 12 ký tự) → 400; đúng 12 ký tự → 201", async () => {
    expect((await admin.post("/admin/rooms", { name: "Mã ngắn", joinCode: "AB-2" })).status).toBe(400);
    expect((await admin.post("/admin/rooms", { name: "Mã dài", joinCode: "MAQUADAIQUA12" })).status).toBe(400);
    const twelve = `${newCode()}DAI2`;
    expect(twelve).toHaveLength(12);
    expect((await admin.post("/admin/rooms", { name: "Mã 12 ký tự", joinCode: twelve })).status).toBe(201);
    expect((await new Client().get(`/rooms/lookup?code=${twelve}`)).data.name).toBe("Mã 12 ký tự");
  });

  it("TC12.5 thành viên thường tạo phòng → 403", async () => {
    const m = await registerUser("TaoPhong", { roomCode: room.joinCode });
    expect((await m.client.post("/admin/rooms", { name: "Phòng lậu", joinCode: newCode() })).status).toBe(403);
  });

  it("TC12.6 kiểm mã khi đang gõ: mã đã dùng / chưa dùng / mã của chính phòng đang sửa; thành viên thường → 403", async () => {
    const taken = await admin.get(`/admin/rooms/code-check?code=${room.joinCode.toLowerCase()}`);
    expect(taken.data).toEqual({ joinCode: room.joinCode, available: false, roomName: room.name });
    const free = newCode();
    expect((await admin.get(`/admin/rooms/code-check?code=${free}`)).data).toMatchObject({ available: true, roomName: null });
    expect((await admin.get(`/admin/rooms/code-check?code=${room.joinCode}&roomId=${room.id}`)).data.available).toBe(true);
    const m = await registerUser("KiemMa", { roomCode: room.joinCode });
    expect((await m.client.get(`/admin/rooms/code-check?code=${free}`)).status).toBe(403);
  });
});
