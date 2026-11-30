/**
 * Chép chữ vào clipboard (chỉ gọi phía trình duyệt).
 * Mở app qua http://IP-LAN thì trình duyệt không cho dùng navigator.clipboard
 * (chỉ có trên HTTPS / localhost) → dùng cách cũ qua ô textarea ẩn.
 */
export function copyText(text: string) {
  if (window.isSecureContext && navigator.clipboard) {
    void navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  area.remove();
}
