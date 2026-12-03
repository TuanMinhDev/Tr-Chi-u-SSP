import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MAX_BILL_IMAGES } from "@/lib/constants";
import {
  adminClient,
  billPayload,
  Client,
  createSentBill,
  db,
  item,
  mainRoom,
  OK_KEY,
  pngImage,
  registerUser,
  scan,
  setGemini,
  shareOf,
  useAiKeys,
  type NewUser,
} from "./support/client";

let admin: Client;
let room: Awaited<ReturnType<typeof mainRoom>>;
let adminId: number;
let a: NewUser;
let b: NewUser;
let c: NewUser;
let outsider: NewUser;
let outsiderInRoom: NewUser;
/** Tên riêng cho mỗi lần chạy: database test giữ người của lần trước, trùng hẳn tên thì app (đúng) không tự ghép */
const tag = Math.random().toString(36).replace(/[^a-z]/g, "").slice(0, 4) || "zz";
beforeAll(async () => {
  admin = await adminClient();
  room = await mainRoom(admin);
  adminId = (await admin.get("/auth/me")).data.id;
  a = await registerUser(`Anh ${tag}`, { roomCode: room.joinCode, fullName: `Lê Văn Anh ${tag}`, gender: "MALE" });
  b = await registerUser(`Bình ${tag}`, { roomCode: room.joinCode, fullName: `Phạm Thị Bình ${tag}` });
  c = await registerUser(`Cường ${tag}`, { roomCode: room.joinCode, fullName: `Trịnh Cường ${tag}`, gender: "MALE" });
  outsider = await registerUser("NgoaiCuoc");
  outsiderInRoom = await registerUser(`Dũng ${tag}`, { roomCode: room.joinCode, fullName: `Đỗ Dũng ${tag}`, gender: "MALE" });
  await useAiKeys(admin, [OK_KEY]);
  await setGemini();
});
afterAll(() => setGemini());

