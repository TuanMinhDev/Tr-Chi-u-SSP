import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  adminClient,
  billPayload,
  Client,
  createSentBill,
  db,
  form,
  geminiCalls,
  item,
  lastOpenRouterCall,
  mainRoom,
  OK_KEY,
  OR_KEY,
  pngImage,
  registerUser,
  scan,
  setGemini,
  shareOf,
  useAiKeys,
  type NewUser,
} from "./support/client";

let admin: Client;
let adminId: number;
let room: Awaited<ReturnType<typeof mainRoom>>;
let payer: NewUser;
let b: NewUser;
let c: NewUser;
beforeAll(async () => {
  admin = await adminClient();
  adminId = (await admin.get("/auth/me")).data.id;
  room = await mainRoom(admin);
  payer = await registerUser("QuanLy P", { roomCode: room.joinCode, gender: "MALE" });
  b = await registerUser("QuanLy B", { roomCode: room.joinCode });
  c = await registerUser("QuanLy C", { roomCode: room.joinCode });
  await setGemini();
});
afterAll(async () => {
  await useAiKeys(admin, [OK_KEY]);
});

const claim = async (u: NewUser, shareId: number, amount: number) => u.client.post(`/shares/${shareId}/claim`, form({ amount, method: "noProof" }));
const share = async (billId: number, userId: number) => shareOf((await admin.get(`/bills/${billId}`)).data, userId);
const resolve = (who: Client, shareId: number, paidAmount: number, reason = "Đã đối chiếu sao kê") =>
  who.post(`/admin/shares/${shareId}/resolve`, form({ paidAmount, reason }));
/** Hoá đơn: người trả quán + B + C, mỗi người 100.000đ; B báo chuyển rồi bị báo chưa nhận */
async function disputedBill(title: string) {
  const bill = await createSentBill(payer.client, room.id, billPayload(payer.id, [payer.id, b.id, c.id], [item("Trà", 300000)], { title }));
  await claim(b, shareOf(bill, b.id).id, 100000);
  await payer.client.post(`/shares/${shareOf(bill, b.id).id}/reject`, { reason: "Mới nhận 60k" });
  return bill;
}

describe("UC24 Admin xử lý mâu thuẫn", () => {
  let bill: any;
  it("TC24.1 danh sách mâu thuẫn có khoản đang mâu thuẫn", async () => {
    bill = await disputedBill("Mâu thuẫn 24");
    const list = (await admin.get("/admin/disputes")).data;
    expect(JSON.stringify(list)).toContain("Mâu thuẫn 24");
  });

  it("TC24.2 số thực nhận ít hơn → còn nợ phần thiếu", async () => {
    expect((await resolve(admin, shareOf(bill, b.id).id, 60000)).status).toBe(200);
    expect(await share(bill.id, b.id)).toMatchObject({ status: "PENDING", outstanding: 40000 });
  });

  it("TC24.3 bằng phải trả → xong", async () => {
    await resolve(admin, shareOf(bill, b.id).id, 100000);
    expect((await share(bill.id, b.id)).status).toBe("CONFIRMED");
  });

  it("TC24.4 nhiều hơn → chờ hoàn lại", async () => {
    const other = await disputedBill("Mâu thuẫn 24.4");
    await resolve(admin, shareOf(other, b.id).id, 130000);
    expect(await share(other.id, b.id)).toMatchObject({ status: "REFUND", outstanding: -30000 });
  });

  it("TC24.5 lý do dưới 3 ký tự → 400; TC24.6 thành viên thường → 403", async () => {
    expect((await resolve(admin, shareOf(bill, c.id).id, 100000, "ok")).status).toBe(400);
    expect((await resolve(payer.client, shareOf(bill, c.id).id, 100000)).status).toBe(403);
  });
});

