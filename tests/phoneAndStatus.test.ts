import { describe, expect, it } from "vitest";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { outstanding, settleStatus } from "@/lib/shareStatus";

describe("normalizePhone", () => {
  it("bỏ khoảng trắng, dấu chấm; +84 → 0", () => {
    expect(normalizePhone(" 0912 345 678 ")).toBe("0912345678");
    expect(normalizePhone("0912.345.678")).toBe("0912345678");
    expect(normalizePhone("+84912345678")).toBe("0912345678");
    expect(normalizePhone("84912345678")).toBe("0912345678");
    expect(normalizePhone("Admin")).toBe("admin");
  });

  it("chỉ nhận số di động 10 số bắt đầu bằng 0", () => {
    expect(isValidPhone("0912345678")).toBe(true);
    expect(isValidPhone("091234567")).toBe(false);
    expect(isValidPhone("admin")).toBe(false);
  });
});

describe("settleStatus — chuyển nhầm thì tính lại nợ", () => {
  it("chuyển đủ → xong", () => expect(settleStatus(57_000, 57_000)).toBe("CONFIRMED"));
  it("chuyển thiếu → còn nợ phần thiếu", () => {
    expect(settleStatus(57_000, 50_000)).toBe("PENDING");
    expect(outstanding({ amount: 57_000, paidAmount: 50_000 })).toBe(7_000);
  });
  it("chuyển thừa / admin sửa giảm tiền → hoàn lại", () => {
    expect(settleStatus(50_000, 57_000)).toBe("REFUND");
    expect(outstanding({ amount: 50_000, paidAmount: 57_000 })).toBe(-7_000);
  });
});
