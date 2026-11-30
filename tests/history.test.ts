import { describe, expect, it } from "vitest";
import { addDays, dayHeading, formatTime, groupByDay, vnDayKey, vnDayStart } from "@/lib/history";

describe("ngày giờ theo giờ Việt Nam", () => {
  it("17:30 UTC đã sang ngày hôm sau ở VN", () => {
    expect(vnDayKey("2026-11-26T17:30:00Z")).toBe("2026-11-27");
    expect(formatTime("2026-11-26T17:30:00Z")).toBe("00:30");
    expect(vnDayKey("2026-11-26T16:59:59Z")).toBe("2026-11-26");
    expect(formatTime("2026-11-27T07:05:00Z")).toBe("14:05");
  });

  it("đầu ngày VN = 17:00 UTC hôm trước", () => {
    expect(vnDayStart("2026-11-27").toISOString()).toBe("2026-11-26T17:00:00.000Z");
  });

  it("cộng / lùi ngày qua tháng, qua năm", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2026-11-27", -6)).toBe("2026-11-21");
  });

  it("tiêu đề ngày: Hôm nay / Hôm qua / thứ trong tuần", () => {
    expect(dayHeading("2026-11-27", "2026-11-27")).toEqual({ relative: "Hôm nay", weekday: "Thứ Sáu", date: "27/11/2026" });
    expect(dayHeading("2026-11-26", "2026-11-27").relative).toBe("Hôm qua");
    expect(dayHeading("2026-11-22", "2026-11-27")).toEqual({ relative: null, weekday: "Chủ nhật", date: "22/11/2026" });
  });
});

describe("groupByDay", () => {
  it("gom theo ngày VN, giữ thứ tự mới → cũ", () => {
    const entries = [
      { key: "a", at: "2026-11-27T08:00:00Z" },
      { key: "b", at: "2026-11-26T17:10:00Z" }, // 00:10 ngày 27 ở VN
      { key: "c", at: "2026-11-26T16:50:00Z" }, // 23:50 ngày 26
      { key: "d", at: "2026-11-26T02:00:00Z" },
    ];
    expect(groupByDay(entries).map((g) => [g.day, g.entries.map((e) => e.key)])).toEqual([
      ["2026-11-27", ["a", "b"]],
      ["2026-11-26", ["c", "d"]],
    ]);
  });
});