describe("UC25 Admin sửa hoá đơn đã gửi", () => {
  let bill: any;
  const base = () => billPayload(payer.id, [payer.id, b.id, c.id], [item("Trà", 90000)], { title: "Sửa 25" });
  beforeAll(async () => {
    bill = await createSentBill(payer.client, room.id, base());
    await claim(b, shareOf(bill, b.id).id, 30000);
    await payer.client.post(`/shares/${shareOf(bill, b.id).id}/confirm`);
  });
  const revise = (who: Client, payload: object, reason = "Chọn nhầm món") => who.post(`/bills/${bill.id}/revise`, { payload, reason });
  const byItems = (pb: number, bb: number, cb: number) =>
    billPayload(payer.id, [payer.id, b.id, c.id], [item("P", pb, [{ userId: payer.id, portions: 1 }]), item("B", bb, [{ userId: b.id, portions: 1 }]), item("C", cb, [{ userId: c.id, portions: 1 }])], {
      title: "Sửa 25",
      splitMode: "ITEMS",
    });

  it("TC25.1 tăng phần người đã trả → còn nợ phần chênh, người đó được báo", async () => {
    expect((await revise(admin, byItems(20000, 50000, 20000))).status).toBe(200);
    expect(await share(bill.id, b.id)).toMatchObject({ amount: 50000, paidAmount: 30000, outstanding: 20000, status: "PENDING" });
    expect((await b.client.get("/notifications")).data.items.some((n: { message: string }) => n.message.includes('Admin sửa "Sửa 25"'))).toBe(true);
  });

  it("TC25.1b giảm phần người đã trả → chờ hoàn lại", async () => {
    await revise(admin, byItems(60000, 10000, 20000));
    expect(await share(bill.id, b.id)).toMatchObject({ amount: 10000, outstanding: -20000, status: "REFUND" });
  });

  it("TC25.2 đổi người trả quán → 400; TC25.3 thiếu lý do → 400", async () => {
    expect((await revise(admin, { ...byItems(30000, 30000, 30000), payerId: b.id })).status).toBe(400);
    expect((await revise(admin, byItems(30000, 30000, 30000), "")).status).toBe(400);
  });

  it("TC25.4 thêm người mới → có khoản mới Chưa trả", async () => {
    const d = await registerUser("QuanLy D", { roomCode: room.joinCode });
    const p = billPayload(payer.id, [payer.id, b.id, c.id, d.id], [item("Trà", 120000)], { title: "Sửa 25" });
    expect((await revise(admin, p, "Quên thêm D")).status).toBe(200);
    expect(await share(bill.id, d.id)).toMatchObject({ amount: 30000, status: "PENDING" });
  });

  it("TC25.5 thành viên thường → 403; TC25.6 hoá đơn nháp → 400", async () => {
    expect((await revise(payer.client, base())).status).toBe(403);
    const draft = (await payer.client.post("/bills", { roomId: room.id })).data.id;
    expect((await admin.post(`/bills/${draft}/revise`, { payload: base(), reason: "Thử nháp" })).status).toBe(400);
  });
});

