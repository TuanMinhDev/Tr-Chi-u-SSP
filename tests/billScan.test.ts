import { ApiError } from "@google/genai";
import { describe, expect, it } from "vitest";
import { classifyGeminiError, GeminiTimeoutError } from "@/server/services/billScan/gemini";
import { normalizeScan, ScanError } from "@/server/services/billScan/schema";

describe("normalizeScan — chuẩn hoá kết quả AI", () => {
  it("đơn thường: tự tính thành tiền / đơn giá, chia phí ship + khuyến mãi vào món, tổng khớp", () => {
    const r = normalizeScan({
      isGroupOrder: false,
      storeName: " Trà Chiều Phố Cổ ",
      billDate: "2026-11-26",
      items: [
        { person: "", name: "Trà đào", quantity: 2, unitPrice: 35000, amount: 0, portions: 2 },
        { person: "", name: "Bánh flan", quantity: 3, unitPrice: 0, amount: 45000, portions: 0 },
        { person: "", name: "", quantity: 1, unitPrice: 0, amount: 0, portions: 1 },
      ],
      extras: [{ name: "Phí giao hàng", amount: 15000 }, { name: "Khuyến mãi", amount: -25000 }],
      total: 105000,
    });
    expect(r.storeName).toBe("Trà Chiều Phố Cổ");
    expect(r.items.map((i) => [i.name, i.amount, i.portions])).toEqual([
      ["Trà đào", 70000 - 6087, 2],
      ["Bánh flan", 45000 - 3913, 3],
    ]);
    expect(r.items.reduce((t, i) => t + i.amount, 0)).toBe(105000);
  });

  it("đơn hàng nhóm Grab: mỗi người 1 dòng, không tên món → Phần của …, không cộng phí", () => {
    const r = normalizeScan({
      isGroupOrder: true,
      storeName: "Đơn hàng nhóm của Tuấn",
      billDate: "",
      items: [
        { person: "Long Trần", name: "", quantity: 1, unitPrice: 56589, amount: 56589, portions: 1 },
        { person: "Mr Dũng", name: "Trà sữa (L)", quantity: 1, unitPrice: 27271, amount: 27271, portions: 1 },
      ],
      extras: [{ name: "Phí giao hàng", amount: 15000 }],
      total: 83860,
    });
    expect(r.isGroupOrder).toBe(true);
    expect(r.items.map((i) => [i.name, i.personName, i.amount])).toEqual([
      ["Phần của Long Trần", "Long Trần", 56589],
      ["Trà sữa (L)", "Mr Dũng", 27271],
    ]);
  });

  it("đơn nhóm có cả thẻ tiền + chi tiết món: tiền = số Grab chia sẵn, giữ tên món + giá gạch + giá nhỏ để hiện", () => {
    const r = normalizeScan({
      isGroupOrder: true,
      storeName: "Đơn hàng nhóm của Phạm",
      billDate: "2026-11-30",
      items: [
        { person: "Bạn", name: "Trà Sữa Nướng (Trân châu hoàng kim)", quantity: 1, listPrice: 54000, salePrice: 37900, unitPrice: 26327, amount: 26327, portions: 1 },
        { person: "Phạm Thành Công(Trưởng nhóm)", name: "Xanh Sữa Nướng", quantity: 1, listPrice: 54000, salePrice: 49400, unitPrice: 34142, amount: 34142, portions: 1 },
        { person: "Mr Dũng", name: "Americano Cam (Cho đậm cafe)", quantity: 1, listPrice: 0, salePrice: 49000, unitPrice: 33870, amount: 33870, portions: 1 },
        { person: "My", name: "", quantity: 1, listPrice: 0, salePrice: 0, unitPrice: 40259, amount: 40259, portions: 1 },
      ],
      extras: [{ name: "Phí giao hàng", amount: 15000 }],
      total: 0,
    });
    expect(r.items.map((i) => [i.personName, i.name, i.listPrice, i.salePrice, i.amount])).toEqual([
      ["Bạn", "Trà Sữa Nướng (Trân châu hoàng kim)", 54000, 37900, 26327],
      ["Phạm Thành Công", "Xanh Sữa Nướng", 54000, 49400, 34142],
      ["Mr Dũng", "Americano Cam (Cho đậm cafe)", 0, 49000, 33870],
      ["My", "Phần của My", 0, 0, 40259],
    ]);
  });

  it("đơn nhóm chỉ có chi tiết món: tính theo giá nhỏ, AI lấy nhầm giá gạch / đảo hai giá thì tự sửa", () => {
    const r = normalizeScan({
      isGroupOrder: true,
      storeName: "",
      billDate: "",
      items: [
        { person: "Bạn", name: "Trà Sữa Nướng", quantity: 1, listPrice: 54000, salePrice: 37900, unitPrice: 54000, amount: 54000, portions: 1 },
        { person: "Long Trần", name: "Xanh Sữa Nướng", quantity: 1, listPrice: 49400, salePrice: 54000, unitPrice: 0, amount: 0, portions: 1 },
        { person: "Nguyễn M.Ngọc", name: "Xanh Nhài Sữa", quantity: 1, listPrice: 0, salePrice: 51000, unitPrice: 51000, amount: 51000, portions: 1 },
      ],
      extras: [],
      total: 0,
    });
    expect(r.items.map((i) => [i.listPrice, i.salePrice, i.amount, i.unitPrice])).toEqual([
      [54000, 37900, 37900, 37900],
      [54000, 49400, 49400, 49400],
      [0, 51000, 51000, 51000],
    ]);
  });

  it("đơn nhóm chỉ có chi tiết món + phí / ưu đãi cả đơn: chia phí vào từng người theo giá nhỏ", () => {
    const r = normalizeScan({
      isGroupOrder: true,
      storeName: "",
      billDate: "",
      items: [
        { person: "A", name: "Trà", quantity: 1, listPrice: 0, salePrice: 30000, unitPrice: 30000, amount: 30000, portions: 1 },
        { person: "B", name: "Cà phê", quantity: 1, listPrice: 0, salePrice: 10000, unitPrice: 10000, amount: 10000, portions: 1 },
      ],
      extras: [{ name: "Phí giao hàng", amount: 8000 }],
      total: 48000,
    });
    expect(r.items.map((i) => [i.salePrice, i.amount])).toEqual([
      [30000, 36000],
      [10000, 12000],
    ]);
  });

  it("đơn thường có giá gạch: tính theo giá nhỏ; AI đảo giá (1 món) / ghi giá gạch 1 phần (nhiều món) thì sửa", () => {
    const r = normalizeScan({
      isGroupOrder: false,
      storeName: "",
      billDate: "",
      items: [
        { person: "", name: "Trà Sữa Nướng", quantity: 1, listPrice: 54000, salePrice: 37900, unitPrice: 37900, amount: 37900, portions: 1 },
        { person: "", name: "Xanh Sữa Nướng", quantity: 1, listPrice: 49400, salePrice: 0, unitPrice: 54000, amount: 54000, portions: 1 },
        { person: "", name: "Cà Phê Nướng", quantity: 2, listPrice: 60000, salePrice: 0, unitPrice: 53000, amount: 106000, portions: 2 },
      ],
      extras: [],
      total: 0,
    });
    expect(r.items.map((i) => [i.listPrice, i.salePrice, i.amount, i.unitPrice])).toEqual([
      [54000, 37900, 37900, 37900],
      [54000, 49400, 49400, 49400],
      [120000, 106000, 106000, 53000],
    ]);
  });

  it("hoá đơn in giá theo nghìn đồng (45 = 45.000đ) thì nhân 1.000", () => {
    const r = normalizeScan({
      isGroupOrder: false,
      storeName: "",
      billDate: "",
      items: [{ person: "", name: "Trà sữa", quantity: 1, unitPrice: 45, amount: 45, portions: 1 }],
      extras: [],
      total: 45,
    });
    expect(r.items[0].amount).toBe(45000);
    expect(r.total).toBe(45000);
    expect(r.storeName).toBeNull();
  });

  it("trường hỏng lấy mặc định; không phải object thì báo lỗi dễ hiểu", () => {
    const r = normalizeScan({ storeName: 1, billDate: "2026-02-30", items: "x", extras: null, total: "?" });
    expect(r.billDate).toBeNull();
    expect(r.items).toEqual([]);
    expect(() => normalizeScan("không phải JSON")).toThrow(ScanError);
  });
});

