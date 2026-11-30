/**
 * Đọc dần JSON AI đang trả về (chưa xong) để hiện từng món ngay khi đọc được.
 * Chỉ lấy các object ĐÃ ĐÓNG trong mảng `"items": [...]`; object đang dở thì bỏ qua.
 */
export function extractStreamedItems(text: string): unknown[] {
  const key = text.search(/"items"\s*:\s*\[/);
  if (key < 0) return [];
  let i = text.indexOf("[", key) + 1;
  const items: unknown[] = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;

  for (; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0 && start >= 0) {
        try {
          items.push(JSON.parse(text.slice(start, i + 1)));
        } catch {
          // object hỏng thì bỏ, chờ kết quả cuối
        }
        start = -1;
      }
    } else if (ch === "]" && depth === 0) break;
  }
  return items;
}

/** Số trong JSON đang dở, vd `"itemCount": 5` → 5 (chưa có thì null) */
export function extractNumberField(text: string, field: string): number | null {
  const match = new RegExp(`"${field}"\\s*:\\s*(-?\\d+(?:\\.\\d+)?)`).exec(text);
  return match ? Number(match[1]) : null;
}
