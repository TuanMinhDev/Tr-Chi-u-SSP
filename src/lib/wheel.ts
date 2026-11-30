/**
 * Vòng quay ý kiến — hằng số + phép tính góc quay, dùng chung máy chủ và trình duyệt.
 * Các ô xếp theo chiều kim đồng hồ bắt đầu từ đỉnh; kim chỉ cố định ở đỉnh.
 * Máy chủ chọn ô trúng; máy nào đang mở vòng quay cũng quay tới đúng ô đó.
 */

/** Tối đa số ý kiến trên một vòng (nhiều hơn thì chữ trên vòng không đọc nổi) */
export const WHEEL_MAX_ENTRIES = 24;
/** Mỗi người tối đa ngần này ý kiến đang nằm trên vòng */
export const WHEEL_MAX_PER_PERSON = 5;
export const WHEEL_TEXT_MAX = 40;
/** Thời gian vòng quay trên màn hình (ms) — khớp transition trong SpinWheel */
export const WHEEL_SPIN_MS = 4200;
/** Sau một lần quay phải chờ ngần này mới quay / làm vòng mới tiếp, để máy khác kịp xem quay xong */
export const WHEEL_SPIN_LOCK_MS = 6000;
/** Trình duyệt hỏi máy chủ mỗi ngần này để thấy ý kiến / lần quay mới của người khác */
export const WHEEL_POLL_MS = 1500;

/** Ô đang nằm dưới kim khi vòng đã xoay `rotation` độ theo chiều kim đồng hồ */
export function indexAtPointer(count: number, rotation: number): number {
  const seg = 360 / count;
  const angle = (((360 - (rotation % 360)) % 360) + 360) % 360;
  return Math.min(count - 1, Math.floor(angle / seg));
}

/**
 * Góc quay tới ô `index` (đã chọn sẵn): quay thêm ít nhất `turns` vòng cho đã mắt,
 * dừng lệch tâm ô theo `jitter` (0–1) để trông tự nhiên.
 */
export function rotationTo(count: number, index: number, from: number, jitter = 0.5, turns = 5): number {
  if (count < 2) return from;
  const seg = 360 / count;
  const offset = (jitter - 0.5) * seg * 0.7;
  const target = (((360 - (index + 0.5) * seg + offset) % 360) + 360) % 360;
  const current = ((from % 360) + 360) % 360;
  const delta = (target - current + 360) % 360;
  return from + turns * 360 + delta;
}

/** Độ lệch "ngẫu nhiên" nhưng cố định theo lần quay → máy nào cũng dừng cùng một chỗ */
export function spinJitter(spinId: number): number {
  return ((spinId * 7919) % 1000) / 1000;
}

/** "Hồ Tuấn Minh (Minh)" — biệt danh trùng họ tên thì chỉ hiện một lần */
export function personLabel(p: { fullName: string; displayName: string }): string {
  const full = p.fullName.trim();
  const nick = p.displayName.trim();
  if (!full) return nick;
  if (!nick || nick.toLocaleLowerCase("vi") === full.toLocaleLowerCase("vi")) return full;
  return `${full} (${nick})`;
}

/** Ý kiến người dùng gõ: bỏ khoảng trắng thừa */
export function cleanOpinion(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

/** So trùng ý kiến: không phân biệt hoa thường, khoảng trắng thừa */
export function sameOpinion(a: string, b: string): boolean {
  return cleanOpinion(a).toLocaleLowerCase("vi") === cleanOpinion(b).toLocaleLowerCase("vi");
}
