/**
 * Quy phí mở phòng ra ly trà sữa cho dễ hình dung ("chỉ bằng một ly trà sữa thôi").
 * Admin đổi mức phí thì câu chữ tự đổi theo, không ghi "một ly" khi phí bằng mấy ly.
 */

/** Giá một ly trà sữa dùng để quy đổi */
export const TEA_PRICE = 50_000;

/** Số ly trà sữa tương ứng (ít nhất 1) */
export function teaCupCount(amount: number): number {
  return Math.max(1, Math.round(amount / TEA_PRICE));
}

/** "một ly trà sữa" / "2 ly trà sữa" */
export function teaCups(amount: number): string {
  const cups = teaCupCount(amount);
  return cups === 1 ? "một ly trà sữa" : `${cups} ly trà sữa`;
}

/** So phí với ly trà sữa: "chưa tới một ly trà sữa" / "chỉ bằng một ly trà sữa thôi" / "bằng khoảng 2 ly trà sữa" */
export function feeVsTea(amount: number): string {
  if (amount < 40_000) return "chưa tới một ly trà sữa";
  if (teaCupCount(amount) === 1) return "chỉ bằng một ly trà sữa thôi";
  return `bằng khoảng ${teaCups(amount)}`;
}
