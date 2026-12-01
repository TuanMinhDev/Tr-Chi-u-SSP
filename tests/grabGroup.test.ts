import { describe, expect, it } from "vitest";
import { isGrabSelf, matchMember } from "@/lib/nameMatch";
import { extractNumberField, extractStreamedItems } from "@/lib/partialJson";

describe("extractStreamedItems — hiện món ngay khi AI đọc được", () => {
  const full =
    '{"itemCount": 4, "isGroupOrder": true, "storeName": "Đơn hàng nhóm của Tuấn", "items": [' +
    '{"person": "Long Trần", "name": "", "amount": 56589},' +
    '{"person": "Mr Dũng", "name": "Trà sữa {size L}", "amount": 27271},' +
    '{"person": "Phạm Thành Công", "name": "Bánh \\"flan\\"", "amount": 38313}' +
    "]}";

  it("chỉ lấy object đã đóng, bỏ object đang dở", () => {
    const cut = full.indexOf('{"person": "Phạm');
    const partial = full.slice(0, cut + 20);
    expect(extractStreamedItems(partial)).toEqual([
      { person: "Long Trần", name: "", amount: 56589 },
      { person: "Mr Dũng", name: "Trà sữa {size L}", amount: 27271 },
    ]);
  });

  it("ngoặc và dấu nháy trong chuỗi không làm hỏng", () => {
    expect(extractStreamedItems(full)).toHaveLength(3);
    expect((extractStreamedItems(full)[2] as { name: string }).name).toBe('Bánh "flan"');
  });

  it("chưa tới mảng items thì trả rỗng; đọc được itemCount sớm", () => {
    const early = '{"itemCount": 4, "isGroupOrder": tr';
    expect(extractStreamedItems(early)).toEqual([]);
    expect(extractNumberField(early, "itemCount")).toBe(4);
    expect(extractNumberField("{", "itemCount")).toBeNull();
  });
});

describe("isGrabSelf — thẻ “Bạn” trên đơn nhóm là người chụp", () => {
  it("nhận “Bạn” (hoa thường, khoảng trắng), không nhầm tên “Bân”", () => {
    expect(isGrabSelf("Bạn")).toBe(true);
    expect(isGrabSelf("  bạn ")).toBe(true);
    expect(isGrabSelf("Bân")).toBe(false);
    expect(isGrabSelf("Bạn Long")).toBe(false);
  });
});

describe("matchMember — ghép tên trên đơn nhóm Grab với thành viên phòng", () => {
  const members = [
    { id: 1, fullName: "Trần Văn Long", displayName: "Long" },
    { id: 2, fullName: "Nguyễn Tiến Dũng", displayName: "Dũng Béo" },
    { id: 3, fullName: "Phạm Thành Công", displayName: "Công" },
    { id: 4, fullName: "Lê Vân Anh", displayName: "Vân Anh" },
    { id: 5, fullName: "Hồ Tuấn Minh", displayName: "Minh" },
  ];

  it("trùng họ tên / biệt danh (bỏ dấu, hoa thường)", () => {
    expect(matchMember("Phạm Thành Công", members)).toBe(3);
    expect(matchMember("vân anh", members)).toBe(4);
  });

  it("bỏ cách xưng hô: Mr Dũng → Dũng", () => {
    expect(matchMember("Mr Dũng", members)).toBe(2);
  });

  it("tên Grab chứa trọn họ tên rút gọn: Long Trần → Trần Văn Long", () => {
    expect(matchMember("Long Trần", members)).toBe(1);
  });

  it("không chắc (2 người cùng tên) hoặc không ai giống → không ghép", () => {
    const twoNam = [
      { id: 7, fullName: "Nguyễn Văn Nam", displayName: "Nam Nguyễn" },
      { id: 8, fullName: "Trần Nam", displayName: "Nam Trần" },
    ];
    expect(matchMember("Nam", twoNam)).toBeNull();
    // "Long" trùng hẳn biệt danh của 1 người → ghép người đó dù người khác cũng có chữ Long
    expect(matchMember("Long", [...members, { id: 6, fullName: "Đỗ Long", displayName: "Long Đỗ" }])).toBe(1);
    expect(matchMember("Hoàng Yến", members)).toBeNull();
    expect(matchMember("", members)).toBeNull();
  });
});