describe("UC13 Tạo hoá đơn", () => {
  it("TC13.1 nhập tay → nháp, người tạo là người trả quán và có trong danh sách tham gia", async () => {
    const r = await a.client.post("/bills", { roomId: room.id });
    expect(r.status).toBe(201);
    const bill = (await a.client.get(`/bills/${r.data.id}`)).data;
    expect(bill.status).toBe("DRAFT");
    expect(bill.payer.id).toBe(a.id);
    expect(bill.participantIds).toContain(a.id);
  });

  it("TC13.2 quét đơn thường → tiến độ rồi done; nháp có tên quán, ngày, tổng, món", async () => {
    const r = await scan(a.client, room.id, [await pngImage()]);
    expect(r.status).toBe(200);
    expect(r.events[0].type).toBe("start");
    expect(r.events.some((e) => e.type === "progress")).toBe(true);
    expect(r.done.scanError).toBeNull();
    const bill = (await a.client.get(`/bills/${r.done.billId}`)).data;
    expect(bill).toMatchObject({ title: "Phê La – GrabFood", billDate: "2026-11-27", printedTotal: 120000, imageCount: 1 });
    expect(bill.items.map((i: { name: string }) => i.name)).toEqual(["Trà sữa ô long", "Bánh tart trứng"]);
  });

  it("TC13.3 quét đơn hàng nhóm Grab → mỗi người một dòng, tên trên Grab tự ghép với thành viên (kể cả tên Anh)", async () => {
    await setGemini({
      bill: {
        itemCount: 2,
        isGroupOrder: true,
        storeName: "Đơn nhóm của Anh",
        billDate: "2026-11-27",
        total: 90000,
        items: [
          { person: `Anh Lê ${tag}`, name: "", quantity: 1, unitPrice: 50000, amount: 50000, portions: 1 },
          // Giá gạch 54.000 → giá nhỏ 49.400; Grab chia sẵn (gồm ship + ưu đãi) 40.000
          { person: `Bình ${tag} (Trưởng nhóm)`, name: "Trà đào", quantity: 1, listPrice: 54000, salePrice: 49400, unitPrice: 40000, amount: 40000, portions: 1 },
        ],
        extras: [],
      },
    });
    const r = await scan(a.client, room.id, [await pngImage(), await pngImage("ảnh 2")]);
    expect(r.done.isGroupOrder).toBe(true);
    expect(r.done.items.map((i: { member: string }) => i.member)).toEqual([`Anh ${tag}`, `Bình ${tag}`]);
    const bill = (await a.client.get(`/bills/${r.done.billId}`)).data;
    expect(bill.imageCount).toBe(2);
    expect(bill.items.map((i: { eaters: { userId: number }[] }) => i.eaters[0]?.userId)).toEqual([a.id, b.id]);
    expect(bill.items.map((i: { personName: string; listPrice: number; salePrice: number; amount: number }) => [i.personName, i.listPrice, i.salePrice, i.amount])).toEqual([
      [`Anh Lê ${tag}`, 0, 0, 50000],
      [`Bình ${tag}`, 54000, 49400, 40000],
    ]);
    expect(bill.participantIds).toEqual(expect.arrayContaining([a.id, b.id]));
    await setGemini();
  });

  it("TC13.3b thẻ “Bạn” trên đơn nhóm Grab là chính người chụp đơn", async () => {
    await setGemini({
      bill: {
        itemCount: 1,
        isGroupOrder: true,
        storeName: "Đơn nhóm của Bình",
        billDate: "2026-11-27",
        total: 45000,
        items: [{ person: "Bạn", name: "Trà vải", quantity: 1, unitPrice: 45000, amount: 45000, portions: 1 }],
        extras: [],
      },
    });
    const r = await scan(b.client, room.id, [await pngImage()]);
    const bill = (await b.client.get(`/bills/${r.done.billId}`)).data;
    expect(bill.items[0].eaters.map((e: { userId: number }) => e.userId)).toEqual([b.id]);
    await setGemini();
  });

  it("TC13.4 AI lỗi / không có key → vẫn tạo nháp kèm thông báo để nhập tay", async () => {
    await useAiKeys(admin, []);
    const r = await scan(a.client, room.id, [await pngImage()]);
    expect(r.done.billId).toBeGreaterThan(0);
    expect(r.done.scanError).toContain("Chưa có key AI");
    await useAiKeys(admin, [OK_KEY]);
  });

  it("TC13.5 đủ 6 ảnh → nhận; quá 6 ảnh hoặc không có ảnh → 400", async () => {
    const img = await pngImage();
    expect((await scan(a.client, room.id, Array(MAX_BILL_IMAGES).fill(img))).done.billId).toBeGreaterThan(0);
    expect((await scan(a.client, room.id, Array(MAX_BILL_IMAGES + 1).fill(img))).status).toBe(400);
    expect((await scan(a.client, room.id, [])).status).toBe(400);
  });

  it("TC13.6 người chưa ở phòng tạo hoá đơn → 404", async () => {
    expect((await outsider.client.post("/bills", { roomId: room.id })).status).toBe(404);
    expect((await scan(outsider.client, room.id, [await pngImage()])).status).toBe(404);
  });
});

