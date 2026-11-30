/** Lỗi của một lần gọi AI, để biết nên đổi key hay dừng */
export type AiFailure =
  /** Hết lượt: nghỉ key tới `until` rồi dùng key kế tiếp */
  | { kind: "QUOTA"; until: Date; message: string }
  /** Key sai / bị thu hồi / tài khoản chưa cho phép */
  | { kind: "INVALID_KEY"; message: string }
  /** Sai tên model — đổi sang key khác cùng nơi cấp cũng không giúp được */
  | { kind: "MODEL"; message: string }
  /** Lỗi tạm thời của nhà cung cấp hoặc mạng */
  | { kind: "OTHER"; message: string };

/** Lỗi xảy ra khi đã nhận được một phần kết quả → không đổi key nữa */
export class StreamBrokenError extends Error {}

/** Model trả chữ thừa quanh JSON (vd bọc trong ```json … ```) → lấy phần từ { đầu tiên tới } cuối cùng */
export function extractJson(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return start >= 0 && end > start ? text.slice(start, end + 1) : text;
}
