/**
 * Ngày giờ cho màn Lịch sử — luôn theo giờ Việt Nam (UTC+7, không đổi giờ mùa hè),
 * dùng chung phía server (cắt trang theo ngày) và phía trình duyệt (gom nhóm, tiêu đề ngày).
 */

const VN_OFFSET = "+07:00";
const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Thời điểm → ngày theo giờ VN "2026-11-27" */
export function vnDayKey(at: string | Date): string {
  return dayFormat.format(typeof at === "string" ? new Date(at) : at);
}

/** Thời điểm → "14:32" theo giờ VN */
export function formatTime(at: string | Date): string {
  return timeFormat.format(typeof at === "string" ? new Date(at) : at);
}

/** 00:00 giờ VN của ngày "2026-11-27" */
export function vnDayStart(dayKey: string): Date {
  return new Date(`${dayKey}T00:00:00${VN_OFFSET}`);
}

/** "2026-11-27" + 1 → "2026-11-28" (âm để lùi ngày) */
export function addDays(dayKey: string, days: number): string {
  const date = new Date(`${dayKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export interface DayHeading {
  /** "Hôm nay" / "Hôm qua", ngày khác thì null */
  relative: string | null;
  /** "Thứ Sáu" */
  weekday: string;
  /** "27/11/2026" */
  date: string;
}

/** Tiêu đề một ngày trong lịch sử */
export function dayHeading(dayKey: string, today: string): DayHeading {
  const [y, m, d] = dayKey.split("-");
  const relative = dayKey === today ? "Hôm nay" : dayKey === addDays(today, -1) ? "Hôm qua" : null;
  return { relative, weekday: WEEKDAYS[new Date(`${dayKey}T00:00:00Z`).getUTCDay()], date: `${d}/${m}/${y}` };
}

/** Gom các mục (đã xếp mới → cũ) theo ngày giờ VN, giữ nguyên thứ tự */
export function groupByDay<T extends { at: string }>(entries: T[]): { day: string; entries: T[] }[] {
  const groups: { day: string; entries: T[] }[] = [];
  for (const entry of entries) {
    const day = vnDayKey(entry.at);
    const last = groups.at(-1);
    if (last?.day === day) last.entries.push(entry);
    else groups.push({ day, entries: [entry] });
  }
  return groups;
}
