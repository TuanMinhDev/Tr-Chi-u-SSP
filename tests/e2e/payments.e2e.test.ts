import { beforeAll, describe, expect, it } from "vitest";
import { autoConfirmExpiredClaims } from "@/server/services/autoConfirm";
import { adminClient, billPayload, Client, createSentBill, db, form, item, mainRoom, pngImage, registerUser, shareOf, type NewUser } from "./support/client";
import { BASE_URL } from "./support/env";

let admin: Client;
let room: Awaited<ReturnType<typeof mainRoom>>;
let payer: NewUser;
let b: NewUser;
let c: NewUser;
let d: NewUser;
beforeAll(async () => {
  admin = await adminClient();
  room = await mainRoom(admin);
  payer = await registerUser("ChuQuan", { roomCode: room.joinCode, gender: "MALE" });
  b = await registerUser("NoB", { roomCode: room.joinCode });
  c = await registerUser("NoC", { roomCode: room.joinCode });
  d = await registerUser("NoD", { roomCode: room.joinCode });
});

/** Hoá đơn 4 người, mỗi người 100.000đ */
const fourWay = async (title: string) =>
  createSentBill(payer.client, room.id, billPayload(payer.id, [payer.id, b.id, c.id, d.id], [item("Trà", 400000)], { title }));
const claim = async (u: NewUser, shareId: number, amount: number, method: "proof" | "noProof" | "cash", withImage = method === "proof") =>
  u.client.post(`/shares/${shareId}/claim`, form({ amount, method }, withImage ? { image: await pngImage(`${amount} VND`) } : {}));
const share = async (viewer: Client, billId: number, userId: number) => shareOf((await viewer.get(`/bills/${billId}`)).data, userId);
const notified = async (u: Client, text: string) => (await u.get("/notifications")).data.items.some((n: { message: string }) => n.message.includes(text));

