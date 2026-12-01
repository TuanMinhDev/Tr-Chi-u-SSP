import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { adminClient, db, mainRoom, OK_KEY, OR_KEY, registerUser, setGemini, useAiKeys, type Client, type NewUser } from "./support/client";

/**
 * UC40 Tạo phòng (thành viên tự tạo, phí mở phòng) · UC41 Bộ bài · UC42 Bốc thăm theo lượt.
 * Mã phòng sinh mới mỗi lần chạy để chạy lại nhiều lần trên cùng database test.
 */
const newCode = (prefix: string) => `${prefix}${Math.random().toString(36).slice(2, 9).toUpperCase()}`.slice(0, 12);

let admin: Client;
let owner: NewUser;
let b: NewUser;
let c: NewUser;
let outsider: NewUser;
let roomId: number;
let joinCode: string;
let paidRoomId: number;
let paidCode: string;

type State = { myTurn: boolean; canStart: boolean; cardCount: number; game: null | { id: number; active: boolean; order: { id: number }[]; turnUserId: number | null; drawn: number; remaining: number; shuffleCount: number; lastPick: null | { turn: number; user: { id: number }; content: string; author: { id: number; displayName: string } | null } } };
const drawState = async (u: NewUser) => (await u.client.get(`/rooms/${roomId}/draw`)).data as State;
/** Lùi giờ lần bốc / xáo cuối của ván đang chơi → không phải chờ hết giờ hiện lá thật */
const skipWait = async () => {
  const game = await db.drawGame.findFirst({ where: { roomId, endedAt: null }, orderBy: { id: "desc" } });
  if (game) await db.drawGame.update({ where: { id: game.id }, data: { lastDrawAt: new Date(Date.now() - 60_000), lastShuffleAt: game.lastShuffleAt ? new Date(Date.now() - 60_000) : null } });
};

beforeAll(async () => {
  admin = await adminClient();
  const room = await mainRoom(admin);
  owner = await registerUser("Boc Chu", { roomCode: room.joinCode });
  b = await registerUser("Boc B");
  c = await registerUser("Boc C");
  outsider = await registerUser("Boc Ngoai");
  await admin.put("/admin/room-fee", { amount: 0 });
});

afterAll(async () => {
  await admin.put("/admin/room-fee", { amount: 0 });
});

describe("UC40 Tạo phòng bốc thăm, phí mở phòng", () => {
  it("TC40.1 phí 0: thành viên tự tạo phòng bốc thăm → mở ngay, người tạo ở trong phòng; vẫn giữ phòng chia tiền", async () => {
    joinCode = newCode("BOC");
    const r = await owner.client.post("/rooms", { kind: "DRAW", name: "Bốc thăm test", joinCode });
    expect(r.status).toBe(201);
    expect(r.data.approved).toBe(true);
    roomId = r.data.id;
    const rooms = (await owner.client.get("/rooms")).data as { id: number; kind: string; isOwner: boolean }[];
    expect(rooms.map((x) => x.kind).sort()).toEqual(["BILL", "DRAW"]);
    expect(rooms.find((x) => x.id === roomId)?.isOwner).toBe(true);
  });

  it("TC40.2 mỗi người một phòng mỗi loại: tạo / vào thêm phòng bốc thăm thứ hai → 400", async () => {
    const again = await owner.client.post("/rooms", { kind: "DRAW", name: "Phòng nữa", joinCode: newCode("BOX") });
    expect(again.status).toBe(400);
    expect(again.error?.code).toBe("ALREADY_IN_ROOM");
    expect((await b.client.post("/rooms/join", { code: joinCode })).status).toBe(200);
  });

  it("TC40.3 có phí: phòng chờ duyệt, chưa ai vào bằng mã được, chưa chơi được; báo đã chuyển → admin mở", async () => {
    await admin.put("/admin/room-fee", { amount: 50000 });
    paidCode = newCode("PHI");
    const r = await c.client.post("/rooms", { kind: "DRAW", name: "Phòng có phí", joinCode: paidCode });
    expect(r.status).toBe(201);
    expect(r.data.approved).toBe(false);
    paidRoomId = r.data.id;

    expect((await outsider.client.post("/rooms/join", { code: paidCode })).status).toBe(400);
    expect((await c.client.post(`/rooms/${paidRoomId}/deck`, { contents: ["Lá chờ duyệt"] })).status).toBe(201);
    const start = await c.client.post(`/rooms/${paidRoomId}/draw`);
    expect(start.status).toBe(400);
    expect(start.error?.code).toBe("ROOM_PENDING");

    const fee = await c.client.get(`/rooms/${paidRoomId}/fee`);
    expect(fee.data).toMatchObject({ amount: 50000, claimed: false, approved: false });
    expect((await outsider.client.get(`/rooms/${paidRoomId}/fee`)).status).toBe(403);
    expect((await c.client.post(`/rooms/${paidRoomId}/fee`)).data.claimed).toBe(true);

    const pending = (await admin.get("/admin/rooms/pending")).data as { id: number; feeClaimedAt: string | null }[];
    expect(pending.find((p) => p.id === paidRoomId)?.feeClaimedAt).toBeTruthy();
    expect((await c.client.post(`/admin/rooms/${paidRoomId}/approve`)).status).toBe(403);
    expect((await admin.post(`/admin/rooms/${paidRoomId}/approve`)).status).toBe(200);

    expect((await outsider.client.post("/rooms/join", { code: paidCode })).status).toBe(200);
    // b đã ở phòng bốc thăm khác
    const busy = await b.client.post("/rooms/join", { code: paidCode });
    expect(busy.status).toBe(400);
    expect(busy.error?.code).toBe("ALREADY_IN_ROOM");
  });

  it("TC40.5 mặc định phí 30.000đ, nhận vào BIDV 5180783890; admin đổi được tài khoản nhận", async () => {
    await db.appSetting.deleteMany({ where: { key: { in: ["room.fee", "room.feeAccount"] } } });
    expect((await admin.get("/admin/room-fee")).data).toMatchObject({
      amount: 30000,
      recipient: { bin: "970418", shortName: "BIDV", accountNo: "5180783890", accountName: "" },
    });
    expect((await admin.put("/admin/room-fee/account", { bankBin: "999999", accountNo: "12" })).status).toBe(400);
    expect((await b.client.put("/admin/room-fee/account", { bankBin: "970436", accountNo: "0071000888999" })).status).toBe(403);
    const changed = await admin.put("/admin/room-fee/account", { bankBin: "970436", accountNo: "0071000888999", accountName: "Trà Chiều SSP" });
    expect(changed.status).toBe(200);
    expect(changed.data.recipient).toMatchObject({ bin: "970436", accountNo: "0071000888999", accountName: "TRA CHIEU SSP" });
    await db.appSetting.deleteMany({ where: { key: "room.feeAccount" } });
    await admin.put("/admin/room-fee", { amount: 0 });
  });

  it("TC40.4 phòng bốc thăm không tạo hoá đơn được", async () => {
    const r = await owner.client.post("/bills", { roomId });
    expect(r.status).toBe(400);
    expect(r.error?.code).toBe("ROOM_NOT_BILL");
  });
});