describe("UC14 Chia tiền", () => {
  it("TC14.1 chia đều: đúng đến từng đồng (không làm tròn), người trả quán gánh đồng lẻ", async () => {
    const bill = await createSentBill(a.client, room.id, billPayload(a.id, [a.id, b.id, c.id], [item("Trà", 100000)]));
    expect(shareOf(bill, b.id).amount).toBe(33333);
    expect(shareOf(bill, c.id).amount).toBe(33333);
    expect(shareOf(bill, a.id).amount).toBe(33334);
  });

  it("TC14.1c chia đều 200.000đ cho 3 → người nợ 66.666đ, người trả quán gánh đồng lẻ; người trả không chia → thu đủ đúng 200.000đ", async () => {
    const withPayer = await createSentBill(a.client, room.id, billPayload(a.id, [a.id, b.id, c.id], [item("Trà", 200000)]));
    expect([shareOf(withPayer, b.id).amount, shareOf(withPayer, c.id).amount, shareOf(withPayer, a.id).amount]).toEqual([66666, 66666, 66668]);
    const noPayer = await createSentBill(a.client, room.id, billPayload(a.id, [b.id, c.id, outsiderInRoom.id], [item("Trà", 200000)]));
    const amounts = [b.id, c.id, outsiderInRoom.id].map((id) => shareOf(noPayer, id).amount);
    expect(amounts.reduce((t, x) => t + x, 0)).toBe(200000);
    expect(amounts.sort()).toEqual([66666, 66667, 66667]);
  });

  it("TC14.1d chia đều, một người trả hộ bạn (2 phần) → 3 người chia 4 phần; nháp giữ số phần", async () => {
    const payload = billPayload(a.id, [a.id, b.id, c.id], [item("Trà", 100000)], { participantParts: [{ userId: b.id, parts: 2 }] });
    const draft = (await a.client.post("/bills", { roomId: room.id })).data.id;
    expect((await a.client.put(`/bills/${draft}`, payload)).status).toBe(200);
    expect((await a.client.get(`/bills/${draft}`)).data.participantParts).toEqual([{ userId: b.id, parts: 2 }]);
    const sent = (await a.client.post(`/bills/${draft}/send`, payload)).data;
    expect([shareOf(sent, b.id), shareOf(sent, c.id), shareOf(sent, a.id)].map((s) => [s.amount, s.parts])).toEqual([
      [50000, 2],
      [25000, 1],
      [25000, 1],
    ]);
    const mine = (await b.client.get(`/bills/${draft}`)).data.myShare;
    expect(new URL(mine.qrUrl).searchParams.get("amount")).toBe("50000");
  });

  it("TC14.1e số phần chỉ tính khi chia đều; số phần 0 hoặc quá 99 → 400", async () => {
    const parts = { participantParts: [{ userId: b.id, parts: 2 }] };
    const byItems = await createSentBill(a.client, room.id, billPayload(a.id, [a.id, b.id], [item("Trà", 60000)], { ...parts, splitMode: "ITEMS" }));
    expect(shareOf(byItems, b.id).amount).toBe(30000);
    const draft = (await a.client.post("/bills", { roomId: room.id })).data.id;
    for (const bad of [0, 100]) {
      const r = await a.client.put(`/bills/${draft}`, billPayload(a.id, [a.id, b.id], [item("Trà", 60000)], { participantParts: [{ userId: b.id, parts: bad }] }));
      expect(r.status).toBe(400);
    }
  });

  it("TC14.1f admin sửa hoá đơn đã gửi: tăng số phần → tiền tính lại, người bị đổi được báo", async () => {
    const bill = await createSentBill(a.client, room.id, billPayload(a.id, [a.id, b.id, c.id], [item("Trà", 90000)], { title: `Phần ${tag}` }));
    expect(shareOf(bill, c.id).amount).toBe(30000);
    const payload = billPayload(a.id, [a.id, b.id, c.id], [item("Trà", 90000)], { title: `Phần ${tag}`, participantParts: [{ userId: c.id, parts: 4 }] });
    const r = await admin.post(`/bills/${bill.id}/revise`, { payload, reason: "Cường trả hộ 3 bạn" });
    expect(r.status).toBe(200);
    expect([shareOf(r.data, c.id), shareOf(r.data, b.id), shareOf(r.data, a.id)].map((s) => [s.amount, s.parts])).toEqual([
      [60000, 4],
      [15000, 1],
      [15000, 1],
    ]);
    const notes = (await c.client.get("/notifications")).data.items.map((n: { message: string }) => n.message);
    expect(notes.some((m: string) => m.includes(`Admin sửa "Phần ${tag}"`))).toBe(true);
  });

  it("TC14.1b đơn Grab nhóm: mỗi người trả đúng số trên đơn, mã QR đúng số đó", async () => {
    const grab = (who: NewUser, amount: number) => item(`Phần của ${who.displayName}`, amount, [{ userId: who.id, portions: 1 }]);
    const bill = await createSentBill(a.client, room.id, billPayload(a.id, [a.id, b.id, c.id], [grab(b, 56589), grab(c, 27271)], { splitMode: "ITEMS" }));
    expect(shareOf(bill, b.id).amount).toBe(56589);
    expect(shareOf(bill, c.id).amount).toBe(27271);
    expect(shareOf(bill, a.id).amount).toBe(0);
    const mine = (await b.client.get(`/bills/${bill.id}`)).data.myShare;
    expect(mine.outstanding).toBe(56589);
    expect(new URL(mine.qrUrl).searchParams.get("amount")).toBe("56589");
  });

  it("TC14.2 chia theo món + combo theo số phần", async () => {
    const combo = item("Combo 3 bánh tart", 66000, [{ userId: a.id, portions: 1 }, { userId: b.id, portions: 2 }], 1, 3);
    const bill = await createSentBill(a.client, room.id, billPayload(a.id, [a.id, b.id], [combo], { splitMode: "ITEMS" }));
    expect(shareOf(bill, b.id).amount).toBe(44000);
    expect(shareOf(bill, a.id).amount).toBe(22000);
  });

  it("TC14.3 món chưa ai chọn → chia đều cả nhóm", async () => {
    const bill = await createSentBill(
      a.client,
      room.id,
      billPayload(a.id, [a.id, b.id], [item("Trà đào", 40000, [{ userId: b.id, portions: 1 }]), item("Hướng dương", 20000)], { splitMode: "ITEMS" }),
    );
    expect(shareOf(bill, b.id).amount).toBe(50000);
    expect(shareOf(bill, a.id).amount).toBe(10000);
  });

  it("TC14.4 người tham gia không thuộc phòng → 400", async () => {
    const draft = (await a.client.post("/bills", { roomId: room.id })).data.id;
    expect((await a.client.put(`/bills/${draft}`, billPayload(a.id, [a.id, outsider.id], [item("Trà", 30000)]))).status).toBe(400);
  });

  it("TC14.5 người lấy món không nằm trong danh sách tham gia → 400", async () => {
    const draft = (await a.client.post("/bills", { roomId: room.id })).data.id;
    const p = billPayload(a.id, [a.id], [item("Trà", 30000, [{ userId: b.id, portions: 1 }])], { splitMode: "ITEMS" });
    expect((await a.client.put(`/bills/${draft}`, p)).status).toBe(400);
  });

  it("TC14.6 gửi hoá đơn không có món → 400", async () => {
    const draft = (await a.client.post("/bills", { roomId: room.id })).data.id;
    expect((await a.client.post(`/bills/${draft}/send`, billPayload(a.id, [a.id, b.id], []))).status).toBe(400);
  });
});