describe("UC18 Báo đã trả", () => {
  let bill: any;
  beforeAll(async () => {
    bill = await fourWay("Báo trả 18");
  });

  it("TC18.1 chuyển khoản kèm ảnh bill → chờ duyệt, người trả quán được báo, xem được ảnh bill", async () => {
    const id = shareOf(bill, b.id).id;
    expect((await claim(b, id, 100000, "proof")).status).toBe(200);
    const s = await share(payer.client, bill.id, b.id);
    expect(s.status).toBe("CLAIMED");
    expect(s.claimAmount).toBe(100000);
    expect(await notified(payer.client, "NoB báo đã chuyển khoản 100.000")).toBe(true);
    const event = s.events.find((e: { type: string }) => e.type === "CLAIM");
    expect(event.hasImage).toBe(true);
    expect((await payer.client.fetchRaw(`/share-events/${event.id}/image`)).status).toBe(200);
  });

  it("TC18.2 chuyển khoản mà không gửi ảnh → 400", async () => {
    expect((await claim(c, shareOf(bill, c.id).id, 100000, "proof", false)).status).toBe(400);
  });

  it("TC18.3 quên chụp bill → chờ duyệt, không ảnh", async () => {
    expect((await claim(c, shareOf(bill, c.id).id, 60000, "noProof")).status).toBe(200);
    const s = await share(payer.client, bill.id, c.id);
    expect(s.status).toBe("CLAIMED");
    expect(s.events.at(-1)).toMatchObject({ type: "CLAIM_NO_PROOF", hasImage: false });
  });

  it("TC18.4 tiền mặt → chờ duyệt", async () => {
    expect((await claim(d, shareOf(bill, d.id).id, 130000, "cash")).status).toBe(200);
    expect((await share(payer.client, bill.id, d.id)).events.at(-1).type).toBe("CLAIM_CASH");
  });

  it("TC18.5 báo lần hai khi đang chờ duyệt → 409", async () => {
    expect((await claim(b, shareOf(bill, b.id).id, 100000, "noProof")).status).toBe(409);
  });

  it("TC18.6 báo khoản của người khác → 403", async () => {
    expect((await claim(b, shareOf(bill, c.id).id, 100000, "noProof")).status).toBe(403);
  });

  it("TC18.7 số tiền 0đ / âm → 400; số lẻ (vd 567đ) vẫn báo được", async () => {
    const other = await fourWay("Báo trả 18.7");
    expect((await claim(b, shareOf(other, b.id).id, 0, "cash")).status).toBe(400);
    expect((await claim(b, shareOf(other, b.id).id, -5000, "cash")).status).toBe(400);
    expect((await claim(b, shareOf(other, b.id).id, 567, "cash")).status).toBe(200);
  });

  describe("UC19 Người trả quán duyệt", () => {
    it("TC19.1 nhận đủ → xong; TC18.8 báo lại khoản đã xong → 409", async () => {
      expect((await payer.client.post(`/shares/${shareOf(bill, b.id).id}/confirm`)).status).toBe(200);
      expect((await share(payer.client, bill.id, b.id)).status).toBe("CONFIRMED");
      expect((await claim(b, shareOf(bill, b.id).id, 100000, "noProof")).status).toBe(409);
    });

    it("TC19.2 nhận thiếu → còn nợ phần thiếu, mã QR theo số còn thiếu", async () => {
      await payer.client.post(`/shares/${shareOf(bill, c.id).id}/confirm`);
      const mine = (await c.client.get(`/bills/${bill.id}`)).data.myShare;
      expect(mine).toMatchObject({ status: "PENDING", outstanding: 40000, paidAmount: 60000 });
      expect(mine.qrUrl).toContain("amount=40000");
    });

    it("TC19.4 người không phải người trả quán duyệt → 403; admin duyệt được", async () => {
      expect((await b.client.post(`/shares/${shareOf(bill, d.id).id}/confirm`)).status).toBe(403);
      expect((await admin.post(`/shares/${shareOf(bill, d.id).id}/confirm`)).status).toBe(200);
    });

    it("TC19.3 nhận thừa → chờ hoàn lại, người trả quán thấy QR hoàn", async () => {
      const s = await share(payer.client, bill.id, d.id);
      expect(s).toMatchObject({ status: "REFUND", outstanding: -30000 });
      expect(s.refundQrUrl).toContain("amount=30000");
    });

    it("TC23.1 người trả quán bấm đã hoàn → xong; TC23.2 hoàn lần nữa → 409", async () => {
      const id = shareOf(bill, d.id).id;
      expect((await payer.client.post(`/shares/${id}/refund`)).status).toBe(200);
      expect((await share(payer.client, bill.id, d.id)).status).toBe("CONFIRMED");
      expect(await notified(d.client, "đã hoàn lại 30.000")).toBe(true);
      expect((await payer.client.post(`/shares/${id}/refund`)).status).toBe(409);
    });

    it("TC19.5 mọi khoản xong → hoá đơn tự chuyển Đã xong", async () => {
      await claim(c, shareOf(bill, c.id).id, 40000, "noProof");
      await payer.client.post(`/shares/${shareOf(bill, c.id).id}/confirm`);
      expect((await payer.client.get(`/bills/${bill.id}`)).data.status).toBe("DONE");
    });
  });
});

describe("UC20 Nhận tiền mặt trực tiếp", () => {
  it("TC20.1 người nợ chưa báo, người trả quán bấm nhận tiền mặt → xong, lịch sử ghi nhận tiền mặt", async () => {
    const bill = await fourWay("Tiền mặt 20");
    expect((await payer.client.post(`/shares/${shareOf(bill, b.id).id}/cash`)).status).toBe(200);
    const s = await share(payer.client, bill.id, b.id);
    expect(s.status).toBe("CONFIRMED");
    expect(s.events.at(-1).type).toBe("RECEIVE_CASH");
  });
});

describe("UC21 Chưa nhận được tiền", () => {
  let bill: any;
  it("TC21.1 khoản chờ duyệt bị báo chưa nhận → mâu thuẫn, người nợ + admin được báo", async () => {
    bill = await fourWay("Mâu thuẫn 21");
    await claim(b, shareOf(bill, b.id).id, 100000, "noProof");
    expect((await payer.client.post(`/shares/${shareOf(bill, b.id).id}/reject`, { reason: "Chưa thấy tiền về" })).status).toBe(200);
    expect((await share(payer.client, bill.id, b.id)).status).toBe("DISPUTED");
    expect(await notified(b.client, "Chưa thấy tiền về")).toBe(true);
    expect(await notified(admin, "Mâu thuẫn: ChuQuan chưa nhận được tiền của NoB")).toBe(true);
  });

  it("TC21.2 khoản chưa báo chuyển mà bấm chưa nhận → 409", async () => {
    expect((await payer.client.post(`/shares/${shareOf(bill, c.id).id}/reject`, { reason: "" })).status).toBe(409);
  });

  it("TC21.3 người nợ báo lại sau mâu thuẫn → chờ duyệt lại", async () => {
    expect((await claim(b, shareOf(bill, b.id).id, 100000, "proof")).status).toBe(200);
    expect((await share(payer.client, bill.id, b.id)).status).toBe("CLAIMED");
  });
});

