import { beforeAll, describe, expect, it } from "vitest";
import { adminClient, Client, db, registerUser, type NewUser } from "./support/client";

let admin: Client;
beforeAll(async () => {
  admin = await adminClient();
});

/** Mỗi test một phòng riêng (vòng quay theo phòng) + 2 thành viên */
async function freshRoom() {
  const joinCode = `W${Math.random().toString(36).slice(2, 9).toUpperCase().padEnd(7, "Q")}`;
  const r = await admin.post("/admin/rooms", { name: `Vòng quay ${Date.now() % 100000}`, joinCode });
  expect(r.status).toBe(201);
  const a = await registerUser("Minh", { roomCode: joinCode, fullName: "Hồ Tuấn Minh" });
  const b = await registerUser("Lan", { roomCode: joinCode, fullName: "Trần Thị Lan" });
  return { id: r.data.id as number, a, b };
}

const wheelOf = (u: NewUser | Client, roomId: number) => ("client" in u ? u.client : u).get(`/rooms/${roomId}/wheel`);
const add = (u: NewUser, roomId: number, text: string) => u.client.post(`/rooms/${roomId}/wheel`, { text });
const spin = (u: NewUser, roomId: number) => u.client.post(`/rooms/${roomId}/wheel/spin`);
/** Cho lần quay trước "quay xong" (bỏ qua 6 giây chờ) */
const finishSpins = (roomId: number) =>
  db.wheelSpin.updateMany({ where: { round: { roomId } }, data: { createdAt: new Date(Date.now() - 60_000) } });

