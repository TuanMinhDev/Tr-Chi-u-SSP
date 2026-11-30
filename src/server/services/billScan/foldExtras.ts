/**
 * Chia phụ phí / giảm giá (phí ship, phí dịch vụ, khuyến mãi…) vào từng món theo tỷ lệ tiền món,
 * giống đơn hàng nhóm Grab tự tính vào tiền từng người. Dùng phần dư lớn nhất để tổng khớp tới từng đồng.
 */
export function foldExtrasIntoItems<T extends { amount: number; quantity: number; unitPrice: number }>(
  items: T[],
  extras: number[],
): T[] {
  const extrasTotal = extras.reduce((t, a) => t + a, 0);
  const itemsTotal = items.reduce((t, i) => t + i.amount, 0);
  if (extrasTotal === 0 || itemsTotal <= 0) return items;

  const target = Math.max(0, itemsTotal + extrasTotal);
  const exact = items.map((i) => (i.amount * target) / itemsTotal);
  const floored = exact.map(Math.floor);
  let left = target - floored.reduce((t, a) => t + a, 0);
  const order = exact.map((v, i) => ({ i, rest: v - Math.floor(v) })).sort((a, b) => b.rest - a.rest);
  for (const { i } of order) {
    if (left <= 0) break;
    floored[i] += 1;
    left -= 1;
  }

  return items.map((item, i) => ({
    ...item,
    amount: floored[i],
    unitPrice: Math.round(floored[i] / Math.max(1, item.quantity)),
  }));
}
