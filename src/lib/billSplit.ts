/**
 * Phép chia tiền hoá đơn — hàm thuần, dùng chung:
 * - trình duyệt: xem trước mỗi người trả bao nhiêu ngay khi sửa
 * - server: tính lại khi chốt & gửi (không tin số từ trình duyệt)
 *
 * Quy tắc:
 * - Chia đều: tổng (món + phụ phí/giảm giá) chia theo số phần — mỗi người 1 phần, ai trả hộ bạn thì 2 phần
 *   (4 người, Lan 2 phần → chia 5, Lan trả 2/5); riêng tiền xe chỉ chia cho người đi chuyến đó.
 * - Chia theo món: mỗi món chia theo số phần mỗi người lấy (combo 3 ly: Lan 2, Hùng 1 → 2/3 và 1/3);
 *   món chưa chọn ai thì chia đều cho cả nhóm. Phụ phí/giảm giá phân bổ theo tỷ lệ tiền món.
 * - Làm tròn mỗi người XUỐNG `roundTo` (app dùng 1đ = đúng đến từng đồng) nên người nợ không bao giờ trả dư:
 *   người trả quán có chia thì gánh phần lẻ còn lại; không chia thì phần lẻ cộng dần cho người có số lẻ lớn nhất
 *   để tổng thu đúng bằng tổng hoá đơn.
 */
import { floorToUnit, sum } from "./money";

export type SplitMode = "EQUAL" | "ITEMS";

/** Người lấy món và lấy mấy phần (ly / cốc / suất) */
export interface ItemEater {
  userId: number;
  portions: number;
}

export interface SplitInput {
  mode: SplitMode;
  participantIds: number[];
  payerId: number;
  /** Chia đều: ai trả mấy phần (không có = 1 phần). Chia theo món thì bỏ qua — đã chọn số phần từng món */
  parts?: { userId: number; parts: number }[];
  /** `ride`: tiền xe — kể cả khi chia đều, chỉ chia cho người đi chuyến đó (eaters) */
  items: { amount: number; eaters: ItemEater[]; ride?: boolean }[];
  /** Phụ phí (dương) / giảm giá (âm) */
  extras: { amount: number }[];
  roundTo: number;
}

export interface SplitShare {
  userId: number;
  /** Phần tiền món, chưa tính phụ phí/giảm giá */
  itemsAmount: number;
  /** Phần phụ phí/giảm giá được phân bổ */
  extrasAmount: number;
  /** Số chính xác trước khi làm tròn */
  exact: number;
  /** Số phải trả sau làm tròn */
  amount: number;
}

export interface SplitResult {
  itemsTotal: number;
  extrasTotal: number;
  grandTotal: number;
  shares: SplitShare[];
  /** Tổng người trả hoá đơn sẽ nhận lại từ những người khác */
  toCollect: number;
}

export class SplitError extends Error {}

type Amounts = Map<number, number>;

export function splitBill(input: SplitInput): SplitResult {
  const ids = [...new Set(input.participantIds)];
  if (ids.length === 0) throw new SplitError("Chọn ít nhất 1 người tham gia");

  const itemsTotal = sum(input.items.map((i) => i.amount));
  const extrasTotal = sum(input.extras.map((e) => e.amount));
  const grandTotal = itemsTotal + extrasTotal;
  if (grandTotal < 0) throw new SplitError("Tổng tiền đang âm — kiểm tra lại dòng giảm giá");

  const weights = partWeights(input.mode, ids, input.parts ?? []);
  const itemPart = allocateItems(input.mode, ids, weights, input.items);
  const extraPart = allocateExtras(ids, weights, itemPart, itemsTotal, extrasTotal);
  const exact: Amounts = new Map(ids.map((id) => [id, get(itemPart, id) + get(extraPart, id)]));
  const rounded = roundShares(ids, exact, input.payerId, grandTotal, Math.max(1, input.roundTo));

  const shares = ids.map((id) => ({
    userId: id,
    itemsAmount: get(itemPart, id),
    extrasAmount: get(extraPart, id),
    exact: get(exact, id),
    amount: get(rounded, id),
  }));
  const toCollect = sum(shares.filter((s) => s.userId !== input.payerId).map((s) => s.amount));
  return { itemsTotal, extrasTotal, grandTotal, shares, toCollect };
}

