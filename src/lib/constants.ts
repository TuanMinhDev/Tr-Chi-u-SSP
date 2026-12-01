/** Tên cookie phiên đăng nhập — dùng ở cả proxy.ts và server/session.ts */
export const SESSION_COOKIE = "tcssp_session";

/**
 * Không làm tròn: mỗi người chuyển đúng đến từng đồng (mã QR cũng đúng số đó).
 * Chia đều không hết (vd 100.000đ / 3) thì người trả quán gánh vài đồng lẻ để tổng vẫn khớp.
 */
export const ROUND_TO = 1;

/** Tiền tố nội dung chuyển khoản */
export const TRANSFER_PREFIX = "TCSSP";

/** Ảnh hoá đơn, ảnh hoá đơn xe, ảnh bill chuyển khoản tự xoá sau số ngày này (dữ liệu hoá đơn vẫn giữ) */
export const IMAGE_KEEP_DAYS = 25;

/** Số ảnh tối đa cho 1 hoá đơn (đơn Grab dài cuộn chụp nhiều ảnh) — dùng chung server + màn chọn ảnh */
export const MAX_BILL_IMAGES = 6;

/** Người trả quán "Nhắc" một người còn nợ: tối đa 1 lần trong số giờ này (tránh nhắc dồn dập) */
export const REMIND_COOLDOWN_HOURS = 12;
