"use client";

import { useEffect, useRef, useState } from "react";
import type { IDrawGame } from "@/client/draw/draw.type";
import { AvatarFace } from "@/components/avatar/AvatarFace";
import type { AvatarLook } from "@/lib/avatar/look";
import { DRAW_SHUFFLE_MS } from "@/lib/draw";
import classes from "./Draw.module.css";

export interface Reveal {
  /** "BẠN BỐC ĐƯỢC" / "LAN BỐC ĐƯỢC" */
  who: string;
  content: string;
  turn: number;
  /** Người đã thêm lá này vào bộ ("Bạn" nếu là mình); null = không rõ */
  author: { name: string; avatar: AvatarLook | null } | null;
}

/** Người thêm lá vừa bốc, để hiện ở chân lá */
export function cardAuthor(pick: NonNullable<IDrawGame["lastPick"]>, meId: number): Reveal["author"] {
  if (!pick.author) return null;
  return { name: pick.author.id === meId ? "Bạn" : pick.author.displayName, avatar: pick.author.avatar };
}

interface Props {
  /** "tap": tới lượt mình, chạm để bốc · "wait": người khác đang bốc / còn phải chờ */
  mode: "tap" | "wait";
  /** Tăng lên mỗi lần ai đó xáo bài → chạy hiệu ứng xáo trên mọi máy */
  shuffleCount: number;
  /** Lá vừa bốc đang lật ra cho cả bàn xem (null = úp) */
  reveal: Reveal | null;
  onTap: () => void;
  label: string;
}

/**
 * Xấp bài: lá trên thẳng + 2 lá sau nghiêng, màu cam nâu trơn. Chạm lá trên (khi tới lượt) để bốc;
 * lá bốc được lật ra mặt chữ; ai xáo bài thì 2 lá sau văng ra hai bên rồi gom lại.
 */
export function DrawDeck({ mode, shuffleCount, reveal, onTap, label }: Props) {
  const [shuffling, setShuffling] = useState(false);
  const seen = useRef(shuffleCount);

  useEffect(() => {
    if (shuffleCount <= seen.current) return;
    seen.current = shuffleCount;
    setShuffling(true);
    const t = setTimeout(() => setShuffling(false), DRAW_SHUFFLE_MS);
    return () => clearTimeout(t);
  }, [shuffleCount]);

  const tappable = mode === "tap" && !reveal && !shuffling;
  return (
    <button
      type="button"
      className={classes.deck}
      data-mode={mode}
      data-revealed={reveal ? "" : undefined}
      data-shuffling={shuffling ? "" : undefined}
      onClick={tappable ? onTap : undefined}
      aria-disabled={!tappable}
      aria-label={reveal ? `${reveal.who}: ${reveal.content}` : label}
    >
      <span className={`${classes.card} ${classes.left}`} aria-hidden />
      <span className={`${classes.card} ${classes.right}`} aria-hidden />
      <span className={classes.top}>
        <span className={`${classes.card} ${classes.side}`} aria-hidden />
        <span className={`${classes.face} ${classes.side}`} aria-live="polite">
          {reveal && (
            <>
              <span className={classes.faceWho}>{reveal.who}</span>
              <span className={classes.faceText}>{reveal.content}</span>
              <span className={classes.faceFoot}>
                {reveal.author ? (
                  <span className={classes.faceAuthor}>
                    {reveal.author.avatar && <AvatarFace look={reveal.author.avatar} size={22} />}
                    <span>{reveal.author.name} thêm lá này</span>
                  </span>
                ) : (
                  <span />
                )}
                <span style={{ flex: "none" }}>Lượt {reveal.turn}</span>
              </span>
            </>
          )}
        </span>
      </span>
    </button>
  );
}
