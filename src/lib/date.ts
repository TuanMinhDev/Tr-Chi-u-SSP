/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD */
export function todayVn(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

/** "2026-11-26" → "26/11/2026" */
export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

const dateTimeParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  hourCycle: "h23",
});

/** Thời điểm → "15:30 · 26/11" theo giờ Việt Nam */
export function formatDateTime(iso: string): string {
  const part = Object.fromEntries(dateTimeParts.formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
  return `${part.hour}:${part.minute} · ${part.day}/${part.month}`;
}

/** Kiểm tra chuỗi YYYY-MM-DD có phải ngày thật (loại 2026-02-30) */
export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** "2026-11-26" → Date 00:00 UTC (cột @db.Date của MySQL) */
export function isoDateToDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`);
}

/** Date của cột @db.Date → "2026-11-26" */
export function dateToIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