describe("UC22 Tự duyệt sau 2 ngày", () => {
  it("TC22.1 báo chuyển quá 2 ngày → tự duyệt, cả hai được báo; TC22.2 chưa quá 2 ngày → giữ nguyên", async () => {
    const bill = await fourWay("Tự duyệt 22");
    await claim(b, shareOf(bill, b.id).id, 100000, "noProof");
    await claim(c, shareOf(bill, c.id).id, 100000, "noProof");
    await db.billShare.update({ where: { id: shareOf(bill, b.id).id }, data: { claimedAt: new Date(Date.now() - 3 * 24 * 3600 * 1000) } });
    await autoConfirmExpiredClaims();
    const after = (await payer.client.get(`/bills/${bill.id}`)).data;
    expect(shareOf(after, b.id).status).toBe("CONFIRMED");
    expect(shareOf(after, b.id).events.at(-1).type).toBe("AUTO_CONFIRM");
    expect(shareOf(after, c.id).status).toBe("CLAIMED");
    expect(await notified(b.client, "Tự duyệt: NoB đã chuyển 100.000")).toBe(true);
    expect(await notified(payer.client, "Tự duyệt: NoB đã chuyển 100.000")).toBe(true);
  });
});

describe("UC22b Báo chuyển nhiều hơn số còn nợ", () => {
  it("TC22.3 báo thừa (gõ nhầm 1.000.000 thay vì 100.000) → không tự duyệt sau 2 ngày, không có giờ tự duyệt", async () => {
    const bill = await fourWay("Báo thừa 22.3");
    await claim(d, shareOf(bill, d.id).id, 1_000_000, "noProof");
    await db.billShare.update({ where: { id: shareOf(bill, d.id).id }, data: { claimedAt: new Date(Date.now() - 3 * 24 * 3600 * 1000) } });
    await autoConfirmExpiredClaims();
    const s = await share(payer.client, bill.id, d.id);
    expect(s).toMatchObject({ status: "CLAIMED", paidAmount: 0, autoConfirmAt: null });
    // Người trả quán tự duyệt thì vẫn được (và thành cần hoàn phần thừa)
    expect((await payer.client.post(`/shares/${s.id}/confirm`)).status).toBe(200);
    expect(await share(payer.client, bill.id, d.id)).toMatchObject({ status: "REFUND", outstanding: -900_000 });
  });
});

describe.skipIf(!process.env.CRON_SECRET)("UC35 Việc định kỳ qua /api/cron (Vercel Cron / cron-job.org)", () => {
  const callCron = (auth?: string) => fetch(`${BASE_URL}/api/cron`, { headers: auth ? { Authorization: auth } : {} });

  it("TC35.1 không có / sai mã → 401; đúng mã → tự duyệt khoản quá 2 ngày + xoá ảnh quá hạn", async () => {
    expect((await callCron()).status).toBe(401);
    expect((await callCron("Bearer sai-ma")).status).toBe(401);
    const bill = await fourWay("Cron 35.1");
    await claim(b, shareOf(bill, b.id).id, 100000, "noProof");
    await db.billShare.update({ where: { id: shareOf(bill, b.id).id }, data: { claimedAt: new Date(Date.now() - 3 * 24 * 3600 * 1000) } });
    const r = await callCron(`Bearer ${process.env.CRON_SECRET}`);
    expect(r.status).toBe(200);
    const body = (await r.json()) as { data: { confirmed: number; deletedImages: number } };
    expect(body.data.confirmed).toBeGreaterThanOrEqual(1);
    expect(typeof body.data.deletedImages).toBe("number");
    expect((await share(payer.client, bill.id, b.id)).status).toBe("CONFIRMED");
  });
});

