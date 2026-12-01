import { beforeAll, describe, expect, it } from "vitest";
import { adminClient, db, registerUser, type Client, type NewUser } from "./support/client";

/**
 * UC43 Chủ phòng: mời người ra khỏi phòng (giữa ván bốc thăm thì lượt tự chuyển), admin phong chủ phòng.
 * Mã phòng sinh mới mỗi lần chạy để chạy lại nhiều lần trên cùng database test.
 */
const newCode = (prefix: string) => `${prefix}${Math.random().toString(36).slice(2, 9).toUpperCase()}`.slice(0, 12);

let admin: Client;
let owner: NewUser;
let a: NewUser;
let b: NewUser;
let c: NewUser;
let roomId: number;

type Room = { id: number; ownerId: number | null; isOwner: boolean; members: { id: number; isOwner: boolean }[] };
const roomOf = async (u: NewUser) => ((await u.client.get("/rooms")).data as Room[]).find((r) => r.id === roomId);
const notified = async (u: NewUser, text: string) =>
  ((await u.client.get("/notifications")).data.items as { message: string }[]).some((n) => n.message.includes(text));
const drawState = async (u: NewUser) => (await u.client.get(`/rooms/${roomId}/draw`)).data;
/** Lùi giờ lần bốc cuối → không phải chờ lá hiện cho cả bàn */
const skipWait = async () => {
  const game = await db.drawGame.findFirst({ where: { roomId, endedAt: null }, orderBy: { id: "desc" } });
  if (game) await db.drawGame.update({ where: { id: game.id }, data: { lastDrawAt: new Date(Date.now() - 60_000) } });
};
const pick = async (u: NewUser) => {
  const r = await u.client.post(`/rooms/${roomId}/draw/pick`);
  await skipWait();
  return r;
};

beforeAll(async () => {
  admin = await adminClient();
  await admin.put("/admin/room-fee", { amount: 0 });
  owner = await registerUser("Chu Phong");
  a = await registerUser("Khach A");
  b = await registerUser("Khach B");
  c = await registerUser("Khach C");
  const code = newCode("CHU");
  roomId = (await owner.client.post("/rooms", { kind: "DRAW", name: "Phòng chủ test", joinCode: code })).data.id;
  for (const u of [a, b, c]) await u.client.post("/rooms/join", { code });
  await owner.client.post(`/rooms/${roomId}/deck`, { contents: ["Lá một", "Lá hai", "Lá ba", "Lá bốn", "Lá năm", "Lá sáu"] });
});

describe("UC43 Chủ phòng", () => {
  it("TC43.1 người tự tạo phòng là chủ phòng; mọi người trong phòng thấy ai là chủ phòng", async () => {
    expect(await roomOf(owner)).toMatchObject({ ownerId: owner.id, isOwner: true });
    const seen = await roomOf(a);
    expect(seen?.isOwner).toBe(false);
    expect(seen?.members.find((m) => m.id === owner.id)?.isOwner).toBe(true);
  });

  it("TC43.2 giữa ván, chủ phòng mời người đang tới lượt ra → lượt chuyển cho người kế, số lá đã bốc giữ nguyên", async () => {
    const start = await owner.client.post(`/rooms/${roomId}/draw`);
    expect(start.data.game.order.map((p: { id: number }) => p.id)).toEqual([owner.id, a.id, b.id, c.id]);
    await pick(owner);
    await pick(a);
    expect((await drawState(c)).game.turnUserId).toBe(b.id);

    const r = await owner.client.del(`/rooms/${roomId}/members/${b.id}`);
    expect(r.status).toBe(200);
    const s = await drawState(c);
    expect(s.game).toMatchObject({ turnUserId: c.id, drawn: 2 });
    expect(s.game.order.map((p: { id: number }) => p.id)).toEqual([owner.id, a.id, c.id]);
    expect(s.myTurn).toBe(true);
    expect(await notified(c, "Tới lượt bạn bốc thăm ở Phòng chủ test")).toBe(true);

    expect(await notified(b, 'Chu Phong đã mời bạn ra khỏi phòng "Phòng chủ test"')).toBe(true);
    expect(await roomOf(b)).toBeUndefined();
    expect((await b.client.get(`/rooms/${roomId}/draw`)).status).toBe(404);
    expect((await pick(c)).data.game.turnUserId).toBe(owner.id);
  });

  it("TC43.3 thành viên thường không mời ai ra được; chủ phòng không tự mời mình; người đã ra → 404", async () => {
    expect((await a.client.del(`/rooms/${roomId}/members/${c.id}`)).status).toBe(403);
    const self = await owner.client.del(`/rooms/${roomId}/members/${owner.id}`);
    expect(self.status).toBe(400);
    expect(self.error?.code).toBe("KICK_SELF");
    expect((await owner.client.del(`/rooms/${roomId}/members/${b.id}`)).status).toBe(404);
  });

  it("TC43.4 admin phong người khác làm chủ phòng: quyền chuyển sang người mới; mời chủ cũ ra thì lá họ đã bốc vẫn ở lịch sử", async () => {
    expect((await owner.client.put(`/admin/rooms/${roomId}/owner`, { userId: a.id })).status).toBe(403);
    const notMember = await admin.put(`/admin/rooms/${roomId}/owner`, { userId: b.id });
    expect(notMember.status).toBe(400);
    expect(notMember.error?.code).toBe("NOT_MEMBER");

    expect((await admin.put(`/admin/rooms/${roomId}/owner`, { userId: a.id })).status).toBe(200);
    expect(await roomOf(a)).toMatchObject({ ownerId: a.id, isOwner: true });
    expect(await roomOf(owner)).toMatchObject({ ownerId: a.id, isOwner: false });
    expect(await notified(a, 'Admin đã phong bạn làm chủ phòng "Phòng chủ test"')).toBe(true);
    expect(await notified(owner, 'Admin đã phong Khach A làm chủ phòng "Phòng chủ test"')).toBe(true);
    expect((await a.client.get(`/rooms/${roomId}/deck`)).data.canEdit).toBe(true);
    expect((await owner.client.get(`/rooms/${roomId}/deck`)).data.canEdit).toBe(false);
    expect((await owner.client.del(`/rooms/${roomId}/members/${c.id}`)).status).toBe(403);

    // Đang tới lượt chủ cũ → mời ra thì tới lượt a
    expect((await drawState(a)).game.turnUserId).toBe(owner.id);
    expect((await a.client.del(`/rooms/${roomId}/members/${owner.id}`)).status).toBe(200);
    const s = await drawState(a);
    expect(s.game).toMatchObject({ turnUserId: a.id, drawn: 3 });
    const history = (await a.client.get(`/rooms/${roomId}/draw/history`)).data as { byPerson: { user: { id: number }; picks: unknown[] }[] };
    expect(history.byPerson.find((p) => p.user.id === owner.id)?.picks).toHaveLength(1);
  });

  it("TC43.5 admin bỏ chủ phòng ra khỏi phòng → phòng chưa có chủ phòng cho tới khi admin phong", async () => {
    expect((await admin.put(`/admin/rooms/${roomId}/members`, { memberIds: [c.id] })).status).toBe(200);
    expect(await roomOf(c)).toMatchObject({ ownerId: null, isOwner: false });
    expect((await drawState(c)).game).toMatchObject({ turnUserId: c.id });
  });
});