describe("UC32 Vòng quay ý kiến", () => {
  it("TC32.1 ý kiến của một người hiện ngay ở máy người khác, kèm họ tên + biệt danh", async () => {
    const { id, a, b } = await freshRoom();
    expect((await wheelOf(b, id)).data).toMatchObject({ round: null, entries: [], spins: [] });
    const r = await add(a, id, "  Trà   đào cam sả ");
    expect(r.status).toBe(201);
    const seen = (await wheelOf(b, id)).data;
    expect(seen.entries).toHaveLength(1);
    expect(seen.entries[0]).toMatchObject({ text: "Trà đào cam sả", user: { id: a.id, fullName: "Hồ Tuấn Minh", displayName: "Minh" } });
    expect(Date.parse(seen.serverTime)).toBeGreaterThan(0);
  });

  it("TC32.2 dưới 2 ý kiến không quay được; ý kiến rỗng / quá dài bị chặn", async () => {
    const { id, a } = await freshRoom();
    expect((await spin(a, id)).error?.code).toBe("WHEEL_TOO_FEW");
    await add(a, id, "Bạc xỉu");
    expect((await spin(a, id)).error?.code).toBe("WHEEL_TOO_FEW");
    expect((await add(a, id, "   ")).status).toBe(400);
    expect((await add(a, id, "x".repeat(41))).status).toBe(400);
  });

  it("TC32.3 quay: lần 1, lần 2… máy chủ chọn ý kiến; đang quay thì người khác chờ", async () => {
    const { id, a, b } = await freshRoom();
    await add(a, id, "Trà sữa");
    await add(b, id, "Cà phê muối");
    const first = await spin(a, id);
    expect(first.status).toBe(200);
    const s1 = first.data.spins.at(-1);
    expect(s1).toMatchObject({ number: 1, entryCount: 2, spunBy: { id: a.id, displayName: "Minh" } });
    expect(["Trà sữa", "Cà phê muối"]).toContain(s1.entry.text);

    const busy = await spin(b, id);
    expect(busy.status).toBe(409);
    expect(busy.error?.code).toBe("WHEEL_BUSY");

    await finishSpins(id);
    const second = await spin(b, id);
    expect(second.data.spins.map((s: { number: number }) => s.number)).toEqual([1, 2]);
    // Người kia thấy cả 2 lần
    expect((await wheelOf(a, id)).data.spins.at(-1)).toMatchObject({ number: 2, spunBy: { id: b.id } });
  });

  it("TC32.4 trùng ý kiến của chính mình → 409; người khác cùng ý kiến vẫn được (thêm một ô)", async () => {
    const { id, a, b } = await freshRoom();
    await add(a, id, "Trà chanh");
    const dup = await add(a, id, "TRÀ  CHANH");
    expect(dup.status).toBe(409);
    expect(dup.error?.code).toBe("WHEEL_DUPLICATE");
    expect((await add(b, id, "Trà chanh")).status).toBe(201);
    expect((await wheelOf(a, id)).data.entries).toHaveLength(2);
  });

  it("TC32.5 mỗi người tối đa 5 ý kiến", async () => {
    const { id, a } = await freshRoom();
    for (const t of ["A1", "A2", "A3", "A4", "A5"]) expect((await add(a, id, t)).status).toBe(201);
    const r = await add(a, id, "A6");
    expect(r.status).toBe(400);
    expect(r.error?.code).toBe("WHEEL_MY_LIMIT");
  });

  it("TC32.6 chỉ người nhập hoặc admin bỏ được ý kiến; lịch sử vẫn giữ ý kiến đã trúng", async () => {
    const { id, a, b } = await freshRoom();
    const e1 = (await add(a, id, "Bánh tráng")).data.entries[0].id;
    const e2 = (await add(b, id, "Xôi")).data.entries[1].id;
    expect((await b.client.del(`/rooms/${id}/wheel/entries/${e1}`)).status).toBe(403);
    const won = (await spin(a, id)).data.spins[0].entry.id;
    await finishSpins(id);
    const mine = won === e1 ? a : b;
    expect((await mine.client.del(`/rooms/${id}/wheel/entries/${won}`)).status).toBe(200);
    const other = won === e1 ? e2 : e1;
    expect((await admin.del(`/rooms/${id}/wheel/entries/${other}`)).status).toBe(200);
    const w = (await wheelOf(a, id)).data;
    expect(w.entries).toEqual([]);
    expect(w.spins[0].entry).toMatchObject({ id: won, removed: true });
  });

  it("TC32.7 người ngoài phòng không xem / không thêm được (404)", async () => {
    const { id } = await freshRoom();
    const outsider = await registerUser("NgoaiVong");
    expect((await wheelOf(outsider, id)).status).toBe(404);
    expect((await add(outsider, id, "Lén")).status).toBe(404);
    expect((await admin.get(`/rooms/${id}/wheel`)).status).toBe(200);
  });

  it("TC32.8 vòng mới: xoá ý kiến khỏi vòng, các lần quay chuyển sang vòng trước", async () => {
    const { id, a, b } = await freshRoom();
    await add(a, id, "Phúc Long");
    await add(b, id, "Highlands");
    await spin(a, id);
    expect((await a.client.post(`/rooms/${id}/wheel/new-round`)).error?.code).toBe("WHEEL_BUSY");
    await finishSpins(id);
    const r = await b.client.post(`/rooms/${id}/wheel/new-round`);
    expect(r.status).toBe(200);
    expect(r.data).toMatchObject({ round: null, entries: [], spins: [] });
    expect(r.data.previous).toHaveLength(1);
    expect(r.data.previous[0].spins[0].number).toBe(1);
    // Thêm ý kiến → vòng mới, đếm lại từ lần 1
    await add(a, id, "Katinat");
    await add(b, id, "Gong Cha");
    expect((await spin(b, id)).data.spins.map((s: { number: number }) => s.number)).toEqual([1]);
  });

  it("TC32.9 vòng của hôm qua tự thành vòng trước", async () => {
    const { id, a, b } = await freshRoom();
    await add(a, id, "Hôm qua 1");
    await add(b, id, "Hôm qua 2");
    await spin(a, id);
    await db.wheelRound.updateMany({ where: { roomId: id }, data: { createdAt: new Date(Date.now() - 26 * 3600_000) } });
    const w = (await wheelOf(a, id)).data;
    expect(w.entries).toEqual([]);
    expect(w.previous).toHaveLength(1);
  });

  it("TC32.10 hai người thêm / quay cùng lúc: chỉ một vòng, chỉ một lần quay", async () => {
    const { id, a, b } = await freshRoom();
    const added = await Promise.all([add(a, id, "Cùng lúc A"), add(b, id, "Cùng lúc B")]);
    expect(added.map((r) => r.status)).toEqual([201, 201]);
    expect(await db.wheelRound.count({ where: { roomId: id } })).toBe(1);
    const spins = await Promise.all([spin(a, id), spin(b, id)]);
    expect(spins.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await db.wheelSpin.count({ where: { round: { roomId: id } } })).toBe(1);
  });
});