describe("UC27 Trang chủ: cần trả / sẽ nhận", () => {
  it("TC27.1 tổng cần trả, sẽ nhận, khoản cần hoàn đúng theo các khoản đang mở", async () => {
    const e = await registerUser("TongE", { roomCode: room.joinCode });
    const f = await registerUser("TongF", { roomCode: room.joinCode });
    const bill = await createSentBill(e.client, room.id, billPayload(e.id, [e.id, f.id], [item("Trà", 80000)]));
    expect((await f.client.get("/payments/summary")).data).toMatchObject({ totalToPay: 40000, totalToReceive: 0 });
    expect((await e.client.get("/payments/summary")).data).toMatchObject({ totalToPay: 0, totalToReceive: 40000 });
    // Trả thừa 10.000đ → người trả quán phải hoàn, người nợ được hoàn
    await claim(f, shareOf(bill, f.id).id, 50000, "cash");
    await e.client.post(`/shares/${shareOf(bill, f.id).id}/confirm`);
    const ef = (await e.client.get("/payments/summary")).data;
    expect(ef.refundsToSend).toEqual([expect.objectContaining({ amount: 10000, user: expect.objectContaining({ id: f.id }) })]);
    expect(ef.totalToPay).toBe(10000);
    const ff = (await f.client.get("/payments/summary")).data;
    expect(ff.refundsToGet).toEqual([expect.objectContaining({ amount: 10000 })]);
    expect(ff.totalToReceive).toBe(10000);
  });
});

describe("UC27b Trả gộp theo người nhận", () => {
  let g: NewUser;
  let h: NewUser;
  let k: NewUser;
  let bill1: any;
  let bill2: any;
  beforeAll(async () => {
    g = await registerUser("GopG", { roomCode: room.joinCode });
    h = await registerUser("GopH", { roomCode: room.joinCode });
    k = await registerUser("GopK", { roomCode: room.joinCode });
    bill1 = await createSentBill(g.client, room.id, billPayload(g.id, [g.id, h.id], [item("Trà", 73654)], { title: "Gộp 1" }));
    const mine = item("Phần của H", 38313, [{ userId: h.id, portions: 1 }]);
    bill2 = await createSentBill(g.client, room.id, billPayload(g.id, [g.id, h.id], [mine], { splitMode: "ITEMS", title: "Gộp 2" }));
  });
  const claimMany = async (u: NewUser, ids: number[], method: "proof" | "noProof" | "cash", withImage = method === "proof") =>
    u.client.post("/shares/claim-many", form({ shareIds: ids.join(","), method }, withImage ? { image: await pngImage("CK tổng") } : {}));

  it("TC27.2 nợ cùng một người 2 hoá đơn → một nhóm: tổng đúng từng đồng, mã QR tổng, nội dung ghi cả 2 hoá đơn", async () => {
    const sum = (await h.client.get("/payments/summary")).data;
    const group = sum.payTo.find((x: { payer: { id: number } }) => x.payer.id === g.id);
    expect(group.total).toBe(36827 + 38313);
    expect(group.shareIds.sort()).toEqual([shareOf(bill1, h.id).id, shareOf(bill2, h.id).id].sort());
    expect(new URL(group.qrUrl).searchParams.get("amount")).toBe(String(36827 + 38313));
    const [a, b2] = [bill1.id, bill2.id].sort((x: number, y: number) => x - y);
    expect(group.note).toBe(`TCSSP HD${a} ${b2} GOPH`);
    expect(group.bank).toMatchObject({ accountNo: expect.any(String) });
  });

  it("TC27.3 lỗi: thiếu ảnh khi chọn chuyển khoản / khoản người khác / khác người nhận / danh sách rỗng", async () => {
    const ids = [shareOf(bill1, h.id).id, shareOf(bill2, h.id).id];
    expect((await claimMany(h, ids, "proof", false)).status).toBe(400);
    expect((await claimMany(k, ids, "noProof")).status).toBe(403);
    const other = await createSentBill(k.client, room.id, billPayload(k.id, [k.id, h.id], [item("Trà", 20000)], { title: "Khác người" }));
    expect((await claimMany(h, [...ids, shareOf(other, h.id).id], "noProof")).status).toBe(400);
    expect((await h.client.post("/shares/claim-many", form({ shareIds: "", method: "noProof" }))).status).toBe(400);
  });

  it("TC27.4 thanh toán gộp kèm ảnh bill → mọi khoản chờ duyệt đúng số còn nợ, người nhận được báo 1 lần, duyệt từng hoá đơn", async () => {
    const ids = [shareOf(bill1, h.id).id, shareOf(bill2, h.id).id];
    const r = await claimMany(h, ids, "proof");
    expect(r.status).toBe(200);
    expect(r.data).toEqual({ count: 2, total: 75140 });
    const s1 = await share(g.client, bill1.id, h.id);
    const s2 = await share(g.client, bill2.id, h.id);
    expect([s1.status, s1.claimAmount, s2.status, s2.claimAmount]).toEqual(["CLAIMED", 36827, "CLAIMED", 38313]);
    expect(s1.events.at(-1)).toMatchObject({ type: "CLAIM", hasImage: true, note: "Trả gộp 2 hoá đơn trong 1 lần · tổng 75.140đ" });
    // Hai lần báo cùng một lần trả gộp có chung mã batchId (Lịch sử gom theo mã này)
    const batch = await db.shareEvent.findMany({ where: { shareId: { in: ids }, type: "CLAIM" }, select: { batchId: true } });
    expect(batch).toHaveLength(2);
    expect(batch[0].batchId).toMatch(/^[0-9a-f-]{36}$/);
    expect(batch[1].batchId).toBe(batch[0].batchId);
    expect(await notified(g.client, "GopH báo đã chuyển khoản 75.140")).toBe(true);
    // Đã báo rồi thì nhóm không còn gì để trả, báo lại → 409
    expect((await h.client.get("/payments/summary")).data.payTo.find((x: { payer: { id: number } }) => x.payer.id === g.id).total).toBe(0);
    expect((await claimMany(h, ids, "noProof")).status).toBe(409);
    for (const id of ids) expect((await g.client.post(`/shares/${id}/confirm`)).status).toBe(200);
    expect((await share(g.client, bill2.id, h.id)).status).toBe("CONFIRMED");
  });
});

