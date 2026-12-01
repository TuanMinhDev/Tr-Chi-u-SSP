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
/** Chủ đề có rượu bia → mỗi lá là một thử thách, không làm được thì phạt uống (người dùng yêu cầu) */
const DRINKING_TOPIC = /rượu|bia|chén|nhậu|uống|cạn/iu;
const DRINKING_ANGLES = [
  "thử thách hành động / biểu diễn làm ngay tại bàn (hát, nhảy, bắt chước, làm động tác…)",
  "thử thách trả lời câu hỏi / kể chuyện / đoán / nói nhanh",
];
function splitBatches(count: number): number[] {
  const batches = Math.max(1, Math.ceil(count / BATCH_SIZE));
  return Array.from({ length: batches }, (_, i) => Math.floor(count / batches) + (i < count % batches ? 1 : 0));
}

/**
 * Viết lá bài: sáng tạo (mỗi lần một khác), Gemini suy nghĩ ít nhất. Gemini thử lần lượt các model "lite"
 * (config.cardAiModels — nhanh, ít quá tải) rồi model chính của admin; hết thì withAnyKey sang key dự phòng (OpenRouter).
 * Mỗi lần thử Gemini tối đa 10 giây (lần cuối khi không có dự phòng: 25 giây), OpenRouter 25 giây
 * → các lượt chạy song song, cả lần viết luôn dưới 60 giây (Vercel cắt ở 60 giây).
 */
const CARD_TEMPERATURE = 0.9;
const GEMINI_TRY_MS = 10_000;

/** Một lượt viết lá với một key: Gemini thử các model lần lượt (lỗi / quá tải / chậm thì model kế); OpenRouter gọi thẳng */
async function writeCards(call: AiCall, hasFallback: boolean, prompt: string) {
  const base = { temperature: CARD_TEMPERATURE, quickThinking: true };
  if (call.provider !== "GEMINI") return generateJson(call, [], prompt, cardsSchema, { ...base, timeoutMs: 25_000 });
  const models = [...new Set([...config.cardAiModels(), call.model])];
  let lastError: unknown;
  for (const [i, model] of models.entries()) {
    const last = i === models.length - 1;
    try {
      return await generateJson({ ...call, model }, [], prompt, cardsSchema, { ...base, timeoutMs: last && !hasFallback ? 25_000 : GEMINI_TRY_MS });
    } catch (err) {
      lastError = err;
    }
  }
  // Lỗi của lần thử cuối (model chính) để withAnyKey phân loại: hết lượt / key sai / chậm…
  throw lastError;
}

function buildPrompt(topic: string, count: number, avoid: string[], angle?: string) {
  return [
    "Bạn viết nội dung cho các lá bài của trò chơi bốc thăm theo lượt, chơi trong nhóm bạn bè / đồng nghiệp người Việt.",
    `Chủ đề: "${topic}".`,
    ...(DRINKING_TOPIC.test(topic)
      ? [
          `Viết đúng ${count} lá bài bằng tiếng Việt có dấu. MỖI lá là MỘT thử thách cụ thể làm ngay tại bàn trong khoảng 1 phút,`,
          'kèm hình phạt nếu không làm được, viết đúng một dạng: "<thử thách> — không làm được: uống N chén"',
          "(N là 1, 2 hoặc 3: thử thách càng khó thì phạt càng nhiều chén; cả lá tối đa 110 ký tự).",
          "Thử thách vui, làm được thật, không nguy hiểm, không thô tục, không đụng chạm quá đà; mỗi lần phạt không quá 3 chén.",
        ]
      : [
          `Viết đúng ${count} lá bài bằng tiếng Việt có dấu. Mỗi lá là một câu ngắn (tối đa 80 ký tự):`,
          "một việc vui để người bốc được lá đó làm, một phần quà, hoặc một quyền lợi nhỏ.",
          "Lịch sự, vui vẻ, không thô tục, không nguy hiểm.",
        ]),
    "Không đánh số đầu dòng.",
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
  const angles = DRINKING_TOPIC.test(topic) ? DRINKING_ANGLES : ANGLES;
  const results = await Promise.allSettled(
    batches.map((size, i) =>
      withAnyKey(
        (call, { hasFallback }) =>
          writeCards(call, hasFallback, buildPrompt(topic, size + extraFor(size), avoid, batches.length > 1 ? angles[i % angles.length] : undefined)),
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
