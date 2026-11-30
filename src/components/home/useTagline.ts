"use client";

import { useEffect, useState } from "react";
import { pickTagline, TAGLINE_NO_REPEAT, TAGLINES } from "@/lib/taglines";

const SESSION_KEY = "tc-tagline";
const RECENT_KEY = "tc-tagline-recent";

/**
 * Câu chào trang chủ: mỗi lần mở app chọn một câu ngẫu nhiên, không trùng 5 câu gần nhất.
 * Trong cùng một lần mở app giữ nguyên câu (đi qua trang khác rồi quay lại không bị nhảy chữ).
 * Chọn sau khi trang hiện (tránh lệch giữa server và trình duyệt).
 */
export function useTagline(): string {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    try {
      const kept = Number(sessionStorage.getItem(SESSION_KEY));
      if (sessionStorage.getItem(SESSION_KEY) !== null && TAGLINES[kept]) return setIndex(kept);
      const recent = (JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as unknown[]).filter((n): n is number => typeof n === "number");
      const next = pickTagline(recent);
      sessionStorage.setItem(SESSION_KEY, String(next));
      localStorage.setItem(RECENT_KEY, JSON.stringify([...recent, next].slice(-TAGLINE_NO_REPEAT)));
      setIndex(next);
    } catch {
      setIndex(pickTagline([]));
    }
  }, []);
  return TAGLINES[index];
}
