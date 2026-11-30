import { beforeAll, describe, expect, it } from "vitest";
import { adminClient, billPayload, createSentBill, item, mainRoom, registerUser, type NewUser } from "./support/client";

/** Ngày riêng cho file này để không lẫn hoá đơn của các file test khác (mặc định 2026-11-27) */
const DAY = "2026-10-15";
const DAY_BEFORE = "2026-10-14";

let a: NewUser;
let b: NewUser;
let outsider: NewUser;
let billId: number;
let olderBillId: number;

type Day = { day: string; bills: { id: number; people: any[]; sharedItems: any[] }[] };
const findBill = (days: Day[], id: number) => days.flatMap((d) => d.bills).find((x) => x.id === id);
const personIn = (bill: { people: any[] } | undefined, userId: number) => bill?.people.find((p) => p.userId === userId);

beforeAll(async () => {
  const admin = await adminClient();
  const room = await mainRoom(admin);
  a = await registerUser("Uong A", { roomCode: room.joinCode });
  b = await registerUser("Uong B", { roomCode: room.joinCode });
  outsider = await registerUser("Uong Ngoai");
  // A uống 2 ly trà sữa, B 1 cà phê, hướng dương ăn chung → A 60.000 + 10.000, B 35.000 + 10.000
  const bill = await createSentBill(
    a.client,
    room.id,
    billPayload(
      a.id,
      [a.id, b.id],
      [item("Trà sữa trân châu", 60000, [{ userId: a.id, portions: 2 }], 2), item("Cà phê muối", 35000, [{ userId: b.id, portions: 1 }]), item("Hướng dương", 20000)],
      { splitMode: "ITEMS", billDate: DAY, title: "Uống test" },
    ),
  );
  billId = bill.id;
  // Hôm trước: A thêm 1 ly trà sữa (tên viết thường — vẫn tính là cùng món), B trà đào
  const older = await createSentBill(
    a.client,
    room.id,
    billPayload(a.id, [a.id, b.id], [item("trà sữa trân châu", 30000, [{ userId: a.id, portions: 1 }]), item("Trà đào", 30000, [{ userId: b.id, portions: 1 }])], {
      splitMode: "ITEMS",
      billDate: DAY_BEFORE,
    }),
  );
  olderBillId = older.id;
});

describe("UC37 Lịch sử uống", () => {
  it("TC37.1 mỗi ngày: từng người uống món gì, mấy phần, phần tiền; món chung ghi riêng", async () => {
    const r = await a.client.get("/history/drinks?before=2026-10-16");
    expect(r.status).toBe(200);
    const days: Day[] = r.data.days;
    expect(days.map((d) => d.day)).toEqual(expect.arrayContaining([DAY, DAY_BEFORE]));
    // Ngày mới trước
    expect(days.findIndex((d) => d.day === DAY)).toBeLessThan(days.findIndex((d) => d.day === DAY_BEFORE));

    const bill = findBill(days, billId);
    expect(personIn(bill, a.id)).toMatchObject({ amount: 70000, items: [{ name: "Trà sữa trân châu", portions: 2 }], rode: false });
    expect(personIn(bill, b.id)).toMatchObject({ amount: 45000, items: [{ name: "Cà phê muối", portions: 1 }] });
    expect(bill?.sharedItems).toEqual([{ name: "Hướng dương", portions: 1 }]);
    expect(findBill(days, olderBillId)).toBeTruthy();
  });

  it("TC37.2 chọn một người → chỉ hoá đơn có phần của người đó, chỉ dòng của người đó", async () => {
    const r = await a.client.get(`/history/drinks?userId=${b.id}&before=2026-10-16`);
    expect(r.status).toBe(200);
    const bill = findBill(r.data.days, billId);
    expect(bill?.people).toHaveLength(1);
    expect(personIn(bill, b.id)?.items).toEqual([{ name: "Cà phê muối", portions: 1 }]);
  });

  it("TC37.3 tổng kết một người: số ngày, số phần, tổng tiền, món hay uống nhất (gộp tên trùng)", async () => {
    const r = await b.client.get(`/history/drinks/summary?userId=${a.id}`);
    expect(r.status).toBe(200);
    expect(r.data).toMatchObject({ person: { id: a.id, isMe: false }, dayCount: 2, portions: 3, spent: 100000 });
    expect(r.data.topItems).toHaveLength(1);
    expect(r.data.topItems[0]).toMatchObject({ name: expect.stringMatching(/^trà sữa trân châu$/i), portions: 3 });
  });

  it("TC37.4 trang cũ hơn: before loại ngày đó trở đi; ngày sai → 400", async () => {
    const r = await a.client.get(`/history/drinks?before=${DAY}`);
    expect(r.status).toBe(200);
    expect(findBill(r.data.days, billId)).toBeUndefined();
    expect(findBill(r.data.days, olderBillId)).toBeTruthy();
    expect((await a.client.get("/history/drinks?before=sai")).status).toBe(400);
  });

  it("TC37.5 người ngoài phòng không thấy hoá đơn, không xem được tổng kết người khác", async () => {
    const r = await outsider.client.get("/history/drinks?before=2026-10-16");
    expect(r.status).toBe(200);
    expect(findBill(r.data.days, billId)).toBeUndefined();
    expect((await outsider.client.get(`/history/drinks/summary?userId=${a.id}`)).status).toBe(404);
  });
});
