import { z } from "zod";
import { isValidIsoDate } from "@/lib/date";
import { foldExtrasIntoItems } from "./foldExtras";

/** Lỗi đọc hoá đơn có thông báo dễ hiểu cho người dùng */
export class ScanError extends Error {}

const itemJsonSchema = {
  type: "object",
  properties: {
    person: { type: "string", description: "Tên người trên đơn hàng nhóm, \"\" nếu không phải đơn nhóm" },
    name: { type: "string", description: "Tên món, \"\" nếu đơn nhóm không hiện tên món" },
    quantity: { type: "number" },
    listPrice: { type: "number", description: "Giá gốc bị gạch ngang cả dòng, 0 nếu không có" },
    salePrice: { type: "number", description: "Giá thật (giá nhỏ, không gạch) cả dòng, 0 nếu không thấy" },
    unitPrice: { type: "number" },
    amount: { type: "number", description: "Tiền phải trả của dòng — tính theo giá thật, không theo giá gạch" },
    portions: { type: "number", description: "Số ly / cốc / suất trong dòng (combo 2 ly = 2)" },
  },
  required: ["person", "name", "quantity", "listPrice", "salePrice", "unitPrice", "amount", "portions"],
  propertyOrdering: ["person", "name", "quantity", "listPrice", "salePrice", "unitPrice", "amount", "portions"],
};

/**
 * Khuôn JSON bắt AI trả về. `itemCount` đứng đầu để app hiện "Đã nhận ra 3/5 món" ngay khi đang đọc.
 * Không dùng null: thiếu thì để "" hoặc 0 cho dễ với mọi model.
 */
export const scanJsonSchema = {
  type: "object",
  properties: {
    itemCount: { type: "number", description: "Số dòng sẽ có trong items" },
    isGroupOrder: { type: "boolean", description: "true nếu là đơn hàng nhóm (mỗi người một dòng tiền)" },
    storeName: { type: "string" },
    billDate: { type: "string", description: "YYYY-MM-DD, \"\" nếu không thấy" },
    total: { type: "number", description: "Tổng cộng phải trả, 0 nếu không thấy" },
    items: { type: "array", items: itemJsonSchema },
    extras: {
      type: "array",
      items: {
        type: "object",
        properties: { name: { type: "string" }, amount: { type: "number" } },
        required: ["name", "amount"],
      },
    },
  },
  required: ["itemCount", "isGroupOrder", "storeName", "billDate", "total", "items", "extras"],
  propertyOrdering: ["itemCount", "isGroupOrder", "storeName", "billDate", "total", "items", "extras"],
};

/** Một dòng AI đọc được (dễ dãi: trường hỏng thì lấy mặc định) */
export const rawItemSchema = z.object({
  person: z.string().catch(""),
  name: z.string().catch(""),
  quantity: z.number().catch(1),
  listPrice: z.number().catch(0),
  salePrice: z.number().catch(0),
  unitPrice: z.number().catch(0),
  amount: z.number().catch(0),
  portions: z.number().catch(0),
});

const rawSchema = z.object({
  isGroupOrder: z.boolean().catch(false),
  storeName: z.string().catch(""),
  billDate: z.string().catch(""),
  items: z.array(rawItemSchema).catch([]),
  extras: z.array(z.object({ name: z.string().catch(""), amount: z.number().catch(0) })).catch([]),
  total: z.number().catch(0),
});

export interface ScannedItem {
  name: string;
  personName: string | null;
  quantity: number;
  unitPrice: number;
  /** Tiền dùng để chia (đơn nhóm: số Grab ghi trên thẻ người đó, đã gồm ship + ưu đãi) */
  amount: number;
  /** Giá gạch cả dòng (0 = không có) — chỉ để hiện */
  listPrice: number;
  /** Giá thật (giá nhỏ) cả dòng, trước ship / ưu đãi chung (0 = không rõ) — chỉ để hiện */
  salePrice: number;
  portions: number;
}

export interface ScannedBill {
  storeName: string | null;
  billDate: string | null;
  isGroupOrder: boolean;
  items: ScannedItem[];
  total: number;
}

const int = (n: number) => Math.round(Number.isFinite(n) ? n : 0);

/**
 * Chuẩn hoá 1 dòng: số nguyên đồng, tự tính thành tiền / đơn giá thiếu, đơn nhóm không tên món → "Phần của …".
 * Luôn tính theo GIÁ NHỎ: AI lỡ lấy giá gạch làm tiền (hoặc đảo hai giá) thì tự đổi lại.
 */
