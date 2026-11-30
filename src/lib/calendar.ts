/**
 * Lịch uống theo tháng (giống lịch "Kỷ niệm"): mỗi tháng một khung 7 cột, thứ Hai đầu tuần.
 * Ngày dạng "2026-11-27", tháng dạng "2026-11" — dùng chung phía server và trình duyệt.
 */

/** Tiêu đề cột: thứ Hai → Chủ nhật */
export const WEEKDAY_SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

/** Một ô hiện tối đa 2 icon món; từ 3 món trở lên thì 1 icon + "+N" */
export const TILE_MAX_ICONS = 2;

/** "2026-11-27" → "2026-11" */
export function monthOf(day: string): string {
  return day.slice(0, 7);
}

/** "2026-11" + 2 → "2027-01" (âm để lùi tháng) */
export function addMonths(month: string, months: number): string {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + months;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

/** Số ngày của tháng ("2026-02" → 28) */
export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Ngày đầu / ngày cuối tháng: "2026-11" → ["2026-11-01", "2026-11-30"] */
export function monthRange(month: string): [string, string] {
  return [`${month}-01`, `${month}-${String(daysInMonth(month)).padStart(2, "0")}`];
}

/** "2026-11" → "Tháng 11 2026" */
export function monthTitle(month: string): string {
  const [y, m] = month.split("-");
  return `Tháng ${Number(m)} ${y}`;
}

/**
 * Lưới ngày của tháng: các hàng 7 ô (thứ Hai → Chủ nhật), ô trước ngày 1 là null.
 * Hàng cuối không thêm ô trống phía sau.
 */
export function monthGrid(month: string): (string | null)[][] {
  const first = new Date(`${month}-01T00:00:00Z`);
  // getUTCDay: 0 = Chủ nhật → đổi sang 0 = thứ Hai
  const lead = (first.getUTCDay() + 6) % 7;
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= daysInMonth(month); d++) cells.push(`${month}-${String(d).padStart(2, "0")}`);
  const rows: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

/**
 * Chọn icon cho ô ngày: 1–2 món → hiện đủ; 3 món trở lên → hiện món đầu + "+N" (N = số món còn lại).
 * Món nên xếp sẵn (nhiều phần nhất trước) — món đầu là món nổi bật của ngày.
 */
export function tileIcons<T>(items: T[]): { shown: T[]; more: number } {
  if (items.length <= TILE_MAX_ICONS) return { shown: items, more: 0 };
  return { shown: items.slice(0, 1), more: items.length - 1 };
}