describe("UC41 Bộ bài", () => {
  it("TC41.1 chủ phòng thêm nhiều lá; lá trống / trùng (khác hoa thường) bỏ qua", async () => {
    const r = await owner.client.post(`/rooms/${roomId}/deck`, { contents: ["Lá A", "lá a", "   ", "Lá B", "Lá C"] });
    expect(r.status).toBe(201);
    expect(r.data).toMatchObject({ added: 3, skipped: 2 });
    expect(r.data.deck.cards.map((x: { content: string }) => x.content)).toEqual(["Lá A", "Lá B", "Lá C"]);
  });

  it("TC41.2 ai trong phòng cũng thêm lá được; chỉ sửa / xoá lá mình thêm, chủ phòng sửa được mọi lá; người ngoài không thấy", async () => {
    const added = await b.client.post(`/rooms/${roomId}/deck`, { contents: ["Lá của B", "Lá A."] });
    expect(added.status).toBe(201);
    expect(added.data).toMatchObject({ added: 1, skipped: 1 });
    type Card = { id: number; content: string; canEdit: boolean; addedBy: { id: number; displayName: string } | null };
    const cards = added.data.deck.cards as Card[];
    const mine = cards.find((x) => x.content === "Lá của B")!;
    const ownerCard = cards.find((x) => x.content === "Lá A")!;
    expect(added.data.deck).toMatchObject({ canEdit: false, canAdd: true });
    expect(mine).toMatchObject({ canEdit: true, addedBy: { id: b.id, displayName: "Boc B" } });
    expect(ownerCard).toMatchObject({ canEdit: false, addedBy: { id: owner.id } });

    expect((await b.client.patch(`/rooms/${roomId}/deck/${ownerCard.id}`, { content: "B sửa lá chủ" })).status).toBe(403);
    expect((await b.client.del(`/rooms/${roomId}/deck/${ownerCard.id}`)).status).toBe(403);
    expect((await b.client.patch(`/rooms/${roomId}/deck/${mine.id}`, { content: "Lá của B sửa" })).status).toBe(200);
    expect((await owner.client.del(`/rooms/${roomId}/deck/${mine.id}`)).status).toBe(200);

    expect((await outsider.client.get(`/rooms/${roomId}/deck`)).status).toBe(404);
    expect((await outsider.client.post(`/rooms/${roomId}/deck`, { contents: ["Lá lạ"] })).status).toBe(404);
  });

  it("TC41.3 sửa và xoá một lá; sửa thành lá trùng → 400", async () => {
    const cards = (await owner.client.get(`/rooms/${roomId}/deck`)).data.cards as { id: number; content: string }[];
    const dup = await owner.client.patch(`/rooms/${roomId}/deck/${cards[1].id}`, { content: "lá a!" });
    expect(dup.status).toBe(400);
    expect(dup.error?.code).toBe("CARD_DUPLICATE");
    const edited = await owner.client.patch(`/rooms/${roomId}/deck/${cards[2].id}`, { content: "  Lá   C sửa " });
    expect(edited.data.cards[2].content).toBe("Lá C sửa");
    const removed = await owner.client.del(`/rooms/${roomId}/deck/${cards[2].id}`);
    expect(removed.data.cards).toHaveLength(2);
  });

  it("TC41.4 AI viết gợi ý: bỏ lá trùng / na ná với bộ, lá đang soạn, lá đã gợi ý cho người khác và với nhau; chưa thêm vào bộ", async () => {
    await useAiKeys(admin, [OK_KEY]);
    await setGemini({ cards: ["1. Hát một bài", "Lá A!", "Kể chuyện vui", "hát một bài", "Kể một chuyện vui", "Nhảy một điệu"] });
    const r = await owner.client.post(`/rooms/${roomId}/deck/suggest`, { topic: "Tiệc cuối năm", exclude: ["Nhảy một điệu"] });
    expect(r.status).toBe(200);
    expect(r.data.cards).toEqual(["Hát một bài", "Kể chuyện vui"]);
    expect((await owner.client.get(`/rooms/${roomId}/deck`)).data.cards).toHaveLength(2);
    // Người khác nhờ AI (cùng AI trả lời y hệt) → không nhận lại lá đã gợi ý cho chủ phòng
    const other = await b.client.post(`/rooms/${roomId}/deck/suggest`, { topic: "Tiệc" });
    expect(other.status).toBe(200);
    expect(other.data.cards).toEqual(["Nhảy một điệu"]);
    // Hết ý mới (mọi lá đều đã gợi ý cho ai đó trong phòng) → báo AI_EMPTY thay vì trả lá trùng
    const again = await owner.client.post(`/rooms/${roomId}/deck/suggest`, { topic: "Tiệc cuối năm" });
    expect(again.status).toBe(400);
    expect(again.error?.code).toBe("AI_EMPTY");
    expect((await outsider.client.post(`/rooms/${roomId}/deck/suggest`, { topic: "Tiệc" })).status).toBe(404);
    await setGemini({});
  });
});

