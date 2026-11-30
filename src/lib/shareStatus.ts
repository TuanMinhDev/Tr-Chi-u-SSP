/**
 * Trạng thái một khoản suy ra từ "phải trả" và "đã trả":
 * còn nợ = amount − paidAmount; > 0 còn nợ, = 0 xong, < 0 trả thừa → người trả quán hoàn lại.
 * Dùng khi duyệt, khi admin nhập số tiền thực nhận, khi admin sửa hoá đơn đã gửi.
 */
export type SettledStatus = "PENDING" | "REFUND" | "CONFIRMED";

export function outstanding(share: { amount: number; paidAmount: number }): number {
  return share.amount - share.paidAmount;
}

export function settleStatus(amount: number, paidAmount: number): SettledStatus {
  const left = amount - paidAmount;
  if (left > 0) return "PENDING";
  if (left < 0) return "REFUND";
  return "CONFIRMED";
}

/** Tự duyệt khoản đã báo chuyển nếu người trả quán không bấm sau 2 ngày */
export const AUTO_CONFIRM_AFTER_MS = 2 * 24 * 60 * 60 * 1000;

/**
 * Có được tự duyệt không: báo chuyển NHIỀU HƠN số còn nợ (gõ nhầm 350.000 thay vì 35.000…) thì không tự duyệt —
 * người trả quán phải tự kiểm tra, tránh app tự ghi "cần hoàn lại" số tiền vô lý.
 */
export function canAutoConfirm(share: { amount: number; paidAmount: number; claimAmount: number | null }): boolean {
  return (share.claimAmount ?? 0) <= share.amount - share.paidAmount;
}
