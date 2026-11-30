import "server-only";
import type { AiKey, AiProvider } from "@prisma/client";
import { AI_PROVIDER_ORDER, AI_PROVIDERS } from "@/lib/aiProviders";
import { decryptSecret, encryptSecret } from "../crypto";
import { notFound } from "../http";
import { prisma } from "../prisma";
import type { CreateAiKeyInput, UpdateAiKeyInput } from "../validators/ai";
import type { AiFailure } from "./billScan/failure";
import { checkKey, classifyError, modelFor } from "./billScan/providers";
import { getAiModels } from "./settings";

/** Key sai thì nghỉ 1 giờ cho đỡ gọi vô ích (admin bấm "Dùng lại" để thử ngay) */
const INVALID_KEY_PAUSE_MS = 60 * 60 * 1000;

function keyStatus(k: AiKey, now: Date) {
  if (!k.active) return "OFF" as const;
  if (k.exhaustedUntil && k.exhaustedUntil > now) return "PAUSED" as const;
  return "READY" as const;
}

/** Không bao giờ trả key thật về client — chỉ 4 ký tự cuối */
function toView(k: AiKey, now = new Date()) {
  return {
    id: k.id,
    provider: k.provider,
    label: k.label,
    last4: k.keyLast4,
    active: k.active,
    status: keyStatus(k, now),
    exhaustedUntil: k.exhaustedUntil?.toISOString() ?? null,
    lastError: k.lastError,
    lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
    usageCount: k.usageCount,
  };
}

/** Thứ tự dùng thật: hết key Gemini mới sang OpenRouter, trong mỗi nơi theo thứ tự admin xếp */
function byUseOrder<T extends { provider: AiProvider; sortOrder: number; id: number }>(keys: T[]): T[] {
  const rank = (p: AiProvider) => AI_PROVIDER_ORDER.indexOf(p);
  return [...keys].sort((a, b) => rank(a.provider) - rank(b.provider) || a.sortOrder - b.sortOrder || a.id - b.id);
}

export async function listAiKeys() {
  const keys = await prisma.aiKey.findMany();
  return byUseOrder(keys).map((k) => toView(k));
}

export async function createAiKey(input: CreateAiKeyInput) {
  const last = await prisma.aiKey.findFirst({ orderBy: { sortOrder: "desc" } });
  const key = await prisma.aiKey.create({
    data: {
      provider: input.provider,
      label: input.label,
      keyEncrypted: encryptSecret(input.apiKey),
      keyLast4: input.apiKey.slice(-4),
      sortOrder: (last?.sortOrder ?? 0) + 1,
    },
  });
  return toView(key);
}

export async function updateAiKey(id: number, input: UpdateAiKeyInput) {
  await findOrThrow(id);
  await prisma.aiKey.update({
    where: { id },
    data: {
      label: input.label,
      active: input.active,
      ...(input.resetExhausted ? { exhaustedUntil: null, lastError: null } : {}),
    },
  });
}

export async function deleteAiKey(id: number) {
  await findOrThrow(id);
  await prisma.aiKey.delete({ where: { id } });
}

/** Sắp lại thứ tự dùng key theo danh sách id */
export async function reorderAiKeys(ids: number[]) {
  await prisma.$transaction(ids.map((id, index) => prisma.aiKey.updateMany({ where: { id }, data: { sortOrder: index + 1 } })));
}

/** Thử key với model đang chọn của nơi cấp key (không tốn lượt đọc hoá đơn) */
export async function testAiKey(id: number) {
  const key = await findOrThrow(id);
  const model = modelFor(key.provider, await getAiModels());
  const apiKey = decryptSecret(key.keyEncrypted);
  if (!apiKey) {
    await prisma.aiKey.update({ where: { id }, data: { lastError: "Không giải mã được — JWT_SECRET đã đổi, nhập lại key" } });
    return { ok: false, message: "Không giải mã được key (JWT_SECRET đã đổi) — xoá và nhập lại key" };
  }
  const call = { provider: key.provider, apiKey, model };
  try {
    await checkKey(call);
    await prisma.aiKey.update({ where: { id }, data: { lastError: null } });
    return { ok: true, message: `Key ${AI_PROVIDERS[key.provider].name} dùng được với model ${model}` };
  } catch (err) {
    const failure = classifyError(call, err);
    if (failure.kind !== "MODEL") await markKeyFailed(id, failure);
    return { ok: false, message: failure.message };
  }
}

// ---------- Dùng khi đọc hoá đơn ----------

/** Key đang bật, không bị nghỉ, đã giải mã, theo thứ tự dùng (Gemini trước, OpenRouter sau) */
export async function usableAiKeys() {
  const now = new Date();
  const keys = byUseOrder(await prisma.aiKey.findMany({ where: { active: true } }));
  const usable = keys
    .filter((k) => keyStatus(k, now) === "READY")
    .map((k) => ({ id: k.id, provider: k.provider, label: k.label, apiKey: decryptSecret(k.keyEncrypted) }))
    .filter((k): k is { id: number; provider: AiProvider; label: string; apiKey: string } => k.apiKey !== null);
  return { total: keys.length, usable };
}

export async function markKeyUsed(id: number) {
  await prisma.aiKey.update({
    where: { id },
    data: { lastUsedAt: new Date(), usageCount: { increment: 1 }, lastError: null },
  });
}

/** Ghi nhận lỗi của key: hết lượt → nghỉ tới giờ reset; key sai → nghỉ 1 giờ */
export async function markKeyFailed(id: number, failure: AiFailure) {
  const pausedUntil =
    failure.kind === "QUOTA"
      ? failure.until
      : failure.kind === "INVALID_KEY"
        ? new Date(Date.now() + INVALID_KEY_PAUSE_MS)
        : null;
  await prisma.aiKey.update({
    where: { id },
    data: { lastError: failure.message.slice(0, 255), ...(pausedUntil ? { exhaustedUntil: pausedUntil } : {}) },
  });
}

async function findOrThrow(id: number) {
  const key = await prisma.aiKey.findUnique({ where: { id } });
  if (!key) throw notFound("Không tìm thấy key");
  return key;
}
