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
    unitPrice: { type: "number" },
    amount: { type: "number" },
    portions: { type: "number", description: "Số ly / cốc / suất trong dòng (combo 2 ly = 2)" },
  },
  required: ["person", "name", "quantity", "unitPrice", "amount", "portions"],
  propertyOrdering: ["person", "name", "quantity", "unitPrice", "amount", "portions"],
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
  amount: number;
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

/** Chuẩn hoá 1 dòng: số nguyên đồng, tự tính thành tiền / đơn giá thiếu, đơn nhóm không tên món → "Phần của …" */
export function normalizeItem(raw: z.infer<typeof rawItemSchema>): ScannedItem {
  const quantity = Math.min(999, Math.max(1, int(raw.quantity)));
  let amount = Math.max(0, int(raw.amount));
  let unitPrice = Math.max(0, int(raw.unitPrice));
  if (amount === 0 && unitPrice > 0) amount = unitPrice * quantity;
  if (unitPrice === 0 && amount > 0) unitPrice = Math.round(amount / quantity);
  const personName = raw.person.trim().slice(0, 100) || null;
  const name = raw.name.trim().slice(0, 150) || (personName ? `Phần của ${personName}` : "Món không rõ tên");
  return { name, personName, quantity, unitPrice, amount, portions: Math.min(99, Math.max(1, int(raw.portions) || quantity)) };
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
    items = items.map((i) => ({ ...i, unitPrice: i.unitPrice * 1000, amount: i.amount * 1000 }));
    extras = extras.map((a) => a * 1000);
    total *= 1000;
  }

  return {
    storeName: r.storeName.trim().slice(0, 150) || null,
    billDate: isValidIsoDate(r.billDate.trim()) ? r.billDate.trim() : null,
    isGroupOrder: r.isGroupOrder,
    items: r.isGroupOrder ? items : foldExtrasIntoItems(items, extras),
    total,
  };
}
