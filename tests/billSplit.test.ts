import { describe, expect, it } from "vitest";
import { splitBill, SplitError, type SplitInput } from "@/lib/billSplit";

const base: SplitInput = {
  mode: "EQUAL",
  participantIds: [1, 2, 3],
  payerId: 1,
  items: [],
  extras: [],
  roundTo: 1000,
};

const amountOf = (r: ReturnType<typeof splitBill>, userId: number) =>
  r.shares.find((s) => s.userId === userId)?.amount;

describe("splitBill — chia đều", () => {
  it("chia đều, người trả gánh phần lẻ để tổng khớp", () => {
    const r = splitBill({ ...base, items: [{ amount: 100_000, eaters: [] }] });
    expect(amountOf(r, 2)).toBe(33_000);
    expect(amountOf(r, 3)).toBe(33_000);
    expect(amountOf(r, 1)).toBe(34_000);
    expect(r.toCollect).toBe(66_000);
    expect(r.grandTotal).toBe(100_000);
  });

  it("tính cả phụ phí và giảm giá vào tổng", () => {
    const r = splitBill({
      ...base,
      items: [{ amount: 90_000, eaters: [] }],
      extras: [{ amount: 9_000 }, { amount: -9_000 }, { amount: 30_000 }],
    });
    expect(r.grandTotal).toBe(120_000);
    expect(r.shares.map((s) => s.amount)).toEqual([40_000, 40_000, 40_000]);
  });
});

describe("splitBill — chia đều, một người trả nhiều phần", () => {
  it("4 người, 1 người trả hộ bạn (2 phần) → chia 5 phần", () => {
    const r = splitBill({
      ...base,
      participantIds: [1, 2, 3, 4],
      parts: [{ userId: 2, parts: 2 }],
      items: [{ amount: 250_000, eaters: [] }],
    });
    expect(amountOf(r, 2)).toBe(100_000);
    expect(amountOf(r, 3)).toBe(50_000);
    expect(amountOf(r, 4)).toBe(50_000);
    expect(amountOf(r, 1)).toBe(50_000);
    expect(r.toCollect).toBe(200_000);
  });

  it("người trả quán trả 2 phần thì gánh luôn phần lẻ, tổng vẫn khớp", () => {
    const r = splitBill({ ...base, parts: [{ userId: 1, parts: 2 }], items: [{ amount: 100_000, eaters: [] }] });
    expect(amountOf(r, 2)).toBe(25_000);
    expect(amountOf(r, 3)).toBe(25_000);
    expect(amountOf(r, 1)).toBe(50_000);
    expect(r.shares.reduce((t, s) => t + s.amount, 0)).toBe(100_000);
  });

  it("phụ phí / giảm giá cũng chia theo số phần", () => {
    const r = splitBill({
      ...base,
      parts: [{ userId: 3, parts: 3 }],
      items: [{ amount: 100_000, eaters: [] }],
      extras: [{ amount: 20_000 }, { amount: -20_000 }, { amount: 50_000 }],
    });
    expect(r.grandTotal).toBe(150_000);
    expect(amountOf(r, 3)).toBe(90_000);
    expect(amountOf(r, 2)).toBe(30_000);
    expect(amountOf(r, 1)).toBe(30_000);
  });

  it("tiền xe đã chọn người đi vẫn chia đầu người, không theo số phần", () => {
    const r = splitBill({
      ...base,
      payerId: 9,
      participantIds: [1, 2],
      parts: [{ userId: 1, parts: 2 }],
      items: [
        { amount: 90_000, eaters: [] },
        { amount: 40_000, eaters: [{ userId: 1, portions: 1 }, { userId: 2, portions: 1 }], ride: true },
      ],
    });
    expect(amountOf(r, 1)).toBe(80_000);
    expect(amountOf(r, 2)).toBe(50_000);
  });

  it("bỏ qua số phần của người không tham gia, số phần < 1, và khi chia theo món", () => {
    const noise = { parts: [{ userId: 7, parts: 5 }, { userId: 2, parts: 0 }] };
    const r = splitBill({ ...base, ...noise, items: [{ amount: 90_000, eaters: [] }] });
    expect(r.shares.map((s) => s.amount)).toEqual([30_000, 30_000, 30_000]);
    const items = splitBill({ ...base, mode: "ITEMS", parts: [{ userId: 2, parts: 2 }], items: [{ amount: 90_000, eaters: [] }] });
    expect(items.shares.map((s) => s.amount)).toEqual([30_000, 30_000, 30_000]);
  });
});