describe("UC15b Admin tạo hoá đơn cho phòng", () => {
  it("TC15.6 admin (không ở phòng) để mình làm người trả quán → 400 nêu rõ phải chọn lại; chọn thành viên làm người trả → lưu được", async () => {
    const draft = (await admin.post("/bills", { roomId: room.id })).data.id;
    const bad = await admin.put(`/bills/${draft}`, billPayload(adminId, [a.id, b.id], [item("Trà", 40000)]));
    expect(bad.status).toBe(400);
    expect(bad.error?.message).toContain("chọn lại người đã trả tiền cho quán");
    expect((await admin.put(`/bills/${draft}`, billPayload(a.id, [a.id, b.id], [item("Trà", 40000)]))).status).toBe(200);
    expect((await admin.del(`/bills/${draft}`)).status).toBe(200);
  });
});

describe("UC15 Hoá đơn nháp", () => {
  let draft: number;
  it("TC15.1 lưu nháp → giữ nội dung, chưa ai nợ ai", async () => {
    draft = (await a.client.post("/bills", { roomId: room.id })).data.id;
    const r = await a.client.put(`/bills/${draft}`, billPayload(a.id, [a.id, b.id], [item("Trà sữa", 60000)], { title: "Nháp thử" }));
    expect(r.status).toBe(200);
    expect(r.data).toMatchObject({ status: "DRAFT", title: "Nháp thử" });
    expect(await db.billShare.count({ where: { billId: draft, status: { not: "PENDING" } } })).toBe(0);
    expect((await b.client.get("/notifications")).data.items.some((n: { billId: number }) => n.billId === draft)).toBe(false);
  });

  it("TC15.2 người khác xem / sửa nháp → 404; admin xem được", async () => {
    expect((await b.client.get(`/bills/${draft}`)).status).toBe(404);
    expect((await b.client.put(`/bills/${draft}`, billPayload(b.id, [b.id], [item("Trà", 1000)]))).status).toBe(404);
    expect((await admin.get(`/bills/${draft}`)).status).toBe(200);
  });

  it("TC15.3 xoá nháp → hoá đơn biến mất", async () => {
    expect((await a.client.del(`/bills/${draft}`)).status).toBe(200);
    expect((await a.client.get(`/bills/${draft}`)).status).toBe(404);
  });
});

