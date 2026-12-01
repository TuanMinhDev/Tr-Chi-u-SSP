"use client";

import { useEffect, useMemo, useState } from "react";
import { DRAW_REVEAL_MS } from "@/lib/draw";
import type { IDrawState } from "@/client/draw/draw.type";

/**
 * Đồng hồ của bàn bốc: theo giờ máy chủ (lệch giờ máy điện thoại cũng không sai), cập nhật 4 lần / giây.
 * - `revealing`: lá vừa bốc còn đang lật ra cho cả bàn xem (trong DRAW_REVEAL_MS kể từ lúc bốc)
 * - `waitLeft`: còn bao lâu (ms) người tới lượt mới bốc / xáo tiếp được
 */
export function useDrawClock(state: IDrawState | undefined) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 250);
    return () => clearInterval(t);
  }, []);

  // Lệch giữa giờ máy chủ và giờ máy này, tính lại mỗi lần có dữ liệu mới
  const offset = useMemo(() => (state ? Date.parse(state.serverTime) - Date.now() : 0), [state]);
  void tick;
  const now = Date.now() + offset;
  const game = state?.game;
  const last = game?.lastPick ?? null;
  const revealing = last !== null && now - Date.parse(last.createdAt) < DRAW_REVEAL_MS;
  const waitLeft = game?.active && state ? Math.max(0, Date.parse(state.serverTime) + game.waitMs - now) : 0;
  return { revealing, waitLeft };
}
