import "server-only";
import type { User } from "@prisma/client";
import { cleanCardText, DRAW_CARD_MAX, DRAW_DECK_MAX, findSimilarCard } from "@/lib/draw";
import { badRequest, notFound } from "../../http";
import { prisma } from "../../prisma";
import { assertCanAddCards, assertCanEditCard, canEditCard, canEditDeck, drawRoom, withDrawLock } from "./access";

/** Bộ bài của phòng: mỗi lá một dòng theo thứ tự thêm, kèm ai thêm và người xem sửa được lá nào */
export async function getDeck(viewer: User, roomId: number) {
  const room = await drawRoom(viewer, roomId);
  const cards = await prisma.drawCard.findMany({
    where: { roomId },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: { id: true, content: true, createdById: true, createdBy: { select: { id: true, displayName: true } } },
  });
  return {
    roomId,
    name: room.name,
    /** Chủ phòng / admin: sửa được mọi lá */
    canEdit: canEditDeck(viewer, room),
    /** Ai trong phòng cũng thêm lá được */
    canAdd: !room.archived,
    approved: room.approvedAt !== null,
    max: DRAW_DECK_MAX,
    cards: cards.map((c) => ({ id: c.id, content: c.content, addedBy: c.createdBy, canEdit: !room.archived && canEditCard(viewer, room, c) })),
  };
}

/**
 * Thêm nhiều lá (tự gõ hoặc AI viết rồi sửa). Lá trống / quá dài / trùng hoặc na ná lá đã có thì bỏ qua.
 * Chạy trong khoá theo phòng: hai người cùng thêm một lúc không ra hai lá trùng nhau.
 */
export async function addCards(viewer: User, roomId: number, contents: string[]) {
  const room = await drawRoom(viewer, roomId);
  assertCanAddCards(room);
  const added = await withDrawLock(roomId, async (tx) => {
    const existing = await tx.drawCard.findMany({ where: { roomId }, select: { content: true, sortOrder: true } });
    const seen = existing.map((c) => c.content);
    const fresh: string[] = [];
    for (const raw of contents) {
      const text = cleanCardText(raw);
      if (!text || text.length > DRAW_CARD_MAX || findSimilarCard(text, seen)) continue;
      seen.push(text);
      fresh.push(text);
    }
    if (existing.length + fresh.length > DRAW_DECK_MAX) {
      throw badRequest(`Bộ bài tối đa ${DRAW_DECK_MAX} lá — đang có ${existing.length} lá`, "DECK_FULL");
    }
    const start = existing.reduce((max, c) => Math.max(max, c.sortOrder), 0) + 1;
    if (fresh.length > 0) {
      await tx.drawCard.createMany({ data: fresh.map((content, i) => ({ roomId, content, sortOrder: start + i, createdById: viewer.id })) });
    }
    return fresh.length;
  });
  return { added, skipped: contents.length - added, deck: await getDeck(viewer, roomId) };
}

async function cardOf(roomId: number, cardId: number) {
  const card = await prisma.drawCard.findFirst({ where: { id: cardId, roomId } });
  if (!card) throw notFound("Lá bài không còn trong bộ");
  return card;
}

export async function updateCard(viewer: User, roomId: number, cardId: number, content: string) {
  const room = await drawRoom(viewer, roomId);
  assertCanEditCard(viewer, room, await cardOf(roomId, cardId));
  const others = await prisma.drawCard.findMany({ where: { roomId, id: { not: cardId } }, select: { content: true } });
  const twin = findSimilarCard(content, others.map((c) => c.content));
  if (twin) throw badRequest(`Bộ bài đã có lá giống vậy: “${twin}”`, "CARD_DUPLICATE");
  await prisma.drawCard.update({ where: { id: cardId }, data: { content } });
  return getDeck(viewer, roomId);
}

/** Xoá lá khỏi bộ. Ván đang chơi tự bỏ qua lá đã xoá; lịch sử bốc vẫn giữ nội dung lúc bốc */
export async function deleteCard(viewer: User, roomId: number, cardId: number) {
  const room = await drawRoom(viewer, roomId);
  assertCanEditCard(viewer, room, await cardOf(roomId, cardId));
  await prisma.drawCard.delete({ where: { id: cardId } });
  return getDeck(viewer, roomId);
}