describe("UC16 Chốt & gửi", () => {
  it("TC16.1 gửi → Đang thu; người nợ Chưa trả và được báo; phần người trả quán coi như xong", async () => {
    const bill = await createSentBill(a.client, room.id, billPayload(a.id, [a.id, b.id], [item("Trà chanh", 60000)], { title: "Gửi thử 16.1" }));
    expect(bill.status).toBe("SENT");
    expect(shareOf(bill, b.id).status).toBe("PENDING");
    expect(shareOf(bill, a.id).status).toBe("CONFIRMED");
    const n = (await b.client.get("/notifications")).data.items;
    expect(n.some((x: { message: string }) => x.message.includes("Gửi thử 16.1") && x.message.includes("30.000"))).toBe(true);
  });

  it("TC16.2 người trả quán chưa có tài khoản ngân hàng → 400 PAYER_NO_BANK", async () => {
    const noBank = await registerUser("KhongTK", { roomCode: room.joinCode });
    await db.user.update({ where: { id: noBank.id }, data: { bankBin: null, bankAccountNo: null } });
    const draft = (await noBank.client.post("/bills", { roomId: room.id })).data.id;
    const r = await noBank.client.post(`/bills/${draft}/send`, billPayload(noBank.id, [noBank.id, b.id], [item("Trà", 40000)]));
    expect(r.status).toBe(400);
    expect(r.error?.code).toBe("PAYER_NO_BANK");
  });

  it("TC16.3 gửi lần hai → 409; TC16.5 sửa nháp sau khi gửi → 409", async () => {
    const draft = (await a.client.post("/bills", { roomId: room.id })).data.id;
    const p = billPayload(a.id, [a.id, b.id], [item("Trà", 40000)]);
    expect((await a.client.post(`/bills/${draft}/send`, p)).status).toBe(200);
    expect((await a.client.post(`/bills/${draft}/send`, p)).status).toBe(409);
    expect((await a.client.put(`/bills/${draft}`, p)).status).toBe(409);
  });

  it("TC16.4 không ai phải chuyển tiền → Đã xong ngay", async () => {
    const bill = await createSentBill(a.client, room.id, billPayload(a.id, [a.id], [item("Trà một mình", 25000)]));
    expect(bill.status).toBe("DONE");
  });
});
