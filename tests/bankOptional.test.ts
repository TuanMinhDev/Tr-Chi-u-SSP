import { describe, expect, it } from "vitest";
import { randomLook, seededRandom } from "@/lib/avatar/look";
import { registerSchema } from "@/server/validators/auth";

const base = {
  fullName: "Đỗ Hải Vân",
  displayName: "Vân",
  phone: "0912345678",
  password: "trachieu",
  gender: "FEMALE",
  avatar: randomLook("FEMALE", seededRandom(3)),
  roomCode: "",
};

describe("ngân hàng lúc đăng ký không bắt buộc", () => {
  it("bỏ trống cả hai (hoặc ô chọn bị xoá → null) → hợp lệ, lưu rỗng", () => {
    expect(registerSchema.safeParse({ ...base, bankBin: "", bankAccountNo: "" }).success).toBe(true);
    const cleared = registerSchema.safeParse({ ...base, bankBin: null });
    expect(cleared.success && cleared.data.bankBin).toBe("");
  });

  it("điền đủ → hợp lệ, số tài khoản bỏ khoảng trắng", () => {
    const r = registerSchema.safeParse({ ...base, bankBin: "970418", bankAccountNo: "5180 7838 90" });
    expect(r.success && r.data.bankAccountNo).toBe("5180783890");
  });

  it("chỉ điền một ô → báo ở ô còn thiếu", () => {
    const noNumber = registerSchema.safeParse({ ...base, bankBin: "970418", bankAccountNo: "" });
    expect(noNumber.success).toBe(false);
    expect(noNumber.error?.issues[0].path).toEqual(["bankAccountNo"]);
    const noBank = registerSchema.safeParse({ ...base, bankBin: "", bankAccountNo: "123456789" });
    expect(noBank.error?.issues[0].path).toEqual(["bankBin"]);
  });
});