describe("UC25b Sửa hoá đơn: giữ tiền đã chuyển, giữ người đã rời phòng", () => {
  const revise = (billId: number, payload: object, reason = "Sửa thử") => admin.post(`/bills/${billId}/revise`, { payload, reason });
  const view = async (billId: number) => (await admin.get(`/bills/${billId}`)).data;

  it("TC25.7 bỏ người đang chờ duyệt → khoản còn (0đ, chờ duyệt), được báo; duyệt xong → hoàn lại đúng số đã chuyển; lần sửa sau không tick lại", async () => {
    const x = await registerUser("ChoDuyetX", { roomCode: room.joinCode });
    const bill = await createSentBill(payer.client, room.id, billPayload(payer.id, [payer.id, x.id, c.id], [item("Trà", 90000)], { title: "Sửa 25.7" }));
    await claim(x, shareOf(bill, x.id).id, 30000);
    expect((await revise(bill.id, billPayload(payer.id, [payer.id, c.id], [item("Trà", 90000)], { title: "Sửa 25.7" }), "X không uống")).status).toBe(200);
    const after = await view(bill.id);
    expect(shareOf(after, x.id)).toMatchObject({ amount: 0, status: "CLAIMED", claimAmount: 30000 });
    expect(after.participantIds).not.toContain(x.id);
    expect(after.people.map((p: { id: number }) => p.id)).toContain(x.id);
    expect((await x.client.get("/notifications")).data.items.some((n: { message: string }) => n.message.includes("đang chờ duyệt"))).toBe(true);
    expect((await payer.client.post(`/shares/${shareOf(after, x.id).id}/confirm`)).status).toBe(200);
    expect(shareOf(await view(bill.id), x.id)).toMatchObject({ amount: 0, paidAmount: 30000, outstanding: -30000, status: "REFUND" });
  });

  it("TC25.8 người đã rời phòng / bị khoá vẫn giữ được khi sửa (không mất nợ); thêm người MỚI ngoài phòng → 400 nêu tên", async () => {
    const roi = await registerUser("RoiPhong", { roomCode: room.joinCode });
    const khoa = await registerUser("BiKhoa25", { roomCode: room.joinCode });
    const p = () => billPayload(payer.id, [payer.id, roi.id, khoa.id], [item("Trà", 90000)], { title: "Sửa 25.8" });
    const bill = await createSentBill(payer.client, room.id, p());
    const ids = (await admin.get("/rooms")).data.find((r: { id: number }) => r.id === room.id).members.map((m: { id: number }) => m.id);
    expect((await admin.put(`/admin/rooms/${room.id}/members`, { memberIds: ids.filter((id: number) => id !== roi.id) })).status).toBe(200);
    await admin.patch(`/admin/users/${khoa.id}`, { active: false });

    const people = (await view(bill.id)).people;
    expect(people.find((x: { id: number }) => x.id === roi.id)).toMatchObject({ left: true });
    expect(people.find((x: { id: number }) => x.id === khoa.id)).toMatchObject({ left: true });
    const r = await revise(bill.id, billPayload(payer.id, [payer.id, roi.id, khoa.id], [item("Trà", 120000)], { title: "Sửa 25.8" }), "Thêm 1 ly");
    expect(r.status).toBe(200);
    const after = await view(bill.id);
    expect([shareOf(after, roi.id).amount, shareOf(after, khoa.id).amount]).toEqual([40000, 40000]);

    const moi = await registerUser("NgoaiPhong25");
    const bad = await revise(bill.id, billPayload(payer.id, [payer.id, roi.id, khoa.id, moi.id], [item("Trà", 120000)], { title: "Sửa 25.8" }));
    expect(bad.status).toBe(400);
    expect(bad.error?.message).toContain("NgoaiPhong25 không ở phòng này");
    await admin.patch(`/admin/users/${khoa.id}`, { active: true });
  });

  it("TC25.9 bỏ người đã trả → giữ khoản để hoàn, KHÔNG tự tick lại ở lần sửa sau", async () => {
    const y = await registerUser("DaTraY", { roomCode: room.joinCode });
    const bill = await createSentBill(payer.client, room.id, billPayload(payer.id, [payer.id, y.id, c.id], [item("Trà", 90000)], { title: "Sửa 25.9" }));
    await claim(y, shareOf(bill, y.id).id, 30000);
    await payer.client.post(`/shares/${shareOf(bill, y.id).id}/confirm`);
    await revise(bill.id, billPayload(payer.id, [payer.id, c.id], [item("Trà", 90000)], { title: "Sửa 25.9" }), "Y không uống");
    const after = await view(bill.id);
    expect(shareOf(after, y.id)).toMatchObject({ amount: 0, status: "REFUND" });
    expect(after.participantIds.sort()).toEqual([payer.id, c.id].sort());
  });
});

