import { describe, expect, it } from "vitest";
import {
  HAIR_FEMALE,
  HAIR_MALE,
  isAvatarLook,
  lookMatchesGender,
  randomLook,
  resolveLook,
  seededRandom,
} from "@/lib/avatar/look";
import { splitBill, type SplitInput } from "@/lib/billSplit";
import { drinkKind } from "@/lib/drinkKind";
import { generateJoinCode, isJoinCodeShape, normalizeJoinCode } from "@/lib/joinCode";
import { cloudinaryConfig, cloudinarySignature } from "@/server/cloudinary";
import { extractJson } from "@/server/services/billScan/failure";
import { aiSettingsSchema, createAiKeySchema } from "@/server/validators/ai";
import { cleanOpinion, indexAtPointer, personLabel, rotationTo, sameOpinion, spinJitter } from "@/lib/wheel";
import { avatarMatchesGender, registerFieldsSchema } from "@/server/validators/auth";

describe("avatar theo giới tính", () => {
  it("random 200 lần: luôn hợp lệ và kiểu tóc đúng giới tính", () => {
    const rng = seededRandom(42);
    for (let i = 0; i < 200; i++) {
      const male = randomLook("MALE", rng);
      const female = randomLook("FEMALE", rng);
      expect(isAvatarLook(male) && isAvatarLook(female)).toBe(true);
      expect((HAIR_MALE as readonly string[]).includes(male.hair)).toBe(true);
      expect((HAIR_FEMALE as readonly string[]).includes(female.hair)).toBe(true);
      expect(["beard", "mustache"]).not.toContain(female.extra);
      expect(["bow", "earrings"]).not.toContain(male.extra);
    }
  });

  it("người cũ chưa có avatar: avatar cố định theo id", () => {
    expect(resolveLook(7, null, null)).toEqual(resolveLook(7, null, null));
    expect(lookMatchesGender(resolveLook(9, "FEMALE", null), "FEMALE")).toBe(true);
  });

  it("avatar lưu sai định dạng thì bỏ qua", () => {
    expect(isAvatarLook({ hair: "mohawk" })).toBe(false);
    expect(resolveLook(3, "MALE", { hair: "mohawk" }).hair).not.toBe("mohawk");
  });

  it("đăng ký: avatar phải khớp giới tính, mã phòng được chuẩn hoá", () => {
    const base = {
      fullName: "Đỗ Hải Vân",
      displayName: "Vân",
      phone: "0912345678",
      bankBin: "970407",
      bankAccountNo: "19034567890",
      password: "trachieu",
      gender: "FEMALE" as const,
      avatar: randomLook("FEMALE", seededRandom(1)),
      roomCode: "kt7m 4q",
    };
    const parsed = registerFieldsSchema.parse(base);
    expect(parsed.roomCode).toBe("KT7M4Q");
    expect(avatarMatchesGender(parsed)).toBe(true);
    expect(avatarMatchesGender({ ...parsed, avatar: randomLook("MALE", seededRandom(1)) })).toBe(false);
  });
});

describe("mã phòng", () => {
  it("mã app tự cấp: 6 ký tự, không có ký tự dễ nhầm", () => {
    const rng = seededRandom(5);
    for (let i = 0; i < 100; i++) {
      const code = generateJoinCode(rng);
      expect(isJoinCodeShape(code)).toBe(true);
      expect(code).not.toMatch(/[01OIL]/);
    }
  });

  it("mã admin tự nhập: chuẩn hoá (bỏ dấu, viết hoa, bỏ dấu cách / gạch) và 4–12 ký tự chữ / số", () => {
    expect(normalizeJoinCode(" kt-7m4q ")).toBe("KT7M4Q");
    expect(normalizeJoinCode("Phòng Kỹ thuật")).toBe("PHONGKYTHUAT");
    expect(normalizeJoinCode("đội 01")).toBe("DOI01");
    expect(isJoinCodeShape("KD01")).toBe(true);
    expect(isJoinCodeShape("TRACHIEU10")).toBe(true);
    expect(isJoinCodeShape("PHONGKYTHUAT")).toBe(true);
    expect(isJoinCodeShape("ABC")).toBe(false);
    expect(isJoinCodeShape("PHONGKYTHUAT1")).toBe(false);
    expect(isJoinCodeShape("kd01")).toBe(false);
    expect(isJoinCodeShape("")).toBe(false);
  });
});

describe("tiền xe", () => {
  const base: SplitInput = { mode: "EQUAL", participantIds: [1, 2, 3, 4], payerId: 1, items: [], extras: [], roundTo: 1000 };

  it("chia đều: món chia cả nhóm, tiền xe chỉ chia cho người đi chuyến đó", () => {
    const r = splitBill({
      ...base,
      items: [
        { amount: 200_000, eaters: [] },
        { amount: 60_000, eaters: [{ userId: 2, portions: 1 }, { userId: 3, portions: 1 }], ride: true },
      ],
    });
    const amount = (id: number) => r.shares.find((s) => s.userId === id)!.amount;
    expect(amount(2)).toBe(80_000);
    expect(amount(3)).toBe(80_000);
    expect(amount(4)).toBe(50_000);
    expect(amount(1)).toBe(50_000);
    expect(r.grandTotal).toBe(260_000);
  });

  it("chưa chọn ai đi xe thì chia cả nhóm", () => {
    const r = splitBill({ ...base, items: [{ amount: 40_000, eaters: [], ride: true }] });
    expect(r.shares.every((s) => s.amount === 10_000)).toBe(true);
  });

  it("chia theo món: tiền xe vẫn chia cho người đi", () => {
    const r = splitBill({
      ...base,
      mode: "ITEMS",
      items: [
        { amount: 50_000, eaters: [{ userId: 2, portions: 1 }] },
        { amount: 30_000, eaters: [{ userId: 2, portions: 1 }, { userId: 4, portions: 1 }], ride: true },
      ],
    });
    expect(r.shares.find((s) => s.userId === 2)!.amount).toBe(65_000);
    expect(r.shares.find((s) => s.userId === 4)!.amount).toBe(15_000);
  });
});