export function normalizeItem(raw: z.infer<typeof rawItemSchema>): ScannedItem {
  const quantity = Math.min(999, Math.max(1, int(raw.quantity)));
  let amount = Math.max(0, int(raw.amount));
  let unitPrice = Math.max(0, int(raw.unitPrice));
  if (amount === 0 && unitPrice > 0) amount = unitPrice * quantity;
  const personName = cleanPerson(raw.person) || null;
  const prices = personName
    ? groupPrices(amount, Math.max(0, int(raw.listPrice)), Math.max(0, int(raw.salePrice)))
    : itemPrices(amount, Math.max(0, int(raw.listPrice)), quantity);
  amount = prices.amount;
  if (personName || unitPrice === 0 || prices.swapped) unitPrice = Math.round(amount / quantity);
  const name = raw.name.trim().slice(0, 150) || (personName ? `Phần của ${personName}` : "Món không rõ tên");
  return {
    name,
    personName,
    quantity,
    unitPrice,
    amount,
    listPrice: prices.listPrice,
    salePrice: prices.salePrice,
    portions: Math.min(99, Math.max(1, int(raw.portions) || quantity)),
  };
}

/** "Phạm Thành Công(Trưởng nhóm)" → "Phạm Thành Công" */
function cleanPerson(person: string): string {
  return person.replace(/\(\s*trưởng nhóm\s*\)?/giu, "").replace(/\s+/g, " ").trim().slice(0, 100);
}

/**
 * Đơn thường: tiền = giá thật cả dòng. Giá gạch phải lớn hơn; nhỏ hơn tức là AI đảo hai giá (1 món) hoặc
 * ghi giá gạch của 1 phần (nhiều món) → sửa lại; không đoán được thì bỏ giá gạch.
 */
function itemPrices(amount: number, listPrice: number, quantity: number) {
  let swapped = false;
  if (listPrice > 0 && listPrice < amount) {
    if (quantity === 1) {
      [amount, listPrice] = [listPrice, amount];
      swapped = true;
    } else {
      listPrice = listPrice * quantity > amount ? listPrice * quantity : 0;
    }
  }
  if (listPrice <= amount) listPrice = 0;
  return { amount, listPrice, salePrice: amount, swapped };
}

/**
 * Đơn nhóm: tiền = số trên thẻ người đó (không thấy thì = giá thật). Giá gạch luôn lớn hơn giá thật — ngược
 * thì đảo lại; AI lấy đúng giá gạch làm tiền thì đổi sang giá thật.
 */
function groupPrices(amount: number, listPrice: number, salePrice: number) {
  if (listPrice > 0 && salePrice > listPrice) [listPrice, salePrice] = [salePrice, listPrice];
  if (listPrice <= salePrice) listPrice = 0;
  if (salePrice > 0 && (amount === 0 || (listPrice > 0 && amount === listPrice))) amount = salePrice;
  return { amount, listPrice, salePrice, swapped: false };
}

/**
 * Chuẩn hoá kết quả AI. Màn chia không còn phụ phí / giảm giá: phí ship, khuyến mãi… được
 * chia vào từng món theo tỷ lệ (đơn hàng nhóm Grab đã tính sẵn vào tiền từng người).
 */
export function normalizeScan(raw: unknown): ScannedBill {
  const parsed = rawSchema.safeParse(raw);
  if (!parsed.success) throw new ScanError("AI trả về dữ liệu không đúng khuôn, bạn nhập tay giúp nhé");
  const r = parsed.data;

  let items = r.items.map(normalizeItem).filter((it) => !it.name.startsWith("Món không rõ") || it.amount > 0);
  let extras = r.extras.map((e) => int(e.amount)).filter((a) => a !== 0);
  let total = Math.max(0, int(r.total));

  // Nhiều quán in giá theo nghìn đồng ("45" = 45.000đ): hoá đơn trà dưới 1.000đ là vô lý → nhân 1.000
  const biggest = Math.max(total, ...items.map((i) => i.amount));
  if (biggest > 0 && biggest < 1000) {
    items = items.map((i) => ({
      ...i,
      unitPrice: i.unitPrice * 1000,
      amount: i.amount * 1000,
      listPrice: i.listPrice * 1000,
      salePrice: i.salePrice * 1000,
    }));
    extras = extras.map((a) => a * 1000);
    total *= 1000;
  }

  return {
    storeName: r.storeName.trim().slice(0, 150) || null,
    billDate: isValidIsoDate(r.billDate.trim()) ? r.billDate.trim() : null,
    isGroupOrder: r.isGroupOrder,
    // Đơn nhóm có thẻ tiền từng người thì phí / ưu đãi đã nằm trong đó; chỉ có màn chi tiết món mới chia phí vào
    items: r.isGroupOrder && items.some((i) => i.amount !== i.salePrice) ? items : foldExtrasIntoItems(items, extras),
    total,
  };
}