describe("UC26 Xoá hoá đơn đã gửi", () => {
  it("TC26.3 đã có người trả / đang báo chuyển → không xoá được (409 nêu tên); TC26.4 chưa ai trả → xoá được, người nợ được báo", async () => {
    const paid = await createSentBill(payer.client, room.id, billPayload(payer.id, [payer.id, b.id, c.id], [item("Trà", 60000)], { title: "Xoá 26.3" }));
    await claim(b, shareOf(paid, b.id).id, 20000);
    const r = await admin.del(`/bills/${paid.id}`);
    expect(r.status).toBe(409);
    expect(r.error?.code).toBe("BILL_HAS_PAYMENTS");
    expect(r.error?.message).toContain("QuanLy B");
    expect((await payer.client.get(`/bills/${paid.id}`)).status).toBe(200);

    const unpaid = await createSentBill(payer.client, room.id, billPayload(payer.id, [payer.id, c.id], [item("Trà", 40000)], { title: "Xoá 26.4" }));
    expect((await admin.del(`/bills/${unpaid.id}`)).status).toBe(200);
    expect((await c.client.get("/notifications")).data.items.some((n: { message: string }) => n.message.includes('đã xoá hoá đơn "Xoá 26.4"'))).toBe(true);
  });

  it("TC26.1 thành viên thường xoá → 403; TC26.2 admin xoá → hoá đơn và ảnh bị xoá", async () => {
    await useAiKeys(admin, [OK_KEY]);
    const r = await scan(payer.client, room.id, [await pngImage()]);
    const id = r.done.billId;
    await payer.client.post(`/bills/${id}/send`, billPayload(payer.id, [payer.id, b.id], [item("Trà", 40000)]));
    expect((await payer.client.del(`/bills/${id}`)).status).toBe(403);
    expect((await admin.del(`/bills/${id}`)).status).toBe(200);
    expect((await payer.client.get(`/bills/${id}`)).status).toBe(404);
    expect((await admin.fetchRaw(`/bills/${id}/images/0`)).status).toBe(404);
  });
});

describe("UC29 Admin quản lý thành viên", () => {
  it("TC29.1 khoá → phiên đang mở bị đăng xuất, không đăng nhập được; TC29.2 mở khoá → đăng nhập lại được", async () => {
    const u = await registerUser("BiKhoa29");
    expect((await admin.patch(`/admin/users/${u.id}`, { active: false })).status).toBe(200);
    expect((await u.client.get("/auth/me")).status).toBe(401);
    expect((await new Client().login(u.phone, u.password)).status).toBe(403);
    await admin.patch(`/admin/users/${u.id}`, { active: true });
    expect((await new Client().login(u.phone, u.password)).status).toBe(200);
  });

  it("TC29.3 cho làm admin / bỏ admin → quyền đổi theo", async () => {
    const u = await registerUser("LenAdmin");
    await admin.patch(`/admin/users/${u.id}`, { role: "ADMIN" });
    expect((await u.client.get("/admin/users")).status).toBe(200);
    await admin.patch(`/admin/users/${u.id}`, { role: "MEMBER" });
    expect((await u.client.get("/admin/users")).status).toBe(403);
  });

  it("TC29.7 cho thành viên đang ở phòng làm admin → tự rút khỏi phòng; lưu danh sách thành viên phòng vẫn được", async () => {
    const u = await registerUser("LenAdminPhong", { roomCode: room.joinCode });
    await admin.patch(`/admin/users/${u.id}`, { role: "ADMIN" });
    const members = (await admin.get("/rooms")).data.find((r: { id: number }) => r.id === room.id).members;
    expect(members.some((m: { id: number }) => m.id === u.id)).toBe(false);
    const ids = members.filter((m: { isAdmin: boolean }) => !m.isAdmin).map((m: { id: number }) => m.id);
    expect((await admin.put(`/admin/rooms/${room.id}/members`, { memberIds: ids })).status).toBe(200);
    await admin.patch(`/admin/users/${u.id}`, { role: "MEMBER" });
  });

  it("TC29.8 người bị khoá (ẩn khỏi danh sách chọn) không bị đẩy khỏi phòng khi admin lưu danh sách thành viên", async () => {
    const u = await registerUser("KhoaGiuPhong", { roomCode: room.joinCode });
    await admin.patch(`/admin/users/${u.id}`, { active: false });
    const visible = (await admin.get("/rooms")).data.find((r: { id: number }) => r.id === room.id).members.map((m: { id: number }) => m.id);
    expect(visible).not.toContain(u.id);
    expect((await admin.put(`/admin/rooms/${room.id}/members`, { memberIds: visible })).status).toBe(200);
    expect(await db.roomMember.count({ where: { roomId: room.id, userId: u.id } })).toBe(1);
    await admin.patch(`/admin/users/${u.id}`, { active: true });
    expect((await u.client.login(u.phone, u.password)).status).toBe(200);
    expect((await u.client.get("/rooms")).data[0]?.id).toBe(room.id);
  });

  it("TC29.4 tự khoá / tự bỏ admin chính mình → 400", async () => {
    expect((await admin.patch(`/admin/users/${adminId}`, { active: false })).status).toBe(400);
    expect((await admin.patch(`/admin/users/${adminId}`, { role: "MEMBER" })).status).toBe(400);
  });

  it("TC29.5 đặt lại mật khẩu → mật khẩu tạm dùng được, phiên cũ mất, phải đổi mật khẩu trước khi dùng tiếp", async () => {
    const u = await registerUser("QuenMK", { roomCode: room.joinCode });
    expect((await admin.post(`/admin/users/${u.id}/reset-password`, { password: "tam123456" })).status).toBe(200);
    expect((await u.client.get("/auth/me")).status).toBe(401);
    const fresh = new Client();
    expect((await fresh.login(u.phone, "tam123456")).status).toBe(200);
    const blocked = await fresh.get("/rooms");
    expect(blocked.status).toBe(403);
    expect(blocked.error?.code).toBe("MUST_CHANGE_PASSWORD");
    expect((await fresh.post("/auth/change-password", { currentPassword: "tam123456", newPassword: "moi-hoan-toan" })).status).toBe(200);
    expect((await fresh.get("/rooms")).status).toBe(200);
  });

  it("TC29.6 thành viên thường gọi API admin → 403", async () => {
    for (const path of ["/admin/users", "/admin/disputes", "/admin/ai/keys", "/admin/ai/settings"]) {
      expect((await b.client.get(path)).status).toBe(403);
    }
  });
});