describe("classifyGeminiError — đổi key hay dừng", () => {
  const apiError = (status: number, message: string) => new ApiError({ status, message });

  it("429 theo phút: nghỉ theo retryDelay", () => {
    const before = Date.now();
    const f = classifyGeminiError(apiError(429, '{"retryDelay": "45s", "quotaId": "GenerateRequestsPerMinute"}'), "m");
    expect(f.kind).toBe("QUOTA");
    if (f.kind !== "QUOTA") return;
    const waited = f.until.getTime() - before;
    expect(waited).toBeGreaterThanOrEqual(44_000);
    expect(waited).toBeLessThan(50_000);
  });

  it("429 theo ngày: nghỉ tới 08:00 UTC kế tiếp", () => {
    const f = classifyGeminiError(apiError(429, "GenerateRequestsPerDayPerProjectPerModel-FreeTier"), "m");
    expect(f.kind).toBe("QUOTA");
    if (f.kind !== "QUOTA") return;
    expect(f.until.getUTCHours()).toBe(8);
    expect(f.until.getTime()).toBeGreaterThan(Date.now());
  });

  it("key sai / model sai / lỗi khác", () => {
    expect(classifyGeminiError(apiError(400, "API key not valid. Please pass a valid API key."), "m").kind).toBe("INVALID_KEY");
    expect(classifyGeminiError(apiError(403, "Permission denied"), "m").kind).toBe("INVALID_KEY");
    expect(classifyGeminiError(apiError(404, "models/x is not found"), "x").kind).toBe("MODEL");
    expect(classifyGeminiError(apiError(500, "Internal error"), "m").kind).toBe("OTHER");
    expect(classifyGeminiError(new Error("fetch failed"), "m").kind).toBe("OTHER");
  });

  it("Gemini chậm quá hạn chờ: không phải lỗi key → bỏ qua các key Gemini khác, sang key dự phòng", () => {
    const f = classifyGeminiError(new GeminiTimeoutError("chậm"), "gemini-3.5-flash");
    expect(f.kind).toBe("MODEL");
    expect(f.message).toContain("Gemini đang chậm");
  });

  it("503 model quá tải: không phải lỗi key → bỏ qua các key Gemini khác, báo đổi model", () => {
    const f = classifyGeminiError(apiError(503, '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}'), "gemini-3.8-flash");
    expect(f.kind).toBe("MODEL");
    expect(f.message).toContain("gemini-3.8-flash đang quá tải bên Google (không phải lỗi key)");
  });
});