function get(map: Amounts, id: number): number {
  return map.get(id) ?? 0;
}

/** Số phần mỗi người: chia đều thì theo `parts` (tối thiểu 1), chia theo món thì ai cũng 1 */
function partWeights(mode: SplitMode, ids: number[], parts: NonNullable<SplitInput["parts"]>): Amounts {
  const weights: Amounts = new Map(ids.map((id) => [id, 1]));
  if (mode !== "EQUAL") return weights;
  for (const p of parts) {
    if (weights.has(p.userId) && Number.isInteger(p.parts) && p.parts >= 1) weights.set(p.userId, p.parts);
  }
  return weights;
}

/** Chia `amount` cho cả nhóm theo số phần */
function addByWeight(part: Amounts, weights: Amounts, amount: number) {
  const total = sum([...weights.values()]);
  for (const [id, w] of weights) part.set(id, get(part, id) + (amount * w) / total);
}

function allocateItems(mode: SplitMode, ids: number[], weights: Amounts, items: SplitInput["items"]): Amounts {
  const part: Amounts = new Map(ids.map((id) => [id, 0]));
  if (mode === "EQUAL") {
    // Chia đều: món gộp chung chia theo số phần mỗi người; tiền xe vẫn chỉ chia cho người đi chuyến đó
    let pooled = 0;
    for (const item of items) {
      const riders = item.ride ? mergeEaters(item.eaters.filter((e) => part.has(e.userId) && e.portions > 0)) : [];
      if (riders.length === 0) {
        pooled += item.amount;
        continue;
      }
      const totalPortions = sum(riders.map((e) => e.portions));
      for (const e of riders) part.set(e.userId, get(part, e.userId) + (item.amount * e.portions) / totalPortions);
    }
    addByWeight(part, weights, pooled);
    return part;
  }
  for (const item of items) {
    const eaters = mergeEaters(item.eaters.filter((e) => part.has(e.userId) && e.portions > 0));
    if (eaters.length === 0) {
      for (const id of ids) part.set(id, get(part, id) + item.amount / ids.length);
      continue;
    }
    const totalPortions = sum(eaters.map((e) => e.portions));
    for (const e of eaters) part.set(e.userId, get(part, e.userId) + (item.amount * e.portions) / totalPortions);
  }
  return part;
}

/** Gộp các dòng trùng người (cộng số phần) */
function mergeEaters(eaters: ItemEater[]): ItemEater[] {
  const merged = new Map<number, number>();
  for (const e of eaters) merged.set(e.userId, (merged.get(e.userId) ?? 0) + e.portions);
  return [...merged].map(([userId, portions]) => ({ userId, portions }));
}

function allocateExtras(ids: number[], weights: Amounts, itemPart: Amounts, itemsTotal: number, extrasTotal: number): Amounts {
  if (itemsTotal <= 0) {
    const part: Amounts = new Map();
    addByWeight(part, weights, extrasTotal);
    return part;
  }
  return new Map(ids.map((id) => [id, (extrasTotal * get(itemPart, id)) / itemsTotal]));
}

/** Sai số của phép chia số thực (vd 69999.99999999) không được làm mất 1đ khi làm tròn xuống */
const EPSILON = 1e-6;

function roundShares(ids: number[], exact: Amounts, payerId: number, grandTotal: number, unit: number): Amounts {
  const amounts: Amounts = new Map(ids.map((id) => [id, Math.max(0, floorToUnit(get(exact, id) + EPSILON, unit))]));

  // Người trả quán có chia: nhận phần còn lại (≥ phần chính xác của họ vì người khác đã làm tròn xuống)
  if (ids.includes(payerId)) {
    const others = sum(ids.filter((id) => id !== payerId).map((id) => get(amounts, id)));
    return amounts.set(payerId, grandTotal - others);
  }

  // Người trả quán không chia: cộng từng `unit` cho người có phần lẻ lớn nhất tới khi tổng khớp hoá đơn
  let left = Math.round((grandTotal - sum([...amounts.values()])) / unit);
  const byFraction = [...ids].sort((a, b) => get(exact, b) - get(amounts, b) - (get(exact, a) - get(amounts, a)) || a - b);
  for (let i = 0; left > 0 && byFraction.length > 0; i++, left--) {
    const id = byFraction[i % byFraction.length];
    amounts.set(id, get(amounts, id) + unit);
  }
  return amounts;
}