describe("UC30 Cài đặt AI", () => {
  let ids: number[];
  it("TC30.1 thêm key → key được che, không trả lại key gốc", async () => {
    ids = await useAiKeys(admin, [
      { label: "Hết lượt", apiKey: "AIzaSyQUOTA_key_for_e2e_00000001" },
      { label: "Tốt", apiKey: "AIzaSyTEST_good_key_for_e2e_0002" },
    ]);
    const list = await admin.get("/admin/ai/keys");
    expect(list.data.map((k: { last4: string }) => k.last4)).toEqual(["0001", "0002"]);
    expect(JSON.stringify(list.data)).not.toContain("AIzaSy");
  });

  it("TC30.2 key quá ngắn / có ký tự lạ → 400", async () => {
    expect((await admin.post("/admin/ai/keys", { label: "Ngắn", apiKey: "abc" })).status).toBe(400);
    expect((await admin.post("/admin/ai/keys", { label: "Lạ", apiKey: "AIzaSy key có dấu cách!!!!!!" })).status).toBe(400);
  });

  it("TC30.3 kiểm tra key tốt → dùng được; TC30.4 key sai → báo không hợp lệ, key tạm nghỉ", async () => {
    expect((await admin.post(`/admin/ai/keys/${ids[1]}/test`)).data.ok).toBe(true);
    const bad = (await admin.post("/admin/ai/keys", { label: "Sai", apiKey: "AIzaSyINVALID_key_for_e2e_00003" })).data.id;
    const r = await admin.post(`/admin/ai/keys/${bad}/test`);
    expect(r.data).toMatchObject({ ok: false });
    expect(r.data.message).toContain("không hợp lệ");
    const view = (await admin.get("/admin/ai/keys")).data.find((k: { id: number }) => k.id === bad);
    expect(view.status).toBe("PAUSED");
    await admin.del(`/admin/ai/keys/${bad}`);
  });

  it("TC30.5 key đầu hết lượt khi quét → tự nghỉ, dùng key kế tiếp, quét vẫn thành công", async () => {
    await setGemini();
    const r = await scan(payer.client, room.id, [await pngImage()]);
    expect(r.done.scanError).toBeNull();
    const calls = await geminiCalls();
    expect(calls[0]).toContain("QUOTA");
    expect(calls.at(-1)).toContain("TEST_good");
    const quota = (await admin.get("/admin/ai/keys")).data.find((k: { id: number }) => k.id === ids[0]);
    expect(quota.status).toBe("PAUSED");
  });

  it("TC30.6 sắp xếp thứ tự key → thứ tự mới được lưu", async () => {
    expect((await admin.put("/admin/ai/keys/reorder", { ids: [ids[1], ids[0]] })).status).toBe(200);
    expect((await admin.get("/admin/ai/keys")).data.map((k: { id: number }) => k.id)).toEqual([ids[1], ids[0]]);
  });

  it("TC30.7 đổi model hợp lệ → lưu; sai định dạng → 400", async () => {
    const before = (await admin.get("/admin/ai/settings")).data.model;
    expect((await admin.put("/admin/ai/settings", { model: "gemini-test-1.0" })).status).toBe(200);
    expect((await admin.get("/admin/ai/settings")).data.model).toBe("gemini-test-1.0");
    expect((await admin.put("/admin/ai/settings", { model: "Bad Model!" })).status).toBe(400);
    await admin.put("/admin/ai/settings", { model: before });
  });

  it("TC30.8 xoá key → không còn trong danh sách; TC30.9 không còn key → quét báo chưa có key nhưng vẫn tạo nháp", async () => {
    for (const id of ids) expect((await admin.del(`/admin/ai/keys/${id}`)).status).toBe(200);
    expect((await admin.get("/admin/ai/keys")).data).toEqual([]);
    const r = await scan(payer.client, room.id, [await pngImage()]);
    expect(r.done.billId).toBeGreaterThan(0);
    expect(r.done.scanError).toContain("Chưa có key AI");
  });
});

