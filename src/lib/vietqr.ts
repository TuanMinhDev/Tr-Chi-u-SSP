import { TRANSFER_PREFIX } from "./constants";

/** Bỏ dấu tiếng Việt: "Hồ Tuấn Minh" → "Ho Tuan Minh" */
export function removeDiacritics(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

/** Tên chủ tài khoản theo kiểu ngân hàng: chữ in hoa, không dấu */
export function toBankAccountName(name: string): string {
  return removeDiacritics(name)
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Nội dung chuyển khoản: "TCSSP HD12 MINH BEO" — chỉ chữ không dấu + số để ngân hàng nào cũng nhận */
export function transferNote(billId: number | number[], nickname: string): string {
  // Trả gộp nhiều hoá đơn: "TCSSP HD12 15 18 CONG"
  const ids = Array.isArray(billId) ? billId.join(" ") : String(billId);
  return removeDiacritics(`${TRANSFER_PREFIX} HD${ids} ${nickname}`)
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50);
}

export interface VietQrInput {
  bin: string;
  accountNo: string;
  accountName: string;
  /** 0 = để người chuyển tự nhập số tiền */
  amount: number;
  note: string;
}

/** Link ảnh mã VietQR (img.vietqr.io, miễn phí) — quét bằng app ngân hàng là điền sẵn số tiền + nội dung */
export function vietQrUrl({ bin, accountNo, accountName, amount, note }: VietQrInput): string {
  const query = new URLSearchParams({ addInfo: note });
  // Chưa có tên chủ tài khoản thì bỏ trống — app ngân hàng tự hiện tên thật khi quét
  if (accountName) query.set("accountName", accountName);
  if (amount > 0) query.set("amount", String(amount));
  return `https://img.vietqr.io/image/${encodeURIComponent(bin)}-${encodeURIComponent(accountNo)}-compact2.png?${query}`;
}
