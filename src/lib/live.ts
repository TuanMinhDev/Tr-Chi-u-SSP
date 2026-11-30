/**
 * Cập nhật trực tiếp: khi đang mở app, mỗi máy hỏi máy chủ "có gì mới không" sau mỗi khoảng này.
 * Có ai báo đã trả / người nhận bấm "Đã nhận" / hoá đơn đổi → các máy liên quan tải lại trong ~2 giây.
 * Tab ẩn (khoá máy, chuyển app) thì ngừng hỏi; mở lại là hỏi ngay.
 */
export const LIVE_POLL_MS = 2000;

/** Số thông báo mới nhất gửi kèm mỗi nhịp, để bật lên ngay trên máy người nhận */
export const LIVE_NOTICES = 3;