describe("UC30b OpenRouter dự phòng", () => {
  const DEFAULT_OR_MODEL = "nvidia/nemotron-3.5-super-vl:free";
  beforeAll(async () => {
    // Database test có thể còn model của lần chạy trước → đặt về model mặc định
    await admin.put("/admin/ai/settings", { openrouterModel: DEFAULT_OR_MODEL });
  });
  const orKey = (label: string, marker: string) => ({ label, apiKey: `sk-or-v1-${marker}_openrouter_e2e_0009`, provider: "OPENROUTER" as const });
  const keyView = async (id: number) => (await admin.get("/admin/ai/keys")).data.find((k: { id: number }) => k.id === id);

  it("TC30.10 thêm key OpenRouter → xếp sau key Gemini dù thêm trước, key được che; dán nhầm loại → 400", async () => {
    const [or, gm] = await useAiKeys(admin, [OR_KEY, OK_KEY]);
    const list = (await admin.get("/admin/ai/keys")).data;
    expect(list.map((k: { id: number; provider: string }) => [k.id, k.provider])).toEqual([[gm, "GEMINI"], [or, "OPENROUTER"]]);
    expect(JSON.stringify(list)).not.toContain("sk-or-v1-TEST");
    const wrongType = await admin.post("/admin/ai/keys", { label: "Nhầm", apiKey: OR_KEY.apiKey, provider: "GEMINI" });
    expect(wrongType.status).toBe(400);
    expect(wrongType.error?.message).toContain("chọn loại OpenRouter");
    expect((await admin.post("/admin/ai/keys", { label: "Nhầm 2", apiKey: OK_KEY.apiKey, provider: "OPENROUTER" })).status).toBe(400);
    expect((await admin.post("/admin/ai/keys", { label: "Lạ", apiKey: OR_KEY.apiKey, provider: "CHATGPT" })).status).toBe(400);
  });

  it("TC30.11 kiểm tra key OpenRouter: tốt / sai / tài khoản chưa cho dùng model miễn phí", async () => {
    const [good, bad, policy] = await useAiKeys(admin, [OR_KEY, orKey("Sai", "INVALID"), orKey("Chưa bật", "POLICY")]);
    const ok = (await admin.post(`/admin/ai/keys/${good}/test`)).data;
    expect(ok).toMatchObject({ ok: true });
    expect(ok.message).toContain(`OpenRouter dùng được với model ${DEFAULT_OR_MODEL}`);
    expect((await admin.post(`/admin/ai/keys/${bad}/test`)).data.message).toContain("không hợp lệ");
    expect((await keyView(bad)).status).toBe("PAUSED");
    expect((await admin.post(`/admin/ai/keys/${policy}/test`)).data.message).toContain("openrouter.ai/settings/privacy");
  });

  it("TC30.12 mọi key Gemini hết lượt → quét đơn chuyển sang OpenRouter, đọc đủ món (gỡ được ```json)", async () => {
    await useAiKeys(admin, [OR_KEY, { label: "Gemini hết lượt", apiKey: "AIzaSyQUOTA_key_for_e2e_00000009" }]);
    await setGemini();
    const r = await scan(payer.client, room.id, [await pngImage()]);
    expect(r.done.scanError).toBeNull();
    const draft = (await payer.client.get(`/bills/${r.done.billId}`)).data;
    expect(draft.items.map((i: { name: string }) => i.name)).toEqual(["Trà sữa ô long", "Bánh tart trứng"]);
    expect(r.events.some((e: { type: string }) => e.type === "progress")).toBe(true);
    const calls = await geminiCalls();
    expect(calls[0]).toContain("QUOTA");
    expect(calls.at(-1)).toContain("sk-or-v1-TEST_good");
    expect(await lastOpenRouterCall()).toEqual({ model: DEFAULT_OR_MODEL, images: 1, stream: true });
  });

  it("TC30.13 key Gemini sai → hoá đơn xe đọc bằng OpenRouter", async () => {
    await useAiKeys(admin, [{ label: "Gemini sai", apiKey: "AIzaSyINVALID_key_for_e2e_00009" }, OR_KEY]);
    const draft = (await payer.client.post("/bills", { roomId: room.id })).data.id;
    const r = await payer.client.post(`/bills/${draft}/rides`, form({}, { image: await pngImage("GrabCar") }));
    expect(r.data).toMatchObject({ name: "GrabCar tới Phê La", amount: 60000, error: null });
    expect((await lastOpenRouterCall())?.stream).toBe(false);
  });

  it("TC30.14 OpenRouter hết lượt trong ngày → key nghỉ tới 0h UTC (7:00 sáng), hết key thì báo nhập tay", async () => {
    const [quota] = await useAiKeys(admin, [orKey("OR hết lượt", "QUOTA")]);
    const r = await scan(payer.client, room.id, [await pngImage()]);
    expect(r.done.billId).toBeGreaterThan(0);
    expect(r.done.scanError).toContain("Hết lượt miễn phí trong ngày của OpenRouter");
    const view = await keyView(quota);
    expect(view.status).toBe("PAUSED");
    expect(view.exhaustedUntil).toMatch(/T00:00:00\.000Z$/);
  });

  it("TC30.15 model OpenRouter không đọc được ảnh → báo đổi model, key không bị nghỉ; đổi model sai định dạng → 400", async () => {
    const [or] = await useAiKeys(admin, [OR_KEY]);
    const before = (await admin.get("/admin/ai/settings")).data;
    expect((await admin.put("/admin/ai/settings", { openrouterModel: "meta/text-only:free" })).status).toBe(200);
    expect((await admin.get("/admin/ai/settings")).data).toEqual({ model: before.model, openrouterModel: "meta/text-only:free" });
    expect((await admin.post(`/admin/ai/keys/${or}/test`)).data.message).toContain("không đọc được ảnh");
    const r = await scan(payer.client, room.id, [await pngImage()]);
    expect(r.done.scanError).toContain("đổi model trong Cài đặt AI");
    expect((await keyView(or)).status).toBe("READY");
    expect((await admin.put("/admin/ai/settings", { openrouterModel: "Gemma 4 miễn phí" })).status).toBe(400);
    expect((await admin.put("/admin/ai/settings", {})).status).toBe(400);
    await admin.put("/admin/ai/settings", { openrouterModel: DEFAULT_OR_MODEL });
  });

  it("TC30.16 model Gemini quá tải (503) → không ghi lỗi lên key, bỏ qua các key Gemini còn lại, sang OpenRouter", async () => {
    const [busy1, busy2] = await useAiKeys(admin, [
      { label: "Gemini 1", apiKey: "AIzaSyBUSY_key_for_e2e_000000001" },
      { label: "Gemini 2", apiKey: "AIzaSyBUSY_key_for_e2e_000000002" },
      OR_KEY,
    ]);
    await setGemini();
    const r = await scan(payer.client, room.id, [await pngImage()]);
    expect(r.done.scanError).toBeNull();
    const calls = await geminiCalls();
    expect(calls.filter((k) => k.includes("BUSY"))).toHaveLength(1);
    expect(calls.at(-1)).toContain("sk-or-v1-TEST_good");
    for (const id of [busy1, busy2]) expect(await keyView(id)).toMatchObject({ status: "READY", lastError: null });
  });

  it.skipIf(!process.env.AI_FIRST_TOKEN_TIMEOUT_MS)(
    "TC30.18 Gemini chậm (quá hạn chờ chữ đầu tiên) → bỏ, sang OpenRouter ngay; key Gemini không bị ghi lỗi; hoá đơn xe cũng vậy",
    async () => {
      const [slow] = await useAiKeys(admin, [{ label: "Gemini chậm", apiKey: "AIzaSySLOW_key_for_e2e_000000001" }, OR_KEY]);
      await setGemini();
      const t0 = Date.now();
      const r = await scan(payer.client, room.id, [await pngImage()]);
      expect(r.done.scanError).toBeNull();
      expect(Date.now() - t0).toBeLessThan(5000);
      expect((await geminiCalls()).at(-1)).toContain("sk-or-v1-TEST_good");
      expect(await keyView(slow)).toMatchObject({ status: "READY", lastError: null });
      const draft = (await payer.client.post("/bills", { roomId: room.id })).data.id;
      const ride = await payer.client.post(`/bills/${draft}/rides`, form({}, { image: await pngImage("GrabCar") }));
      expect(ride.data).toMatchObject({ name: "GrabCar tới Phê La", amount: 60000, error: null });
    },
  );

  it("TC30.17 model Gemini quá tải, không có key OpenRouter → báo quá tải (không phải lỗi key), vẫn tạo nháp", async () => {
    await useAiKeys(admin, [{ label: "Gemini 1", apiKey: "AIzaSyBUSY_key_for_e2e_000000001" }]);
    const r = await scan(payer.client, room.id, [await pngImage()]);
    expect(r.done.billId).toBeGreaterThan(0);
    expect(r.done.scanError).toContain("quá tải bên Google (không phải lỗi key)");
  });
});

