import { beforeAll, describe, expect, it } from "vitest";
import { adminClient, billPayload, Client, createSentBill, form, item, registerUser, shareOf, type NewUser } from "./support/client";

type Pulse = { stamp: string; unread: number; latest: { id: number; billId: number | null; message: string }[] };

let admin: Client;
let roomId: number;
let payer: NewUser;
let debtor: NewUser;
/** Cùng phòng nhưng không có phần trong hoá đơn — vẫn xem được "ai đã trả" */
let watcher: NewUser;
/** Ở phòng khác */
let outsider: NewUser;

async function freshRoom(name: string) {
  const joinCode = `L${Math.random().toString(36).slice(2, 9).toUpperCase().padEnd(7, "Q")}`;
  const r = await admin.post("/admin/rooms", { name: `${name} ${Date.now() % 100000}`, joinCode });
  expect(r.status).toBe(201);
  return { id: r.data.id as number, joinCode };
}

const pulse = async (u: NewUser): Promise<Pulse> => {
  const r = await u.client.get("/live");
  expect(r.status).toBe(200);
  return r.data;
};

/** Hoá đơn 2 người (người trả quán + người nợ), mỗi người 50.000đ */
const twoWay = (title: string) =>
  createSentBill(payer.client, roomId, billPayload(payer.id, [payer.id, debtor.id], [item("Trà", 100000)], { title }));
const claimNoProof = (shareId: number) => debtor.client.post(`/shares/${shareId}/claim`, form({ amount: 50000, method: "noProof" }));

beforeAll(async () => {
  admin = await adminClient();
  const room = await freshRoom("Trực tiếp");
  const other = await freshRoom("Phòng khác");
  roomId = room.id;
  payer = await registerUser("ChuLive", { roomCode: room.joinCode, gender: "MALE" });
  debtor = await registerUser("NoLive", { roomCode: room.joinCode });
  watcher = await registerUser("XemLive", { roomCode: room.joinCode });
  outsider = await registerUser("NgoaiLive", { roomCode: other.joinCode });
});

describe("UC36 Cập nhật trực tiếp (ai đã trả, xác nhận)", () => {
  it("TC36.1 không có gì mới thì nhịp giữ nguyên; chưa đăng nhập → 401", async () => {
    const a = await pulse(watcher);
    expect((await pulse(watcher)).stamp).toBe(a.stamp);
    expect((await new Client("khach").get("/live")).status).toBe(401);
  });

  it("TC36.2 người nợ báo đã trả → người trả quán đổi nhịp + có thông báo; người cùng phòng đổi nhịp, không thông báo; phòng khác không đổi", async () => {
    const bill = await twoWay("Báo trả trực tiếp");
    const before = { payer: await pulse(payer), watcher: await pulse(watcher), outsider: await pulse(outsider) };

    expect((await claimNoProof(shareOf(bill, debtor.id).id)).status).toBe(200);

    const p = await pulse(payer);
    expect(p.stamp).not.toBe(before.payer.stamp);
    expect(p.unread).toBe(before.payer.unread + 1);
    expect(p.latest[0].billId).toBe(bill.id);
    expect(p.latest[0].message).toContain("NoLive báo đã chuyển khoản");

    const w = await pulse(watcher);
    expect(w.stamp).not.toBe(before.watcher.stamp);
    expect(w.latest).toEqual(before.watcher.latest);
    // Người cùng phòng tải lại thì thấy ngay "Chờ duyệt"
    expect(shareOf((await watcher.client.get(`/bills/${bill.id}`)).data, debtor.id).status).toBe("CLAIMED");

    expect((await pulse(outsider)).stamp).toBe(before.outsider.stamp);
  });

  it("TC36.3 người trả quán bấm “Đã nhận” → người nợ đổi nhịp + thông báo xác nhận, khoản thành Đã trả", async () => {
    const bill = await twoWay("Xác nhận trực tiếp");
    const id = shareOf(bill, debtor.id).id;
    await claimNoProof(id);
    const before = await pulse(debtor);

    expect((await payer.client.post(`/shares/${id}/confirm`)).status).toBe(200);

    const after = await pulse(debtor);
    expect(after.stamp).not.toBe(before.stamp);
    expect(after.unread).toBe(before.unread + 1);
    expect(after.latest[0]).toMatchObject({ billId: bill.id });
    expect(after.latest[0].message).toContain("ChuLive đã nhận");
    const seen = (await debtor.client.get(`/bills/${bill.id}`)).data;
    expect(shareOf(seen, debtor.id).status).toBe("CONFIRMED");
    expect(seen.status).toBe("DONE");
  });

  it("TC36.4 “Chưa nhận được” cũng đến ngay người nợ", async () => {
    const bill = await twoWay("Từ chối trực tiếp");
    const id = shareOf(bill, debtor.id).id;
    await claimNoProof(id);
    const before = await pulse(debtor);

    expect((await payer.client.post(`/shares/${id}/reject`, { reason: "Chưa thấy tiền về" })).status).toBe(200);

    const after = await pulse(debtor);
    expect(after.stamp).not.toBe(before.stamp);
    expect(after.latest[0].message).toContain("chưa nhận được tiền của bạn");
  });

  it("TC36.5 hoá đơn nháp không làm đổi nhịp người khác; gửi đi thì cả phòng đổi", async () => {
    const before = await pulse(watcher);
    const created = await payer.client.post("/bills", { roomId });
    expect(created.status).toBe(201);
    expect((await pulse(watcher)).stamp).toBe(before.stamp);

    const sent = await payer.client.post(`/bills/${created.data.id}/send`, billPayload(payer.id, [payer.id, debtor.id], [item("Bánh", 60000)]));
    expect(sent.status).toBe(200);
    expect((await pulse(watcher)).stamp).not.toBe(before.stamp);
  });
});