describe("UC41b AI viết lá khi Gemini chậm", () => {
  it.skipIf(!process.env.AI_FIRST_TOKEN_TIMEOUT_MS)("TC41.5 Gemini chậm → chuyển ngay sang OpenRouter, vẫn ra lá (chủ đề có phạt rượu)", async () => {
    await useAiKeys(admin, [{ label: "Gemini chậm", apiKey: "AIzaSySLOW_key_for_e2e_000000001" }, OR_KEY]);
    await setGemini({ cards: ["Hít đất 5 cái", "Phạt một chén nhỏ hoặc hát một câu"] });
    const t0 = Date.now();
    const r = await owner.client.post(`/rooms/${roomId}/deck/suggest`, { topic: "Thử thách và phạt chén rượu" });
    expect(r.status).toBe(200);
    expect(r.data.cards).toEqual(["Hít đất 5 cái", "Phạt một chén nhỏ hoặc hát một câu"]);
    // Thử 3 model Gemini (lite, lite, model chính — mỗi cái 1,5 giây trong test) rồi sang OpenRouter
    expect(Date.now() - t0).toBeLessThan(8000);
    await useAiKeys(admin, [OK_KEY]);
    await setGemini({});
  });
});

describe("UC41c AI viết lá: model không nhận mức suy nghĩ ít", () => {
  it("TC41.6 Gemini báo không hỗ trợ suy nghĩ MINIMAL → tự hỏi lại kiểu thường, vẫn ra lá; key không bị ghi lỗi", async () => {
    const [key] = await useAiKeys(admin, [{ label: "Gemini không suy nghĩ ít", apiKey: "AIzaSyNOTHINK_key_for_e2e_00000001" }]);
    await setGemini({ cards: ["Kể tên 3 món ăn bạn ghét", "Đổi chỗ với người bên phải"] });
    const r = await owner.client.post(`/rooms/${roomId}/deck/suggest`, { topic: "Tiệc lớp" });
    expect(r.status).toBe(200);
    expect(r.data.cards).toEqual(["Kể tên 3 món ăn bạn ghét", "Đổi chỗ với người bên phải"]);
    const keys = (await admin.get("/admin/ai/keys")).data as { id: number; lastError: string | null }[];
    expect(keys.find((k) => k.id === key)?.lastError ?? null).toBeNull();
    await useAiKeys(admin, [OK_KEY]);
    await setGemini({});
  });
});