describe("icon món", () => {
  it("đoán loại món theo tên", () => {
    expect(drinkKind("Trà sữa trân châu")).toBe("milk");
    expect(drinkKind("Bạc xỉu đá (L)")).toBe("coffee");
    expect(drinkKind("Trà đào cam sả")).toBe("fruit");
    expect(drinkKind("Combo 3 bánh tart trứng")).toBe("cake");
    expect(drinkKind("Bánh tráng trộn")).toBe("bowl");
    expect(drinkKind("Ô long nóng")).toBe("tea");
    expect(drinkKind("GrabCar", true)).toBe("ride");
  });
});

describe("vòng quay", () => {
  it("ô dừng dưới kim đúng là ô máy chủ đã chọn, và luôn quay thêm ít nhất 5 vòng", () => {
    const rng = seededRandom(9);
    let rotation = 0;
    for (const count of [2, 3, 5, 8, 12, 24]) {
      for (let i = 0; i < 50; i++) {
        const index = Math.floor(rng() * count);
        const next = rotationTo(count, index, rotation, rng());
        expect(next - rotation).toBeGreaterThanOrEqual(5 * 360);
        expect(indexAtPointer(count, next)).toBe(index);
        rotation = next;
      }
    }
  });

  it("mọi máy dừng cùng một chỗ cho cùng một lần quay", () => {
    expect(spinJitter(17)).toBe(spinJitter(17));
    for (const id of [1, 2, 99, 12345]) {
      expect(spinJitter(id)).toBeGreaterThanOrEqual(0);
      expect(spinJitter(id)).toBeLessThan(1);
    }
    expect(rotationTo(1, 0, 90)).toBe(90);
  });

  it("tên người nhập: Họ tên (biệt danh), trùng thì hiện một lần", () => {
    expect(personLabel({ fullName: "Hồ Tuấn Minh", displayName: "Minh béo" })).toBe("Hồ Tuấn Minh (Minh béo)");
    expect(personLabel({ fullName: "Lan", displayName: "lan" })).toBe("Lan");
    expect(personLabel({ fullName: " ", displayName: "Na" })).toBe("Na");
  });

  it("ý kiến: gộp khoảng trắng, so trùng không phân biệt hoa thường", () => {
    expect(cleanOpinion("  Trà   đào  ")).toBe("Trà đào");
    expect(sameOpinion("TRÀ ĐÀO", " trà  đào")).toBe(true);
    expect(sameOpinion("Trà đào", "Trà sữa")).toBe(false);
  });
});

describe("key AI nhiều nơi cấp", () => {
  it("gỡ JSON khỏi chữ thừa / ```json của model miễn phí", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toBe('{"a":1}');
    expect(extractJson('Đây là kết quả: {"a":{"b":2}} xong')).toBe('{"a":{"b":2}}');
    expect(extractJson("không có json")).toBe("không có json");
  });

  it("chặn dán nhầm loại key; tên model OpenRouter dạng hãng/model", () => {
    const or = "sk-or-v1-" + "a".repeat(40);
    expect(createAiKeySchema.safeParse({ provider: "OPENROUTER", label: "OR", apiKey: or }).success).toBe(true);
    expect(createAiKeySchema.safeParse({ provider: "GEMINI", label: "G", apiKey: or }).success).toBe(false);
    expect(createAiKeySchema.safeParse({ provider: "OPENROUTER", label: "OR", apiKey: "AIzaSy" + "a".repeat(30) }).success).toBe(false);
    expect(createAiKeySchema.parse({ label: "G", apiKey: "AIzaSy" + "a".repeat(30) }).provider).toBe("GEMINI");
    expect(aiSettingsSchema.safeParse({ openrouterModel: "google/gemma-4-31b-it:free" }).success).toBe(true);
    expect(aiSettingsSchema.safeParse({ openrouterModel: "nvidia/nemotron-3.5-super-vl:free" }).success).toBe(true);
    expect(aiSettingsSchema.safeParse({ openrouterModel: "google/gemma-4-26b-a4b-it:free" }).success).toBe(true);
    expect(aiSettingsSchema.safeParse({ openrouterModel: "gemma-4" }).success).toBe(false);
    expect(aiSettingsSchema.safeParse({}).success).toBe(false);
  });
});

describe("Cloudinary", () => {
  it("chữ ký API giống ví dụ trong tài liệu Cloudinary", () => {
    // https://cloudinary.com/documentation/authentication_signatures — ví dụ api_secret "abcd"
    expect(
      cloudinarySignature({ eager: "w_400,h_300,c_pad|w_260,h_200,c_crop", public_id: "sample_image", timestamp: 1315060510 }, "abcd"),
    ).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });

  it("đọc CLOUDINARY_URL; sai dạng thì báo rõ", () => {
    const before = process.env.CLOUDINARY_URL;
    process.env.CLOUDINARY_URL = "cloudinary://123:abc%2Fxyz@my-cloud";
    expect(cloudinaryConfig()).toMatchObject({ apiKey: "123", apiSecret: "abc/xyz", cloudName: "my-cloud", apiBase: "https://api.cloudinary.com" });
    process.env.CLOUDINARY_URL = "https://my-cloud";
    expect(() => cloudinaryConfig()).toThrow("CLOUDINARY_URL sai dạng");
    process.env.CLOUDINARY_URL = before ?? "";
    expect(cloudinaryConfig()).toBeNull();
  });
});
