/**
 * Mã vào phòng do admin tự đặt: 4–12 ký tự chữ không dấu / số, không phân biệt hoa thường.
 * Mã app tự cấp (phòng cũ chưa có mã) thì bỏ các ký tự dễ nhầm (0/O, 1/I/L).
 */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const JOIN_CODE_MIN = 4;
export const JOIN_CODE_MAX = 12;
const GENERATED_LENGTH = 6;
export const JOIN_CODE_RULE = `Mã phòng ${JOIN_CODE_MIN}–${JOIN_CODE_MAX} ký tự, chỉ gồm chữ không dấu và số`;

export function generateJoinCode(rng: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < GENERATED_LENGTH; i++) code += ALPHABET[Math.floor(rng() * ALPHABET.length) % ALPHABET.length];
  return code;
}

/** Người dùng gõ "phòng kd-01" → "PHONGKD01" (bỏ dấu, viết hoa, bỏ ký tự khác chữ / số) */
export function normalizeJoinCode(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "D")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function isJoinCodeShape(code: string): boolean {
  return new RegExp(`^[A-Z0-9]{${JOIN_CODE_MIN},${JOIN_CODE_MAX}}$`).test(code);
}
