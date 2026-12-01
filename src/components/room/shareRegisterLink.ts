"use client";

import { showSuccess } from "@/client/api";
import { copyText } from "@/lib/copyText";

/** Link đăng ký, có mã phòng thì gắn ở cuối (…/register?code=TRACHIEUSSP) → ô mã phòng tự điền, đăng ký xong vào thẳng phòng */
export function registerLink(code?: string | null): string {
  const url = `${window.location.origin}/register`;
  return code ? `${url}?code=${encodeURIComponent(code)}` : url;
}

/** Gửi link đăng ký vào nhóm: điện thoại mở bảng chia sẻ (Zalo, Messenger…); không có hoặc bấm huỷ thì chép vào bộ nhớ tạm */
export async function shareRegisterLink(code: string | null, roomName?: string) {
  const link = registerLink(code);
  const text = code && roomName ? `Vào ${roomName} trên Trà Chiều SSP 🍵: ${link}` : `Đăng ký Trà Chiều SSP 🍵: ${link}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: "Trà Chiều SSP", text });
      return;
    } catch {
      // Người dùng huỷ chia sẻ → chép link cho chắc
    }
  }
  copyText(text);
  showSuccess(code ? `Đã chép link đăng ký kèm mã ${code} — gửi vào nhóm Zalo nhé` : "Đã chép link đăng ký — gửi vào nhóm Zalo nhé");
}
