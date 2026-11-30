"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { IWheel, IWheelEntry, IWheelSpin } from "@/client/wheel/wheel.type";
import { rotationTo, spinJitter, WHEEL_SPIN_MS } from "@/lib/wheel";

/** Thấy lần quay mới khi nó đã xảy ra quá ngần này (vd vừa mở lại tab) thì không quay lại nữa */
const LATE_MS = WHEEL_SPIN_MS;
/** Còn mới trong ngần này thì vẫn bắn pháo giấy dù không kịp xem quay */
const CELEBRATE_MS = 15_000;

interface Active {
  spin: IWheelSpin;
  /** Ý kiến trên vòng lúc bắt đầu quay — giữ nguyên tới khi dừng dù có người thêm / bỏ */
  entries: IWheelEntry[];
}

/**
 * Lần quay nào (của mình hay người khác) cũng được "phát lại" trên mọi máy: vòng quay tới đúng ý kiến máy chủ đã chọn.
 * Kết quả chỉ lộ ra (thẻ trúng, lịch sử) khi vòng dừng, để không ai thấy trước.
 */
export function useSpinReplay(wheel: IWheel | undefined) {
  const [rotation, setRotation] = useState(0);
  const [active, setActive] = useState<Active | null>(null);
  /** Lần quay mới nhất đã cho xem kết quả (null = chưa tải lần nào) */
  const [revealed, setRevealed] = useState<number | null>(null);
  /** Lần quay vừa xong → pháo giấy */
  const [celebrate, setCelebrate] = useState<number | null>(null);
  const activeRef = useRef<Active | null>(null);

  const finish = useCallback(() => {
    const cur = activeRef.current;
    if (!cur) return;
    activeRef.current = null;
    setActive(null);
    setRevealed(cur.spin.id);
    setCelebrate(cur.spin.id);
  }, []);

  useEffect(() => {
    if (!wheel || active) return;
    const latest = wheel.spins.at(-1);
    // Mở trang: các lần quay cũ coi như đã xem, không quay lại
    if (revealed === null) return setRevealed(latest?.id ?? 0);
    if (!latest || latest.id <= revealed) return;

    const index = wheel.entries.findIndex((e) => e.id === latest.entry.id);
    const age = Date.parse(wheel.serverTime) - Date.parse(latest.createdAt);
    if (index < 0 || wheel.entries.length < 2 || age > LATE_MS) {
      setRevealed(latest.id);
      if (age < CELEBRATE_MS) setCelebrate(latest.id);
      return;
    }
    const next = { spin: latest, entries: wheel.entries };
    activeRef.current = next;
    setActive(next);
    setCelebrate(null);
    setRotation((r) => rotationTo(wheel.entries.length, index, r, spinJitter(latest.id)));
  }, [wheel, active, revealed]);

  // Phòng khi trình duyệt không báo transitionend (tab bị ẩn giữa chừng…)
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(finish, WHEEL_SPIN_MS + 1000);
    return () => clearTimeout(timer);
  }, [active, finish]);

  const spins = wheel?.spins.filter((s) => revealed === null || s.id <= revealed) ?? [];
  return {
    rotation,
    spinning: active !== null,
    /** Người đang quay (hiện "Hùng đang quay…" trên mọi máy) */
    spinner: active?.spin.spunBy ?? null,
    entries: active?.entries ?? wheel?.entries ?? [],
    /** Các lần quay đã lộ kết quả */
    spins,
    celebrate,
    onSpinEnd: finish,
  };
}