describe("splitBill — chia theo món", () => {
  it("món chung chia cho người dùng chung, món chưa chọn ai chia cả nhóm", () => {
    const r = splitBill({
      ...base,
      mode: "ITEMS",
      items: [
        { amount: 40_000, eaters: [{ userId: 2, portions: 1 }] }, // trà sữa của 2
        { amount: 60_000, eaters: [{ userId: 1, portions: 1 }, { userId: 3, portions: 1 }] }, // bánh 1 và 3 ăn chung
        { amount: 15_000, eaters: [] }, // khăn lạnh, trà đá: cả nhóm
      ],
    });
    expect(amountOf(r, 2)).toBe(45_000);
    expect(amountOf(r, 3)).toBe(35_000);
    expect(amountOf(r, 1)).toBe(35_000);
    expect(r.grandTotal).toBe(115_000);
  });

  it("phân bổ VAT và giảm giá theo tỷ lệ tiền món", () => {
    const r = splitBill({
      ...base,
      mode: "ITEMS",
      items: [
        { amount: 100_000, eaters: [{ userId: 2, portions: 1 }] },
        { amount: 50_000, eaters: [{ userId: 3, portions: 1 }] },
        { amount: 50_000, eaters: [{ userId: 1, portions: 1 }] },
      ],
      extras: [{ amount: 20_000 }, { amount: -40_000 }], // VAT 10%, giảm 40k
    });
    const s2 = r.shares.find((s) => s.userId === 2)!;
    expect(s2.extrasAmount).toBe(-10_000);
    expect(amountOf(r, 2)).toBe(90_000);
    expect(amountOf(r, 3)).toBe(45_000);
    expect(amountOf(r, 1)).toBe(45_000);
  });

  it("bỏ qua người dùng món không nằm trong danh sách tham gia", () => {
    const r = splitBill({ ...base, mode: "ITEMS", items: [{ amount: 30_000, eaters: [{ userId: 9, portions: 1 }] }] });
    expect(r.shares.map((s) => s.amount)).toEqual([10_000, 10_000, 10_000]);
  });
});

describe("splitBill — combo chia theo phần", () => {
  const p = (userId: number, portions: number) => ({ userId, portions });

  it("combo 2 ly, mỗi người 1 ly → chia đôi", () => {
    const r = splitBill({ ...base, mode: "ITEMS", participantIds: [1, 2], items: [{ amount: 80_000, eaters: [p(1, 1), p(2, 1)] }] });
    expect(r.shares.map((s) => s.amount)).toEqual([40_000, 40_000]);
  });

  it("combo 3 ly mà 2 người: Lan 2 ly, Hùng 1 ly → chia 3", () => {
    const r = splitBill({ ...base, mode: "ITEMS", participantIds: [1, 2, 3], payerId: 1, items: [{ amount: 90_000, eaters: [p(2, 2), p(3, 1)] }] });
    expect(amountOf(r, 2)).toBe(60_000);
    expect(amountOf(r, 3)).toBe(30_000);
    expect(amountOf(r, 1)).toBe(0);
  });

  it("combo 3 ly, 3 người mỗi người 1 → chia 3", () => {
    const r = splitBill({ ...base, mode: "ITEMS", items: [{ amount: 90_000, eaters: [p(1, 1), p(2, 1), p(3, 1)] }] });
    expect(r.shares.map((s) => s.amount)).toEqual([30_000, 30_000, 30_000]);
  });

  it("gộp dòng trùng người, bỏ phần 0", () => {
    const r = splitBill({ ...base, mode: "ITEMS", items: [{ amount: 90_000, eaters: [p(2, 1), p(2, 1), p(3, 1), p(1, 0)] }] });
    expect(amountOf(r, 2)).toBe(60_000);
    expect(amountOf(r, 3)).toBe(30_000);
  });
});

