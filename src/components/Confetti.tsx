"use client";

import { Portal } from "@mantine/core";
import { useEffect, useState, type CSSProperties } from "react";
import classes from "./Confetti.module.css";

const COLORS = ["#d97432", "#f3c8aa", "#20c997", "#fab005", "#ff6b6b", "#4dabf7", "#b0561b"];
const PIECES = 36;

/** Pháo giấy ăn mừng (vd vừa chốt & gửi hoá đơn) — tự tắt sau ~2,5 giây */
export function Confetti({ active }: { active: boolean }) {
  const [visible, setVisible] = useState(active);

  useEffect(() => {
    if (!active) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 2600);
    return () => clearTimeout(timer);
  }, [active]);

  if (!visible) return null;
  return (
    <Portal>
      <div className={classes.layer} aria-hidden>
        {Array.from({ length: PIECES }, (_, i) => {
          // Vị trí / tốc độ "ngẫu nhiên" nhưng cố định theo i
          const style = {
            "--x": `${(i * 37) % 100}vw`,
            "--drift": `${((i * 53) % 80) - 40}px`,
            "--delay": `${(i % 9) * 60}ms`,
            "--duration": `${1600 + ((i * 97) % 800)}ms`,
            "--rotate": `${(i * 47) % 360}deg`,
            background: COLORS[i % COLORS.length],
          } as CSSProperties;
          return <span key={i} className={classes.piece} data-shape={i % 3} style={style} />;
        })}
      </div>
    </Portal>
  );
}
