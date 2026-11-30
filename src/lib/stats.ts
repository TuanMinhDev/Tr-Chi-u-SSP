import { addMonths, monthRange } from "./calendar";

/**
 * Kỳ thống kê: một tháng ("2026-11") hoặc cả năm ("2026") — theo ngày trên hoá đơn.
 * Dùng chung phía server (lọc hoá đơn) và trình duyệt (nút ‹ ›, tiêu đề, biểu đồ).
 */
export type StatsPeriod = string;

/** Số tháng hiện trên biểu đồ khi xem theo tháng (tháng đang xem + 5 tháng trước) */
export const TREND_MONTHS = 6;

export const isYearPeriod = (period: StatsPeriod) => /^\d{4}$/.test(period);

/** Ngày đầu / ngày cuối của kỳ */
export function periodRange(period: StatsPeriod): [string, string] {
  if (isYearPeriod(period)) return [`${period}-01-01`, `${period}-12-31`];
  return monthRange(period);
}

/** Kỳ liền trước (tháng trước / năm trước) hoặc liền sau (`step` = 1) */
export function shiftPeriod(period: StatsPeriod, step: number): StatsPeriod {
  return isYearPeriod(period) ? String(Number(period) + step) : addMonths(period, step);
}

/** "2026-11" → "Tháng 11/2026", "2026" → "Năm 2026" */
export function periodLabel(period: StatsPeriod): string {
  if (isYearPeriod(period)) return `Năm ${period}`;
  const [y, m] = period.split("-");
  return `Tháng ${Number(m)}/${y}`;
}

/** "tháng trước" / "năm trước" — dùng trong dòng so sánh */
export const previousLabel = (period: StatsPeriod) => (isYearPeriod(period) ? "năm trước" : "tháng trước");

/** Các tháng trên biểu đồ: xem năm → 12 tháng của năm; xem tháng → tháng đó + 5 tháng trước */
export function trendMonths(period: StatsPeriod): string[] {
  if (isYearPeriod(period)) return Array.from({ length: 12 }, (_, i) => `${period}-${String(i + 1).padStart(2, "0")}`);
  return Array.from({ length: TREND_MONTHS }, (_, i) => addMonths(period, i - (TREND_MONTHS - 1)));
}

/** Số tiền gọn cho nhãn cột: 312000 → "312k", 1250000 → "1,3tr" */
export function compactVnd(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(amount >= 10_000_000 ? 0 : 1).replace(".", ",").replace(/,0$/, "")}tr`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`;
  return String(amount);
}

/** Thời gian trả nợ trung bình: 40 phút · 3 giờ · 1,5 ngày */
export function formatDuration(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  if (minutes < 60) return `${minutes} phút`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} giờ`;
  return `${(hours / 24).toFixed(1).replace(".", ",").replace(/,0$/, "")} ngày`;
}
