import "server-only";
import { randomInt } from "node:crypto";
import type { User } from "@prisma/client";
import { cleanCardText, DRAW_CARD_MAX, findSimilarCard } from "@/lib/draw";
import { badRequest } from "../../http";
import { config } from "../../config";
import { prisma } from "../../prisma";
import { StreamBrokenError } from "../billScan/failure";
import { withAnyKey } from "../billScan/keys";
import { generateJson, type AiCall } from "../billScan/providers";
import { ScanError } from "../billScan/schema";
import type { SuggestCardsInput } from "../../validators/draw";
import { assertCanAddCards, drawRoom, withDrawLock } from "./access";

/**
 * Nhờ AI (cùng bộ key Gemini / OpenRouter admin đã nhập) viết nội dung lá bài theo chủ đề.
 * Chỉ trả gợi ý — người thêm sửa / chọn lá nào ưng rồi mới thêm vào bộ (addCards).
 * Ai trong phòng cũng dùng được; gợi ý không trùng / na ná lá đã có trong bộ, lá người đó đang soạn dở,
 * và lá AI đã gợi ý cho BẤT KỲ AI trong phòng trong 24 giờ qua (bảng DrawIdea) — mỗi người nhận lá khác nhau.
 */
const cardsSchema = {
  type: "object",
  properties: { cards: { type: "array", items: { type: "string", description: "Nội dung một lá bài, một câu ngắn" } } },
  required: ["cards"],
};

/** Lá AI đã gợi ý được nhớ bấy lâu để người sau (và chính mình) không nhận lại */
const IDEA_KEEP_MS = 24 * 3_600_000;

/** Xin dư vài lá (⅓ số lá, ít nhất 2): lá nào trùng / na ná lá đã có thì bỏ, vẫn đủ số lá */
const extraFor = (count: number) => Math.max(2, Math.ceil(count / 3));

/**
 * Chia thành vài lượt gọi AI chạy SONG SONG, mỗi lượt một kiểu lá riêng (đỡ trùng nhau, một lượt lỗi vẫn có lá):
 * 20 lá → 10 + 10. Không chia nhỏ hơn để mỗi lần bấm ít lượt gọi (gói miễn phí giới hạn số lần mỗi phút).
 */
const BATCH_SIZE = 10;
const ANGLES = [
  "thử thách / hành động vui làm ngay tại bàn, hoặc câu hỏi để trả lời / kể chuyện",
  "phần quà, quyền lợi nhỏ hoặc hình phạt nhẹ",
];
function splitBatches(count: number): number[] {
  const batches = Math.max(1, Math.ceil(count / BATCH_SIZE));
  return Array.from({ length: batches }, (_, i) => Math.floor(count / batches) + (i < count % batches ? 1 : 0));
}

/**
 * Viết lá bài: sáng tạo (mỗi lần một khác), Gemini suy nghĩ ít nhất, dùng model "lite" (config.cardAiModel) cho nhanh;
 * model lite lỗi thì thử model chính của admin, rồi mới tới key dự phòng (OpenRouter).
 * Hạn giờ: lite 12 giây · model chính 12 giây (có dự phòng) / 30 giây (không) · OpenRouter 25 giây
 * → các lượt chạy song song, cả lần viết luôn dưới 50 giây (Vercel cắt ở 60 giây).
 */
const CARD_TEMPERATURE = 0.9;
const LITE_TIMEOUT_MS = 12_000;
function cardTimeoutMs(provider: AiCall["provider"], hasFallback: boolean) {
  if (provider === "OPENROUTER") return 25_000;
  return hasFallback ? 12_000 : 30_000;
}

/** Một lượt viết lá với một key: Gemini thử model lite trước, lỗi thì model chính; OpenRouter gọi thẳng */
function writeCards(call: AiCall, hasFallback: boolean, prompt: string) {
  const opts = { temperature: CARD_TEMPERATURE, timeoutMs: cardTimeoutMs(call.provider, hasFallback), quickThinking: true };
  const lite = config.cardAiModel();
  if (call.provider !== "GEMINI" || call.model === lite) return generateJson(call, [], prompt, cardsSchema, opts);
  return generateJson({ ...call, model: lite }, [], prompt, cardsSchema, { ...opts, timeoutMs: LITE_TIMEOUT_MS }).catch(() =>
    generateJson(call, [], prompt, cardsSchema, opts),
  );
}

