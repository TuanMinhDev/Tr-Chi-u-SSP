"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

const FRAMES = {
  /** Nền vàng nhạt rồi tan — cho dòng trong thẻ */
  bg: [{ backgroundColor: "rgba(250, 176, 5, 0.28)" }, { backgroundColor: "rgba(250, 176, 5, 0)" }],
  /** Viền sáng lan ra — cho cả thẻ */
  ring: [{ boxShadow: "0 0 0 3px rgba(250, 176, 5, 0.6)" }, { boxShadow: "0 0 0 14px rgba(250, 176, 5, 0)" }],
};

/**
 * Nháy khi `value` đổi (lúc vừa mở trang thì không) — để thấy ngay chỗ vừa được cập nhật từ máy khác.
 * Gắn `ref` trả về vào phần tử cần nháy.
 */
export function useFlashOnChange<T extends HTMLElement>(value: unknown, kind: keyof typeof FRAMES = "bg") {
  const ref = useRef<T>(null);
  const prev = useRef(value);
  useEffect(() => {
    if (Object.is(prev.current, value)) return;
    prev.current = value;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ref.current?.animate(FRAMES[kind], { duration: 1800, easing: "ease-out" });
  }, [value, kind]);
  return ref;
}

/** Bọc một dòng trong danh sách (dùng được trong .map) để nháy khi `value` đổi */
export function Flash({ value, children, style, className }: { value: unknown; children: ReactNode; style?: CSSProperties; className?: string }) {
  const ref = useFlashOnChange<HTMLDivElement>(value);
  return (
    <div ref={ref} className={className} style={{ borderRadius: 10, ...style }}>
      {children}
    </div>
  );
}
