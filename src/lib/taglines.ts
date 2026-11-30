/** Câu chào dưới "Chào …" ở trang chủ — mỗi lần mở app đổi một câu */
export const TAGLINES = [
  "Trà chiều nay ai trả nhỉ?",
  "Hôm nay ai mời cả phòng đây?",
  "Ly trà sữa đang gọi tên bạn đó!",
  "Ba giờ rồi, tới giờ trà chiều thôi!",
  "Uống trước, chia tiền sau — app lo hết.",
  "Trân châu đầy ly, tiền nong rõ ràng.",
  "Hôm nay đến lượt ai bao nhỉ?",
  "Chụp cái bill, chia trong một nốt nhạc.",
  "Deadline để sau, trà sữa trước đã.",
  "Nợ trà sữa là nợ khó quên đó nha!",
  "Một ly cho tỉnh, hai ly cho vui.",
  "Trà đào hay trà sữa, quan trọng là có hội.",
  "Chiều nay ít đường hay full topping?",
  "Làm việc chăm chỉ, trà chiều xứng đáng!",
  "Đặt đơn đi, chia tiền để app lo.",
  "Thêm một ly cho chiều thêm vui nào!",
] as const;

/** Không lặp lại mấy câu vừa hiện gần đây */
export const TAGLINE_NO_REPEAT = 5;

/** Chọn ngẫu nhiên một câu không nằm trong `recent` (các câu vừa hiện), trả về vị trí trong TAGLINES */
export function pickTagline(recent: number[], rand: () => number = Math.random): number {
  const skip = new Set(recent.slice(-Math.min(TAGLINE_NO_REPEAT, TAGLINES.length - 1)));
  const choices = TAGLINES.map((_, i) => i).filter((i) => !skip.has(i));
  return choices[Math.floor(rand() * choices.length) % choices.length];
}
