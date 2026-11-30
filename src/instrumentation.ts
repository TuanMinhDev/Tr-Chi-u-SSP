/**
 * Chạy 1 lần khi server Next khởi động, rồi mỗi giờ:
 * - tự duyệt các khoản đã báo chuyển quá 2 ngày
 * - xoá ảnh quá IMAGE_KEEP_DAYS (25) ngày (ảnh hoá đơn, ảnh xe, ảnh bill chuyển khoản)
 * (Mở trang cũng kiểm tra — xem autoConfirmIfDue / cleanupImagesIfDue — nên server tắt / bật lại vẫn đúng hạn.)
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.VERCEL) {
    if (!process.env.CLOUDINARY_URL) console.error("[config] Thiếu CLOUDINARY_URL — trên Vercel không lưu ảnh được");
    return; // Vercel: không có server chạy liên tục → việc định kỳ chạy qua /api/cron (vercel.json)
  }
  const { autoConfirmExpiredClaims } = await import("./server/services/autoConfirm");
  const { deleteExpiredImages } = await import("./server/services/imageCleanup");
  const run = () => {
    autoConfirmExpiredClaims().catch((err) => console.error("[autoConfirm]", err));
    deleteExpiredImages().catch((err) => console.error("[imageCleanup]", err));
  };
  setTimeout(run, 30_000);
  setInterval(run, 60 * 60 * 1000).unref();
}
