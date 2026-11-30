/**
 * Avatar nhân vật hoạt hình — dùng chung trình duyệt + server.
 * Mỗi người lưu một "look" (kiểu tóc, màu, phụ kiện…); app tự vẽ bằng SVG nên không cần lưu ảnh.
 * Lúc đăng ký chọn Nam / Nữ → chọn ngẫu nhiên trong bộ kiểu tóc + phụ kiện của giới tính đó.
 */

export type Gender = "MALE" | "FEMALE";

export const HAIR_MALE = ["short", "sidepart", "buzz", "spiky", "quiff", "curly", "cap", "beanie"] as const;
export const HAIR_FEMALE = ["long", "bob", "bun", "pony", "pigtails", "braid", "curlylong", "headband"] as const;
export type HairStyle = (typeof HAIR_MALE)[number] | (typeof HAIR_FEMALE)[number];

export const HAIR_COLORS = ["#1f1a17", "#2b1d14", "#3b2416", "#5a3420", "#6b3b1f", "#8a4b2a", "#b8743a"] as const;
export const SKIN_TONES = ["#f7d6bc", "#f1c9a8", "#e8b892", "#d9a37b"] as const;
export const SHIRT_COLORS = [
  "#b0561b", "#e48aa3", "#de864c", "#8f6fd6", "#4c8bd6", "#169c8a",
  "#5aa36f", "#e2b13c", "#f08c6a", "#6b7bd6", "#c0504d", "#3f8f9c",
] as const;
export const ACCENT_COLORS = ["#1864ab", "#2f7a4b", "#c0504d", "#8f6fd6", "#e2b13c", "#de864c", "#e48aa3"] as const;

export const EXTRAS = ["none", "glasses", "beard", "mustache", "bow", "earrings"] as const;
export type AvatarExtra = (typeof EXTRAS)[number];

export interface AvatarLook {
  hair: HairStyle;
  hairColor: string;
  skin: string;
  shirt: string;
  /** Màu mũ / nơ / băng đô / dây buộc tóc */
  accent: string;
  extra: AvatarExtra;
  /** 0 cười mỉm · 1 cười há miệng · 2 cười nhẹ */
  mouth: number;
  /** 0 mắt tròn · 1 mắt cười híp */
  eyes: number;
  /** 0 cổ chữ V · 1 cổ tròn */
  collar: number;
}

/** Sinh số ngẫu nhiên có hạt giống — cùng hạt giống ra cùng avatar */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const pick = <T>(list: readonly T[], rng: () => number): T => list[Math.floor(rng() * list.length) % list.length];

const MALE_EXTRAS: AvatarExtra[] = ["none", "none", "glasses", "beard", "mustache"];
const FEMALE_EXTRAS: AvatarExtra[] = ["none", "none", "glasses", "bow", "earrings", "earrings"];
/** Kiểu tóc đã có phụ kiện trên đầu thì không gắn thêm nơ */
const NO_BOW: HairStyle[] = ["pigtails", "headband"];

export function hairStylesOf(gender: Gender): readonly HairStyle[] {
  return gender === "MALE" ? HAIR_MALE : HAIR_FEMALE;
}

export function randomLook(gender: Gender, rng: () => number = Math.random): AvatarLook {
  const hair = pick(hairStylesOf(gender), rng);
  let extra = pick(gender === "MALE" ? MALE_EXTRAS : FEMALE_EXTRAS, rng);
  if (extra === "bow" && NO_BOW.includes(hair)) extra = "none";
  return {
    hair,
    hairColor: pick(HAIR_COLORS, rng),
    skin: pick(SKIN_TONES, rng),
    shirt: pick(SHIRT_COLORS, rng),
    accent: pick(ACCENT_COLORS, rng),
    extra,
    mouth: Math.floor(rng() * 3),
    eyes: rng() < 0.2 ? 1 : 0,
    collar: rng() < 0.5 ? 0 : 1,
  };
}

/**
 * Avatar dùng để hiện: avatar đã lưu, hoặc (người cũ chưa có avatar) avatar cố định theo id
 * để lần nào mở app cũng giống nhau.
 */
export function resolveLook(userId: number, gender: Gender | null, saved: unknown): AvatarLook {
  if (isAvatarLook(saved)) return saved;
  const rng = seededRandom(userId * 7919 + 17);
  return randomLook(gender ?? (rng() < 0.5 ? "MALE" : "FEMALE"), rng);
}

const HAIRS: readonly string[] = [...HAIR_MALE, ...HAIR_FEMALE];

export function isAvatarLook(value: unknown): value is AvatarLook {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    HAIRS.includes(v.hair as string) &&
    (HAIR_COLORS as readonly string[]).includes(v.hairColor as string) &&
    (SKIN_TONES as readonly string[]).includes(v.skin as string) &&
    (SHIRT_COLORS as readonly string[]).includes(v.shirt as string) &&
    (ACCENT_COLORS as readonly string[]).includes(v.accent as string) &&
    (EXTRAS as readonly string[]).includes(v.extra as string) &&
    [0, 1, 2].includes(v.mouth as number) &&
    [0, 1].includes(v.eyes as number) &&
    [0, 1].includes(v.collar as number)
  );
}

/** Kiểu tóc có khớp giới tính không (chặn gửi avatar lệch giới tính) */
export function lookMatchesGender(look: AvatarLook, gender: Gender): boolean {
  return (hairStylesOf(gender) as readonly string[]).includes(look.hair);
}

/** Đoán giới tính theo kiểu tóc (người cũ chưa chọn giới tính) */
export function genderOfLook(look: AvatarLook): Gender {
  return (HAIR_MALE as readonly string[]).includes(look.hair) ? "MALE" : "FEMALE";
}
