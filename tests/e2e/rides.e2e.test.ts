import { beforeAll, describe, expect, it } from "vitest";
import {
  adminClient,
  billPayload,
  Client,
  form,
  item,
  mainRoom,
  OK_KEY,
  pngImage,
  registerUser,
  setGemini,
  shareOf,
  useAiKeys,
  type NewUser,
} from "./support/client";

let admin: Client;
let room: Awaited<ReturnType<typeof mainRoom>>;
let a: NewUser;
let b: NewUser;
let c: NewUser;
beforeAll(async () => {
  admin = await adminClient();
  room = await mainRoom(admin);
  a = await registerUser("TaiXe A", { roomCode: room.joinCode });
  b = await registerUser("TaiXe B", { roomCode: room.joinCode });
  c = await registerUser("TaiXe C", { roomCode: room.joinCode });
  await useAiKeys(admin, [OK_KEY]);
  await setGemini();
});

const newDraft = async () => (await a.client.post("/bills", { roomId: room.id })).data.id as number;
const addRide = async (billId: number, who = a.client) => who.post(`/bills/${billId}/rides`, form({}, { image: await pngImage("GrabCar") }));
const ride = (imageId: number, amount: number, riderIds: number[] = []) => ({ name: "GrabCar", amount, imageId, riderIds });

describe("UC17 Tiền xe", () => {
  it("TC17.1 chụp hoá đơn xe → AI đọc tên + số tiền, xem lại được ảnh", async () => {
    const id = await newDraft();
    const r = await addRide(id);
    expect(r.status).toBe(200);
    expect(r.data).toMatchObject({ name: "GrabCar tới Phê La", amount: 60000, error: null });
    expect(await a.client.fetchRaw(`/bills/${id}/rides/${r.data.imageId}`)).toEqual({ status: 200, type: "image/jpeg" });
  });

  it("TC17.2 AI lỗi → ảnh vẫn lưu, báo nhập tay số tiền", async () => {
    await useAiKeys(admin, [{ label: "Key hỏng", apiKey: "AIzaSyINVALID_key_for_e2e_00001" }]);
    const id = await newDraft();
    const r = await addRide(id);
    expect(r.data.imageId).toBeGreaterThan(0);
    expect(r.data.amount).toBe(0);
    expect(r.data.error).toBeTruthy();
    await useAiKeys(admin, [OK_KEY]);
  });

  it("TC17.3 tiền xe chia đều cho người đi, kể cả khi món chia đều", async () => {
    const id = await newDraft();
    const img = (await addRide(id)).data.imageId;
    const p = billPayload(a.id, [a.id, b.id, c.id], [item("Trà", 90000)], { rides: [ride(img, 60000, [b.id, c.id])] });
    const bill = (await a.client.post(`/bills/${id}/send`, p)).data;
    expect(shareOf(bill, b.id).amount).toBe(60000);
    expect(shareOf(bill, c.id).amount).toBe(60000);
    expect(shareOf(bill, a.id).amount).toBe(30000);
    expect(bill.rides).toEqual([expect.objectContaining({ amount: 60000, riderIds: expect.arrayContaining([b.id, c.id]) })]);
    expect(bill.total).toBe(150000);
  });

  it("TC17.4 không chọn ai đi xe → tiền xe chia cả nhóm", async () => {
    const id = await newDraft();
    const img = (await addRide(id)).data.imageId;
    const bill = (await a.client.post(`/bills/${id}/send`, billPayload(a.id, [a.id, b.id, c.id], [item("Trà", 30000)], { rides: [ride(img, 30000)] }))).data;
    expect([b.id, c.id, a.id].map((u) => shareOf(bill, u).amount)).toEqual([20000, 20000, 20000]);
  });

  it("TC17.5 người đi xe không tham gia hoá đơn → 400", async () => {
    const id = await newDraft();
    const img = (await addRide(id)).data.imageId;
    const r = await a.client.put(`/bills/${id}`, billPayload(a.id, [a.id, b.id], [item("Trà", 30000)], { rides: [ride(img, 30000, [c.id])] }));
    expect(r.status).toBe(400);
  });

  it("TC17.6 chuyến xe trỏ tới ảnh không thuộc hoá đơn → 400", async () => {
    const other = await newDraft();
    const foreignImg = (await addRide(other)).data.imageId;
    const id = await newDraft();
    const r = await a.client.put(`/bills/${id}`, billPayload(a.id, [a.id, b.id], [item("Trà", 30000)], { rides: [ride(foreignImg, 30000)] }));
    expect(r.status).toBe(400);
  });

  it("TC17.7 bỏ chuyến xe rồi lưu → ảnh xe bị dọn", async () => {
    const id = await newDraft();
    const img = (await addRide(id)).data.imageId;
    const p = billPayload(a.id, [a.id, b.id], [item("Trà", 30000)]);
    await a.client.put(`/bills/${id}`, { ...p, rides: [ride(img, 30000)] });
    expect((await a.client.fetchRaw(`/bills/${id}/rides/${img}`)).status).toBe(200);
    await a.client.put(`/bills/${id}`, p);
    expect((await a.client.fetchRaw(`/bills/${id}/rides/${img}`)).status).toBe(404);
  });

  it("TC17.8 người khác chụp xe cho nháp của mình → 404", async () => {
    const id = await newDraft();
    expect((await addRide(id, b.client)).status).toBe(404);
  });

  it("TC17.9 hoá đơn chỉ có tiền xe vẫn gửi được", async () => {
    const id = await newDraft();
    const img = (await addRide(id)).data.imageId;
    const r = await a.client.post(`/bills/${id}/send`, billPayload(a.id, [a.id, b.id], [], { rides: [ride(img, 40000, [a.id, b.id])] }));
    expect(r.status).toBe(200);
    expect(shareOf(r.data, b.id).amount).toBe(20000);
  });
});
