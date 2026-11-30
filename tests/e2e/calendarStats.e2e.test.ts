import { beforeAll, describe, expect, it } from "vitest";
import { adminClient, billPayload, createSentBill, form, item, registerUser, shareOf, type NewUser } from "./support/client";

/**
 * UC38 Lịch uống + UC39 Thống kê. Phòng riêng (tạo mới mỗi lần chạy) và các ngày năm 2025
 * để số tổng / bảng xếp hạng không lẫn hoá đơn của các file test khác.
 */
let a: NewUser;
let b: NewUser;
let c: NewUser;
let outsider: NewUser;

type Day = { day: string; items: { name: string; portions: number }[]; titles: string[] };
type Month = { month: string; days: Day[] };
const dayIn = (months: Month[], day: string) => months.flatMap((m) => m.days).find((d) => d.day === day);

beforeAll(async () => {
  const admin = await adminClient();
  const joinCode = `S${Math.random().toString(36).slice(2, 9).toUpperCase().padEnd(7, "Q")}`;
  const room = await admin.post("/admin/rooms", { name: "Phòng thống kê", joinCode });
  if (room.status !== 201) throw new Error(`Tạo phòng lỗi: ${room.status} ${room.error?.message}`);
  const roomId = room.data.id as number;
  a = await registerUser("Thong A", { roomCode: joinCode });
  b = await registerUser("Thong B", { roomCode: joinCode });
  c = await registerUser("Thong C", { roomCode: joinCode });
  outsider = await registerUser("Thong Ngoai");

  // 10/3: A trả quán. A trà đào, B 2 ly trà sữa, C cà phê muối, hướng dương ăn chung (21.000 / 3)
  // → A 37.000, B 67.000, C 42.000 — tổng 146.000
  const first = await createSentBill(
    a.client,
    roomId,
    billPayload(
      a.id,
      [a.id, b.id, c.id],
      [
        item("Trà đào", 30000, [{ userId: a.id, portions: 1 }]),
        item("Trà sữa trân châu", 60000, [{ userId: b.id, portions: 2 }], 2),
        item("Cà phê muối", 35000, [{ userId: c.id, portions: 1 }]),
        item("Hướng dương", 21000),
      ],
      { splitMode: "ITEMS", billDate: "2025-03-10", title: "Phúc Long" },
    ),
  );
  // 12/3: B trả quán, cùng quán (khác hoa/thường, thừa dấu cách) → A trà sữa 25.000, B trà đào 30.000
  await createSentBill(
    b.client,
    roomId,
    billPayload(b.id, [a.id, b.id], [item("trà sữa trân châu", 25000, [{ userId: a.id, portions: 1 }]), item("Trà đào", 30000, [{ userId: b.id, portions: 1 }])], {
      splitMode: "ITEMS",
      billDate: "2025-03-12",
      title: "phúc long ",
    }),
  );
  // 20/2: chia đều trà chanh 20.000 cho A, B
  await createSentBill(a.client, roomId, billPayload(a.id, [a.id, b.id], [item("Trà chanh", 20000)], { billDate: "2025-02-20", title: "Quán cóc" }));

  // B báo chuyển trước, C trả tiền mặt sau → B trả nợ nhanh hơn
  expect((await b.client.post(`/shares/${shareOf(first, b.id).id}/claim`, form({ amount: 67000, method: "noProof" }))).status).toBe(200);
  expect((await c.client.post(`/shares/${shareOf(first, c.id).id}/claim`, form({ amount: 42000, method: "cash" }))).status).toBe(200);
});

