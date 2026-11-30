import { describe, expect, it } from "vitest";
import { matchMember } from "@/lib/nameMatch";

/** "Anh", "Em"… vừa là cách xưng hô vừa là tên thật — phát hiện khi chạy test e2e TC13.3 */
describe("matchMember — tên thật trùng chữ xưng hô", () => {
  const members = [
    { id: 1, fullName: "Lê Văn Anh", displayName: "Anh" },
    { id: 2, fullName: "Lê Thu Mai", displayName: "Mai" },
    { id: 3, fullName: "Nguyễn Thị Lan", displayName: "Lan béo" },
    { id: 4, fullName: "Đỗ Tuấn Anh", displayName: "Tuấn Anh" },
  ];

  it("Anh Lê → Lê Văn Anh (không lẫn với Lê Thu Mai)", () => {
    expect(matchMember("Anh Lê", members)).toBe(1);
  });

  it("Tuấn Anh → Đỗ Tuấn Anh", () => {
    expect(matchMember("Tuấn Anh", members)).toBe(4);
  });

  it("vẫn bỏ xưng hô khi cần: Chị Lan → Lan béo", () => {
    expect(matchMember("Chị Lan", members)).toBe(3);
  });

  it("Anh Lê → Lê Văn Anh dù có người khác biệt danh đúng một chữ Anh (khớp nhiều chữ hơn thắng)", () => {
    const withNick = [...members, { id: 5, fullName: "Trần Minh Hoà", displayName: "Anh" }];
    expect(matchMember("Anh Lê", withNick)).toBe(1);
  });

  it("chỉ có chữ Anh → người có biệt danh Anh", () => {
    expect(matchMember("Anh", members)).toBe(1);
  });
});