describe("UC31 Lịch sử", () => {
  it("TC31.1 có hoạt động theo ngày, lọc được theo người", async () => {
    const all = await admin.get("/history");
    expect(all.status).toBe(200);
    expect(all.data.entries.length).toBeGreaterThan(0);
    expect((await admin.get(`/history?userId=${b.id}`)).status).toBe(200);
    expect((await admin.get("/history?kind=sai")).status).toBe(400);
  });
});

describe("UC33 Bảo mật chung", () => {
  it("TC33.1 gọi API khi chưa đăng nhập → 401", async () => {
    const guest = new Client();
    for (const path of ["/auth/me", "/rooms", "/bills", "/payments/summary", "/notifications", "/people"]) {
      expect((await guest.get(path)).status).toBe(401);
    }
  });

  it("TC33.2 POST từ trang web khác (Origin lạ) → 403", async () => {
    const r = await b.client.request("POST", "/notifications/read", {}, { Origin: "https://trang-la.example" });
    expect(r.status).toBe(403);
  });

  it("TC33.3 người ngoài phòng xem hoá đơn đã gửi → 404; TC33.4 xem ảnh hoá đơn → 404", async () => {
    await useAiKeys(admin, [OK_KEY]);
    const r = await scan(payer.client, room.id, [await pngImage()]);
    await payer.client.post(`/bills/${r.done.billId}/send`, billPayload(payer.id, [payer.id, b.id], [item("Trà", 40000)]));
    const outsider = await registerUser("NguoiNgoai33");
    expect((await outsider.client.get(`/bills/${r.done.billId}`)).status).toBe(404);
    expect((await outsider.client.fetchRaw(`/bills/${r.done.billId}/images/0`)).status).toBe(404);
    expect((await b.client.fetchRaw(`/bills/${r.done.billId}/images/0`)).status).toBe(200);
  });
});
