/**
 * Vòng quay "Hôm nay ăn gì / uống gì" — phép tính góc quay.
 * Các ô xếp theo chiều kim đồng hồ bắt đầu từ đỉnh; kim chỉ cố định ở đỉnh.
 */

/** Ô đang nằm dưới kim khi vòng đã xoay `rotation` độ theo chiều kim đồng hồ */
export function indexAtPointer(count: number, rotation: number): number {
  const seg = 360 / count;
  const angle = (((360 - (rotation % 360)) % 360) + 360) % 360;
  return Math.min(count - 1, Math.floor(angle / seg));
}

/**
 * Chọn ngẫu nhiên một ô và tính góc quay tới đó: quay thêm ít nhất `turns` vòng cho đã mắt,
 * dừng lệch tâm ô một chút để trông tự nhiên.
 */
export function spinTo(count: number, from: number, rng: () => number = Math.random, turns = 5): { index: number; rotation: number } {
  if (count < 2) return { index: 0, rotation: from };
  const seg = 360 / count;
  const index = Math.floor(rng() * count) % count;
  const jitter = (rng() - 0.5) * seg * 0.7;
  const target = (((360 - (index + 0.5) * seg + jitter) % 360) + 360) % 360;
  const current = ((from % 360) + 360) % 360;
  const delta = (target - current + 360) % 360;
  return { index, rotation: from + turns * 360 + delta };
}