describe("UC38 Lịch uống", () => {
  it("TC38.1 mọi người: mỗi ngày đủ món cả nhóm, gộp trùng tên, nhiều phần nhất trước", async () => {
    const r = await a.client.get("/history/calendar?month=2025-03");
    expect(r.status).toBe(200);
    const months: Month[] = r.data.months;
    // Trang 3 tháng (3, 2, 1): tháng 1 không có gì nên bỏ
    expect(months.map((m) => m.month)).toEqual(["2025-03", "2025-02"]);
    expect(r.data.nextMonth).toBeNull();
    const tenth = dayIn(months, "2025-03-10");
    expect(tenth?.items[0]).toEqual({ name: "Trà sữa trân châu", portions: 2 });
    expect(tenth?.items).toHaveLength(4);
    expect(tenth?.titles).toEqual(["Phúc Long"]);
    expect(dayIn(months, "2025-03-12")?.items).toHaveLength(2);
  });

  it("TC38.2 một người: món của họ + món chung của hoá đơn họ có phần", async () => {
    const r = await a.client.get(`/history/calendar?month=2025-03&userId=${b.id}`);
    const months: Month[] = r.data.months;
    expect(dayIn(months, "2025-03-10")?.items).toEqual([
      { name: "Trà sữa trân châu", portions: 2 },
      { name: "Hướng dương", portions: 1 },
    ]);
    expect(dayIn(months, "2025-03-12")?.items).toEqual([{ name: "Trà đào", portions: 1 }]);
    // Chia đều không chọn món → món của hoá đơn tính là món chung
    expect(dayIn(months, "2025-02-20")?.items).toEqual([{ name: "Trà chanh", portions: 1 }]);
  });

  it("TC38.3 tháng đầu trang luôn hiện (kể cả trống), tháng trống khác bỏ; nextMonth trỏ tháng cũ hơn có hoá đơn", async () => {
    const r = await a.client.get("/history/calendar?month=2025-05");
    expect(r.data.months.map((m: Month) => m.month)).toEqual(["2025-05", "2025-03"]);
    expect(r.data.months[0].days).toEqual([]);
    expect(r.data.nextMonth).toBe("2025-02");
    const older = await a.client.get("/history/calendar?month=2025-02");
    expect(older.data.months.map((m: Month) => m.month)).toEqual(["2025-02"]);
    expect(older.data.nextMonth).toBeNull();
  });

  it("TC38.4 tháng sai → 400; người ngoài phòng không thấy gì", async () => {
    expect((await a.client.get("/history/calendar?month=2025-13")).status).toBe(400);
    const r = await outsider.client.get("/history/calendar?month=2025-03");
    expect(r.status).toBe(200);
    expect(r.data.months).toEqual([{ month: "2025-03", days: [] }]);
  });
});

describe("UC39 Thống kê", () => {
  it("TC39.1 một người theo tháng: tiền, ngày, phần, trung bình, so với tháng trước, biểu đồ 6 tháng", async () => {
    const r = await a.client.get(`/stats?period=2025-03&userId=${a.id}`);
    expect(r.status).toBe(200);
    expect(r.data.person).toMatchObject({ id: a.id, isMe: true });
    expect(r.data.totals).toEqual({ spent: 62000, days: 2, bills: 2, portions: 2, perDay: 31000 });
    expect(r.data.previousSpent).toBe(10000);
    expect(r.data.trend).toHaveLength(6);
    expect(r.data.trend.at(-1)).toEqual({ month: "2025-03", spent: 62000 });
    expect(r.data.trend.at(-2)).toEqual({ month: "2025-02", spent: 10000 });
  });

  it("TC39.2 cả nhóm: tổng hoá đơn, món & quán hay gọi (gộp hoa/thường)", async () => {
    const r = await b.client.get("/stats?period=2025-03");
    expect(r.data.person).toBeNull();
    expect(r.data.totals).toMatchObject({ spent: 201000, days: 2, bills: 2, portions: 7 });
    expect(r.data.topItems[0]).toEqual({ name: "Trà sữa trân châu", portions: 3 });
    expect(r.data.topItems[1]).toEqual({ name: "Trà đào", portions: 2 });
    expect(r.data.topShops).toEqual([{ name: "Phúc Long", bills: 2, spent: 201000 }]);
  });

  it("TC39.3 theo năm: biểu đồ 12 tháng của năm, tổng cả năm", async () => {
    const r = await b.client.get("/stats?period=2025");
    expect(r.data.totals.spent).toBe(221000);
    expect(r.data.trend).toHaveLength(12);
    expect(r.data.trend[1]).toEqual({ month: "2025-02", spent: 20000 });
    expect(r.data.trend[2]).toEqual({ month: "2025-03", spent: 201000 });
  });

  it("TC39.4 bảng xếp hạng cả nhóm: uống nhiều, trả quán nhiều, trả nợ nhanh", async () => {
    const r = await c.client.get(`/stats?period=2025-03&userId=${c.id}`);
    const { drinkers, treaters, fastPayers } = r.data.boards;
    expect(drinkers.map((d: { userId: number }) => d.userId)).toEqual([b.id, a.id, c.id]);
    expect(drinkers[0]).toMatchObject({ portions: 3, spent: 97000, displayName: "Thong B" });
    expect(treaters).toEqual([
      { userId: a.id, bills: 1, total: 146000, displayName: "Thong A" },
      { userId: b.id, bills: 1, total: 55000, displayName: "Thong B" },
    ]);
    expect(fastPayers.map((f: { userId: number }) => f.userId)).toEqual([b.id, c.id]);
    expect(fastPayers[0].count).toBe(1);
  });

  it("TC39.5 kỳ sai → 400; xem người ngoài phòng → 404; người ngoài không thấy số của phòng", async () => {
    expect((await a.client.get("/stats?period=2025-13")).status).toBe(400);
    expect((await a.client.get("/stats")).status).toBe(400);
    expect((await a.client.get(`/stats?period=2025-03&userId=${outsider.id}`)).status).toBe(404);
    const r = await outsider.client.get("/stats?period=2025-03");
    expect(r.data.totals.spent).toBe(0);
    expect(r.data.boards.drinkers).toEqual([]);
  });
});