function buildPrompt(topic: string, count: number, avoid: string[], angle?: string) {
  return [
    "Bạn viết nội dung cho các lá bài của trò chơi bốc thăm theo lượt, chơi trong nhóm bạn bè / đồng nghiệp người Việt.",
    `Chủ đề: "${topic}".`,
    `Viết đúng ${count} lá bài bằng tiếng Việt có dấu. Mỗi lá là một câu ngắn (tối đa 80 ký tự):`,
    "một việc vui để người bốc được lá đó làm, một phần quà, hoặc một quyền lợi nhỏ.",
    "Lịch sự, vui vẻ, không thô tục, không nguy hiểm, không đánh số đầu dòng.",
    "Chủ đề có rượu bia (vd phạt uống) thì được viết, nhưng chỉ phạt nhẹ (một chén / một ngụm), không ép uống nhiều,",
    "và xen thêm thử thách vui không cần uống để ai không uống được vẫn chơi được.",
    angle ? `Lần này chỉ viết kiểu lá: ${angle} (vẫn đúng chủ đề).` : "",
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
  const since = new Date(Date.now() - IDEA_KEEP_MS);
  const [deck, ideas] = await Promise.all([
    prisma.drawCard.findMany({ where: { roomId }, select: { content: true } }),
    prisma.drawIdea.findMany({ where: { roomId, createdAt: { gte: since } }, select: { content: true }, orderBy: { id: "asc" } }),
  ]);
  const drafts = exclude.map(cleanCardText).filter(Boolean);
  // Lá gần đây xếp cuối: prompt chỉ gửi 80 lá cuối cho AI tránh
  const avoid = [...deck.map((c) => c.content), ...ideas.map((i) => i.content), ...drafts];

  // Các lượt chạy song song; lượt nào lỗi thì bỏ, còn ít nhất một lượt có lá là được
  const batches = splitBatches(count);
  const results = await Promise.allSettled(
    batches.map((size, i) =>
      withAnyKey(
        (call, { hasFallback }) =>
          writeCards(call, hasFallback, buildPrompt(topic, size + extraFor(size), avoid, batches.length > 1 ? ANGLES[i % ANGLES.length] : undefined)),
        "deck-ai",
      ),
    ),
  );
  const done = results.filter((r): r is PromiseFulfilledResult<unknown> => r.status === "fulfilled").map((r) => r.value);
  if (done.length === 0) {
    const err = (results[0] as PromiseRejectedResult).reason as unknown;
    if (err instanceof ScanError || err instanceof StreamBrokenError) {
      // Lỗi chung của phần đọc ảnh có nhắc "hoá đơn" → nói lại cho đúng việc đang làm
      const message = /hoá đơn|nhập tay|nhập số tiền/.test(err.message) && !/key AI/.test(err.message)
        ? "AI chưa viết được lá bài, thử lại hoặc tự gõ nhé"
        : err.message.replace(" hoặc nhập tay", " hoặc tự gõ lá bài");
      throw badRequest(message, "AI_FAILED");
    }
    throw err;
  }

  const list = done.flatMap((raw) => (Array.isArray((raw as { cards?: unknown })?.cards) ? (raw as { cards: unknown[] }).cards : []));
  const candidates = list
    .filter((item): item is string => typeof item === "string")
    .map((item) => cleanCardText(item.replace(/^\s*(\d+[.)]|[-•*])\s*/, "")))
    .filter((text) => text && text.length <= DRAW_CARD_MAX);

  // Chốt trong khoá phòng: AI chạy lâu, người khác có thể vừa nhận gợi ý / vừa thêm lá → đọc lại rồi mới lọc + ghi nhớ.
  // Hai người bấm cùng lúc vẫn không nhận lá giống nhau.
  const cards = await withDrawLock(roomId, async (tx) => {
    await tx.drawIdea.deleteMany({ where: { roomId, createdAt: { lt: since } } });
    const [deckNow, ideasNow] = await Promise.all([
      tx.drawCard.findMany({ where: { roomId }, select: { content: true } }),
      tx.drawIdea.findMany({ where: { roomId, createdAt: { gte: since } }, select: { content: true } }),
    ]);
    const seen = [...deckNow.map((c) => c.content), ...ideasNow.map((i) => i.content), ...drafts];
    const picked: string[] = [];
    for (const text of candidates) {
      if (findSimilarCard(text, seen)) continue;
      seen.push(text);
      picked.push(text);
      if (picked.length >= count) break;
    }
    if (picked.length > 0) await tx.drawIdea.createMany({ data: picked.map((content) => ({ roomId, userId: viewer.id, content })) });
    return picked;
  });
  if (cards.length === 0) throw badRequest("AI chưa viết được lá nào mới, thử chủ đề khác nhé", "AI_EMPTY");
  return { topic, cards };
}
