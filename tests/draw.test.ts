import { describe, expect, it } from "vitest";
import { cardKey, cleanCardText, DRAW_REVEAL_MS, DRAW_SHUFFLE_MS, findSimilarCard, initialTurnOrder, orderWithout, shuffled, similarCards, turnUserId, waitMs, withoutPenalty } from "@/lib/draw";

describe("bỏ người khỏi vòng giữa ván", () => {
  it("người đang tới lượt bị bỏ → người kế tiếp tới lượt, số lá đã bốc giữ nguyên", () => {
    // 2 lá đã bốc, đang tới lượt 3 → bỏ 3 → tới 4
    const r = orderWithout([1, 2, 3, 4], 2, [3])!;
    expect(r.turnUserId).toBe(4);
    expect(turnUserId(r.order, 2)).toBe(4);
    expect(turnUserId(r.order, 3)).toBe(1);
  });

  it("bỏ người khác → người đang tới lượt giữ lượt, vòng giữ thứ tự", () => {
    const r = orderWithout([1, 2, 3, 4], 5, [1])!; // 5 % 4 = 1 → đang tới 2
    expect(r.turnUserId).toBe(2);
    expect([5, 6, 7].map((d) => turnUserId(r.order, d))).toEqual([2, 3, 4]);
  });

  it("bỏ người cuối vòng khi đang tới họ → quay về đầu vòng; bỏ hết → null", () => {
    expect(orderWithout([1, 2, 3], 2, [3])!.turnUserId).toBe(1);
    expect(orderWithout([1, 2], 0, [1, 2])).toBeNull();
  });
});

describe("lá trùng / na ná", () => {
  it("bỏ qua hoa thường, dấu câu, khoảng trắng nhưng giữ dấu tiếng Việt", () => {
    expect(cardKey("  Lá   A!! ")).toBe("lá a");
    expect(similarCards("Kể chuyện vui.", "kể CHUYỆN vui")).toBe(true);
    expect(similarCards("Gọi cho bạn", "Gọi cho bận")).toBe(false);
  });

  it("na ná: ≥ 75% số từ giống nhau", () => {
    expect(similarCards("Kể chuyện vui", "Kể một chuyện vui")).toBe(true);
    expect(similarCards("Kể một kỷ niệm vui nhất năm nay", "Kể một kỷ niệm vui nhất trong năm nay")).toBe(true);
    expect(similarCards("Đổi quà với người bên trái", "Đổi quà với người bên phải")).toBe(false);
    expect(similarCards("Nhận quà số 5", "Nhận quà số 6")).toBe(false);
  });

  it("lá có phạt: so phần thử thách, bỏ phần phạt", () => {
    expect(withoutPenalty("Hát một bài — không làm được: uống 2 chén")).toBe("Hát một bài");
    expect(similarCards("Hát một bài — không làm được: uống 2 chén", "Nhảy một điệu — không làm được: uống 2 chén")).toBe(false);
    expect(similarCards("Hát một bài — không làm được: uống 1 chén", "hát một bài (không làm được: uống 3 chén)")).toBe(true);
    expect(withoutPenalty("Không làm được gì")).toBe("Không làm được gì");
  });

  it("findSimilarCard trả lá bị trùng", () => {
    expect(findSimilarCard("hát một bài!", ["Lá A", "Hát một bài"])).toBe("Hát một bài");
    expect(findSimilarCard("Nhảy một điệu", ["Lá A"])).toBeNull();
  });
});

describe("lượt bốc", () => {
  it("vòng lại từ đầu khi mọi người đã bốc", () => {
    const order = [5, 2, 9];
    expect([0, 1, 2, 3, 4, 7].map((n) => turnUserId(order, n))).toEqual([5, 2, 9, 5, 2, 2]);
    expect(turnUserId([], 0)).toBeNull();
  });

  it("người bấm Bắt đầu đi trước, còn lại giữ thứ tự vào phòng", () => {
    expect(initialTurnOrder([3, 7, 1, 4], 1)).toEqual([1, 3, 7, 4]);
    // Admin (không ở phòng) bắt đầu → giữ nguyên thứ tự
    expect(initialTurnOrder([3, 7, 1], 99)).toEqual([3, 7, 1]);
  });
});

describe("trộn bài", () => {
  it("giữ đủ các lá, không mất không trùng", () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 9301 + 49297) % 233280) % n;
    const deck = Array.from({ length: 24 }, (_, i) => i + 1);
    const out = shuffled(deck, random);
    expect([...out].sort((a, b) => a - b)).toEqual(deck);
    expect(out).not.toEqual(deck);
    // Không đổi mảng gốc
    expect(deck[0]).toBe(1);
  });

  it("random luôn trả 0 → Fisher–Yates xoay lá đầu xuống cuối", () => {
    expect(shuffled([1, 2, 3, 4], () => 0)).toEqual([2, 3, 4, 1]);
  });
});

describe("chờ lá vừa bốc hiện cho cả bàn", () => {
  it("vừa bốc → phải chờ DRAW_REVEAL_MS; vừa xáo → chờ DRAW_SHUFFLE_MS; lấy mốc chờ lâu hơn", () => {
    const now = 1_000_000;
    expect(waitMs(now, null, null)).toBe(0);
    expect(waitMs(now, now - 1000, null)).toBe(DRAW_REVEAL_MS - 1000);
    expect(waitMs(now, now - DRAW_REVEAL_MS - 1, null)).toBe(0);
    expect(waitMs(now, null, now - 200)).toBe(DRAW_SHUFFLE_MS - 200);
    expect(waitMs(now, now - 3500, now - 100)).toBe(Math.max(DRAW_REVEAL_MS - 3500, DRAW_SHUFFLE_MS - 100));
  });
});

describe("nội dung lá", () => {
  it("bỏ khoảng trắng thừa", () => {
    expect(cleanCardText("  Mời   cả bàn\n trà sữa  ")).toBe("Mời cả bàn trà sữa");
  });
});
