import { describe, expect, it } from "vitest";
import { feeVsTea, teaCups } from "@/lib/teaFee";

describe("phí mở phòng quy ra ly trà sữa", () => {
  it("50.000đ là một ly", () => {
    expect(teaCups(50_000)).toBe("một ly trà sữa");
    expect(feeVsTea(50_000)).toBe("chỉ bằng một ly trà sữa thôi");
  });

  it("phí thấp: chưa tới một ly", () => {
    expect(feeVsTea(20_000)).toBe("chưa tới một ly trà sữa");
    expect(teaCups(20_000)).toBe("một ly trà sữa");
  });

  it("phí cao: không ghi một ly mà ghi đúng số ly", () => {
    expect(teaCups(100_000)).toBe("2 ly trà sữa");
    expect(feeVsTea(100_000)).toBe("bằng khoảng 2 ly trà sữa");
    expect(feeVsTea(150_000)).toBe("bằng khoảng 3 ly trà sữa");
  });
});
