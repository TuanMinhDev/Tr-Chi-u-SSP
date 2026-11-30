/**
 * Chuẩn hoá số điện thoại để đăng nhập: bỏ khoảng trắng / dấu chấm / gạch, +84 → 0.
 * Chuỗi không phải số (vd tài khoản "admin" tạo sẵn) thì giữ nguyên, viết thường.
 */
export function normalizePhone(input: string): string {
  const compact = input.trim().replace(/[\s.\-()]/g, "");
  if (/^\+?84\d{9}$/.test(compact)) return `0${compact.replace(/^\+?84/, "")}`;
  return compact.toLowerCase();
}

/** Số di động Việt Nam: 10 số, bắt đầu bằng 0 */
export function isValidPhone(phone: string): boolean {
  return /^0\d{9}$/.test(phone);
}
