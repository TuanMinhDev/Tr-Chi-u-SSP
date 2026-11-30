const KEY = "tcssp:lastRoomId";

/** Nhớ phòng vừa tạo hoá đơn để lần sau chọn sẵn */
export function rememberRoom(roomId: number) {
  try {
    localStorage.setItem(KEY, String(roomId));
  } catch {
    // Trình duyệt chặn localStorage (chế độ ẩn danh) thì thôi
  }
}

export function lastRoomId(): number | null {
  try {
    return Number(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
}