describe("UC42 Bốc thăm theo lượt", () => {
  beforeAll(async () => {
    await owner.client.post(`/rooms/${roomId}/deck`, { contents: ["Lá D"] });
  });

  it("TC42.1 bắt đầu: người bấm đi trước; người khác bốc → 403; bắt đầu lần nữa → 409", async () => {
    const r = await b.client.post(`/rooms/${roomId}/draw`);
    expect(r.status).toBe(200);
    expect(r.data.game.order.map((p: { id: number }) => p.id)).toEqual([b.id, owner.id]);
    expect(r.data.game).toMatchObject({ active: true, turnUserId: b.id, drawn: 0, remaining: 3 });
    expect(r.data.myTurn).toBe(true);
    expect((await owner.client.post(`/rooms/${roomId}/draw/pick`)).status).toBe(403);
    const again = await owner.client.post(`/rooms/${roomId}/draw`);
    expect(again.status).toBe(409);
    expect(again.error?.code).toBe("DRAW_IN_PROGRESS");
  });

  it("TC42.2 bốc xong lượt tự chuyển, người kế được báo; phải chờ lá hiện cho cả bàn rồi mới bốc tiếp", async () => {
    const r = await b.client.post(`/rooms/${roomId}/draw/pick`);
    expect(r.status).toBe(200);
    expect(r.data.game).toMatchObject({ drawn: 1, remaining: 2, turnUserId: owner.id });
    expect(r.data.game.lastPick.user.id).toBe(b.id);
    // Lá vừa bốc kèm người đã thêm lá; máy người khác hỏi lại cũng thấy y vậy (realtime)
    expect(r.data.game.lastPick.author).toMatchObject({ id: owner.id, displayName: "Boc Chu" });
    expect((await drawState(owner)).game?.lastPick).toMatchObject({ content: r.data.game.lastPick.content, author: { id: owner.id } });
    const notes = (await owner.client.get("/notifications")).data.items as { message: string }[];
    expect(notes.some((n) => n.message.includes("Tới lượt bạn bốc thăm ở Bốc thăm test"))).toBe(true);

    const busy = await owner.client.post(`/rooms/${roomId}/draw/pick`);
    expect(busy.status).toBe(409);
    expect(busy.error?.code).toBe("DRAW_BUSY");
    await skipWait();
    expect((await owner.client.post(`/rooms/${roomId}/draw/pick`)).data.game.turnUserId).toBe(b.id);
  });

  it("TC42.3 chỉ người tới lượt xáo được; xáo không đổi số lá; bốc lá cuối thì xong ván", async () => {
    await skipWait();
    expect((await owner.client.post(`/rooms/${roomId}/draw/shuffle`)).status).toBe(403);
    const s = await b.client.post(`/rooms/${roomId}/draw/shuffle`);
    expect(s.data.game).toMatchObject({ shuffleCount: 1, remaining: 1 });
    expect((await b.client.post(`/rooms/${roomId}/draw/pick`)).status).toBe(409);
    await skipWait();
    const last = await b.client.post(`/rooms/${roomId}/draw/pick`);
    expect(last.data.game).toMatchObject({ active: false, remaining: 0, drawn: 3 });
    expect(last.data.canStart).toBe(true);
  });

  it("TC42.4 lịch sử: theo người (đúng thứ tự lượt) và theo lượt; người ngoài phòng không xem được", async () => {
    const h = (await owner.client.get(`/rooms/${roomId}/draw/history`)).data;
    expect(h.picks.map((p: { turn: number }) => p.turn)).toEqual([3, 2, 1]);
    expect(h.picks.map((p: { content: string }) => p.content).sort()).toEqual(["Lá A", "Lá B", "Lá D"]);
    expect(h.byPerson.map((x: { user: { id: number }; picks: unknown[] }) => [x.user.id, x.picks.length])).toEqual([
      [b.id, 2],
      [owner.id, 1],
    ]);
    expect((await outsider.client.get(`/rooms/${roomId}/draw/history`)).status).toBe(404);
  });

  it("TC42.5 kết thúc ván sớm: chỉ chủ phòng / người bắt đầu ván", async () => {
    await owner.client.post(`/rooms/${roomId}/draw`);
    expect((await b.client.post(`/rooms/${roomId}/draw/end`)).status).toBe(403);
    const ended = await owner.client.post(`/rooms/${roomId}/draw/end`);
    expect(ended.data.game.active).toBe(false);
    expect((await drawState(b)).canStart).toBe(true);
  });
});
