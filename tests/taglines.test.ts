import { describe, expect, it } from "vitest";
import { pickTagline, TAGLINE_NO_REPEAT, TAGLINES } from "@/lib/taglines";

describe("câu chào trang chủ", () => {
  it("có khoảng 15 câu, không câu nào trùng nhau", () => {
    expect(TAGLINES.length).toBeGreaterThanOrEqual(15);
    expect(new Set(TAGLINES).size).toBe(TAGLINES.length);
  });

  it("không chọn lại mấy câu vừa hiện, mọi câu đều có lúc được chọn", () => {
    const recent: number[] = [];
    const seen = new Set<number>();
    for (let n = 0; n < 500; n++) {
      const i = pickTagline(recent);
      expect(recent.slice(-TAGLINE_NO_REPEAT)).not.toContain(i);
      recent.push(i);
      seen.add(i);
    }
    expect(seen.size).toBe(TAGLINES.length);
  });
});
