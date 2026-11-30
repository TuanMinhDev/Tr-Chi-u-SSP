import { describe, expect, it } from "vitest";
import { addMonths, daysInMonth, monthGrid, monthRange, monthTitle, tileIcons } from "@/lib/calendar";
import { compactVnd, formatDuration, periodLabel, periodRange, shiftPeriod, trendMonths } from "@/lib/stats";

describe("lịch theo tháng", () => {
  it("cộng / lùi tháng qua năm", () => {
    expect(addMonths("2026-11", 2)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-11", -14)).toBe("2025-09");
  });

  it("số ngày, ngày đầu / cuối tháng, năm nhuận", () => {
    expect(daysInMonth("2026-02")).toBe(28);
    expect(daysInMonth("2028-02")).toBe(29);
    expect(monthRange("2026-11")).toEqual(["2026-11-01", "2026-11-30"]);
    expect(monthTitle("2026-11")).toBe("Tháng 11 2026");
  });

  it("lưới bắt đầu thứ Hai: 1/11/2026 là Chủ nhật → 6 ô trống đầu", () => {
    const rows = monthGrid("2026-11");
    expect(rows[0]).toEqual([null, null, null, null, null, null, "2026-11-01"]);
    expect(rows[1][0]).toBe("2026-11-02");
    expect(rows.flat().filter(Boolean)).toHaveLength(30);
    expect(rows.at(-1)?.at(-1)).toBe("2026-11-30");
    // Hàng cuối không thêm ô trống phía sau
    expect(rows.at(-1)).toEqual(["2026-11-30"]);
  });

  it("tháng bắt đầu đúng thứ Hai thì không có ô trống", () => {
    expect(monthGrid("2026-06")[0][0]).toBe("2026-06-01");
  });
});

describe("ô ngày: tối đa 2 icon, từ 3 món thì 1 icon + \"+N\"", () => {
  it("1 món, 2 món → hiện đủ", () => {
    expect(tileIcons(["Trà đào"])).toEqual({ shown: ["Trà đào"], more: 0 });
    expect(tileIcons(["Trà đào", "Trà sữa"])).toEqual({ shown: ["Trà đào", "Trà sữa"], more: 0 });
  });

  it("3 món → 1 icon + 2; 5 món → 1 icon + 4", () => {
    expect(tileIcons(["a", "b", "c"])).toEqual({ shown: ["a"], more: 2 });
    expect(tileIcons(["a", "b", "c", "d", "e"])).toEqual({ shown: ["a"], more: 4 });
  });

  it("không có món → không icon", () => {
    expect(tileIcons([])).toEqual({ shown: [], more: 0 });
  });
});

describe("kỳ thống kê", () => {
  it("tháng / năm: khoảng ngày, tiêu đề, kỳ trước / sau", () => {
    expect(periodRange("2026-02")).toEqual(["2026-02-01", "2026-02-28"]);
    expect(periodRange("2026")).toEqual(["2026-01-01", "2026-12-31"]);
    expect(periodLabel("2026-11")).toBe("Tháng 11/2026");
    expect(periodLabel("2026")).toBe("Năm 2026");
    expect(shiftPeriod("2026-01", -1)).toBe("2025-12");
    expect(shiftPeriod("2026", 1)).toBe("2027");
  });

  it("biểu đồ: xem tháng → 6 tháng tới tháng đó; xem năm → 12 tháng", () => {
    expect(trendMonths("2026-02")).toEqual(["2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02"]);
    expect(trendMonths("2026")).toHaveLength(12);
    expect(trendMonths("2026")[0]).toBe("2026-01");
  });

  it("số tiền gọn và thời gian trả", () => {
    expect(compactVnd(0)).toBe("0");
    expect(compactVnd(312_000)).toBe("312k");
    expect(compactVnd(1_250_000)).toBe("1,3tr");
    expect(compactVnd(2_000_000)).toBe("2tr");
    expect(compactVnd(12_400_000)).toBe("12tr");
    expect(formatDuration(10_000)).toBe("1 phút");
    expect(formatDuration(40 * 60_000)).toBe("40 phút");
    expect(formatDuration(3 * 3_600_000)).toBe("3 giờ");
    expect(formatDuration(36 * 3_600_000)).toBe("1,5 ngày");
    expect(formatDuration(48 * 3_600_000)).toBe("2 ngày");
  });
});