describe("UC28 Thông báo", () => {
  it("TC28.1 mới nhất trước, có số chưa đọc; TC28.2 đánh dấu một / tất cả đã đọc", async () => {
    const list = (await b.client.get("/notifications")).data;
    expect(list.unread).toBeGreaterThan(1);
    const times = list.items.map((n: { createdAt: string }) => n.createdAt);
    expect([...times].sort().reverse()).toEqual(times);
    await b.client.post("/notifications/read", { id: list.items[0].id });
    expect((await b.client.get("/notifications")).data.unread).toBe(list.unread - 1);
    await b.client.post("/notifications/read", {});
    expect((await b.client.get("/notifications")).data.unread).toBe(0);
  });
});

describe("UC44 Nhắc người còn nợ", () => {
  it("TC44.1 người trả quán nhắc → người nợ có thông báo; nhắc lại ngay → 409; quá 12 giờ thì nhắc lại được", async () => {
    const bill = await fourWay("Nhắc 44");
    const r = await payer.client.post("/payments/remind", { userId: d.id });
    expect(r.status).toBe(200);
    expect(await notified(d.client, "ChuQuan nhắc bạn trả")).toBe(true);

    const again = await payer.client.post("/payments/remind", { userId: d.id });
    expect(again.status).toBe(409);
    expect(again.error?.code).toBe("REMIND_TOO_SOON");
    const summary = (await payer.client.get("/payments/summary")).data as { toReceive: { billId: number; user: { id: number }; remindedAt: string | null }[] };
    expect(summary.toReceive.find((s) => s.billId === bill.id && s.user.id === d.id)?.remindedAt).toBeTruthy();

    await db.billShare.updateMany({ where: { userId: d.id, bill: { payerId: payer.id } }, data: { remindedAt: new Date(Date.now() - 13 * 3_600_000) } });
    expect((await payer.client.post("/payments/remind", { userId: d.id })).status).toBe(200);
  });

  it("TC44.2 không ai nợ mình → 400; không tự nhắc mình", async () => {
    const none = await d.client.post("/payments/remind", { userId: payer.id });
    expect(none.status).toBe(400);
    expect(none.error?.code).toBe("NOTHING_TO_REMIND");
    expect((await payer.client.post("/payments/remind", { userId: payer.id })).status).toBe(400);
  });
});