describe("splitBill — làm tròn", () => {
  it("tổng các phần luôn bằng tổng hoá đơn khi người trả có tham gia", () => {
    const r = splitBill({
      ...base,
      mode: "ITEMS",
      participantIds: [1, 2, 3, 4, 5, 6, 7],
      items: [
        { amount: 37_500, eaters: [{ userId: 2, portions: 1 }, { userId: 3, portions: 1 }] },
        { amount: 123_456, eaters: [{ userId: 4, portions: 1 }, { userId: 5, portions: 1 }, { userId: 6, portions: 1 }] },
        { amount: 9_999, eaters: [] },
      ],
      extras: [{ amount: 13_579 }],
    });
    expect(r.shares.reduce((t, s) => t + s.amount, 0)).toBe(r.grandTotal);
    for (const s of r.shares.filter((x) => x.userId !== 1)) expect(s.amount % 1000).toBe(0);
  });

  it("làm tròn xuống nếu làm tròn gần nhất khiến người trả bị âm", () => {
    // 2 người kia mỗi người 1.500đ → tròn lên 2.000đ thì người trả (ăn 0đ) bị -1.000đ
    const r = splitBill({
      ...base,
      mode: "ITEMS",
      items: [
        { amount: 1_500, eaters: [{ userId: 2, portions: 1 }] },
        { amount: 1_500, eaters: [{ userId: 3, portions: 1 }] },
      ],
    });
    expect(amountOf(r, 2)).toBe(1_000);
    expect(amountOf(r, 3)).toBe(1_000);
    expect(amountOf(r, 1)).toBe(1_000);
  });

  it("người trả không tham gia: phần lẻ cộng cho người có số lẻ lớn nhất, thu đủ đúng tổng hoá đơn", () => {
    const r = splitBill({ ...base, payerId: 9, items: [{ amount: 100_000, eaters: [] }] });
    expect(r.shares.map((s) => s.amount)).toEqual([34_000, 33_000, 33_000]);
    expect(r.toCollect).toBe(100_000);
  });

  it("đúng đến từng đồng: người nợ làm tròn xuống, người trả quán gánh đồng lẻ", () => {
    const exact = { ...base, roundTo: 1, items: [{ amount: 200_000, eaters: [] }] };
    const withPayer = splitBill({ ...exact, payerId: base.participantIds[0] });
    const amounts = withPayer.shares.map((s) => s.amount);
    expect(amounts.slice(1)).toEqual([66_666, 66_666]);
    expect(amounts[0]).toBe(66_668);
    const noPayer = splitBill({ ...exact, payerId: 9 });
    expect(noPayer.shares.map((s) => s.amount).sort()).toEqual([66_666, 66_667, 66_667]);
    expect(noPayer.toCollect).toBe(200_000);
  });

  it("sai số số thực không làm mất 1đ (phí chia theo tỷ lệ ra số tròn)", () => {
    const r = splitBill({
      ...base,
      roundTo: 1,
      mode: "ITEMS",
      payerId: 9,
      items: [
        { amount: 70_000, eaters: [{ userId: base.participantIds[0], portions: 1 }] },
        { amount: 30_000, eaters: [{ userId: base.participantIds[1], portions: 1 }] },
      ],
      extras: [{ amount: 10_000 }, { amount: -10_000 }],
    });
    expect(r.shares.find((s) => s.userId === base.participantIds[0])?.amount).toBe(70_000);
    expect(r.toCollect).toBe(100_000);
  });
});

describe("splitBill — lỗi", () => {
  it("báo lỗi khi chưa chọn ai", () => {
    expect(() => splitBill({ ...base, participantIds: [] })).toThrow(SplitError);
  });

  it("báo lỗi khi tổng âm", () => {
    expect(() =>
      splitBill({ ...base, items: [{ amount: 10_000, eaters: [] }], extras: [{ amount: -20_000 }] }),
    ).toThrow(SplitError);
  });

  it("hoá đơn 0đ thì mọi người 0đ", () => {
    const r = splitBill(base);
    expect(r.shares.map((s) => s.amount)).toEqual([0, 0, 0]);
  });
});

describe("formatDateTime", () => {
  it("giờ Việt Nam, dạng 15:30 · 26/11", async () => {
    const { formatDateTime } = await import("@/lib/date");
    expect(formatDateTime("2026-11-26T08:30:00Z")).toBe("15:30 · 26/11");
    expect(formatDateTime("2026-11-26T17:05:00Z")).toBe("00:05 · 27/11");
  });
});
