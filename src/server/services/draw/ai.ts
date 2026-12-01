import "server-only";
import { randomInt } from "node:crypto";
import type { User } from "@prisma/client";
import { cleanCardText, DRAW_CARD_MAX, findSimilarCard } from "@/lib/draw";
import { badRequest } from "../../http";
import { prisma } from "../../prisma";
import { StreamBrokenError } from "../billScan/failure";
import { withAnyKey } from "../billScan/keys";
import { generateJson } from "../billScan/providers";
import { ScanError } from "../billScan/schema";
import type { SuggestCardsInput } from "../../validators/draw";
import { assertCanAddCards, drawRoom } from "./access";

/**
 * Nhờ AI (cùng bộ key Gemini / OpenRouter admin đã nhập) viết nội dung lá bài theo chủ đề.
 * Chỉ trả gợi ý — người thêm sửa / chọn lá nào ưng rồi mới thêm vào bộ (addCards).
 * Ai trong phòng cũng dùng được; gợi ý không trùng / na ná lá đã có trong bộ hay lá người đó đang soạn dở.
 */
const cardsSchema = {
  type: "object",
  properties: { cards: { type: "array", items: { type: "string", description: "Nội dung một lá bài, một câu ngắn" } } },
  required: ["cards"],
};

/** Xin dư vài lá: lá nào trùng / na ná lá đã có thì bỏ, vẫn đủ số lá */
const EXTRA = 4;

function buildPrompt(topic: string, count: number, avoid: string[]) {
  return [
    "Bạn viết nội dung cho các lá bài của trò chơi bốc thăm theo lượt, chơi trong nhóm bạn bè / đồng nghiệp người Việt.",
    `Chủ đề: "${topic}".`,
    `Viết đúng ${count} lá bài bằng tiếng Việt có dấu. Mỗi lá là một câu ngắn (tối đa 80 ký tự):`,
    "một việc vui để người bốc được lá đó làm, một phần quà, hoặc một quyền lợi nhỏ.",
    "Lịch sự, vui vẻ, không thô tục, không nguy hiểm, không ép uống rượu bia, không đánh số đầu dòng.",
    avoid.length > 0 ? `Các lá đã có (KHÔNG viết lại, KHÔNG viết ý na ná, mỗi lá mới phải là một ý khác hẳn): ${avoid.slice(-80).join(" | ")}.` : "",
    "Các lá trong lần này cũng phải khác ý nhau.",
    `Mã lần viết ${randomInt(1_000_000)} — mỗi lần hãy viết các ý khác nhau.`,
    'Trả về JSON dạng {"cards": ["...", "..."]}.',
  ]
    .filter(Boolean)
    .join("\n");
}

export async function suggestCards(viewer: User, roomId: number, { topic, count, exclude }: SuggestCardsInput) {
  const room = await drawRoom(viewer, roomId);
  assertCanAddCards(room);
  const deck = (await prisma.drawCard.findMany({ where: { roomId }, select: { content: true } })).map((c) => c.content);
  const avoid = [...deck, ...exclude.map(cleanCardText).filter(Boolean)];

  let raw: unknown;
  try {
    raw = await withAnyKey((call) => generateJson(call, [], buildPrompt(topic, count + EXTRA, avoid), cardsSchema), "deck-ai");
  } catch (err) {
    if (err instanceof ScanError || err instanceof StreamBrokenError) {
      // Lỗi chung của phần đọc ảnh có nhắc "hoá đơn" → nói lại cho đúng việc đang làm
      const message = /hoá đơn|nhập tay|nhập số tiền/.test(err.message) && !/key AI/.test(err.message)
        ? "AI chưa viết được lá bài, thử lại hoặc tự gõ nhé"
        : err.message.replace(" hoặc nhập tay", " hoặc tự gõ lá bài");
      throw badRequest(message, "AI_FAILED");
    }
    throw err;
  }

  const seen = [...avoid];
  const list = Array.isArray((raw as { cards?: unknown })?.cards) ? ((raw as { cards: unknown[] }).cards) : [];
  const cards: string[] = [];
  for (const item of list) {
    if (typeof item !== "string") continue;
    const text = cleanCardText(item.replace(/^\s*(\d+[.)]|[-•*])\s*/, ""));
    if (!text || text.length > DRAW_CARD_MAX || findSimilarCard(text, seen)) continue;
    seen.push(text);
    cards.push(text);
    if (cards.length >= count) break;
  }
  if (cards.length === 0) throw badRequest("AI chưa viết được lá nào mới, thử chủ đề khác nhé", "AI_EMPTY");
  return { topic, cards };
}
