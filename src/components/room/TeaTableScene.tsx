"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { AvatarFigure } from "@/components/avatar/AvatarFigure";
import { DrinkArt } from "@/components/drink/DrinkArt";
import type { AvatarLook } from "@/lib/avatar/look";
import type { DrinkKind } from "@/lib/drinkKind";

export interface Seat {
  id: number;
  name: string;
  look: AvatarLook;
  drink: DrinkKind;
  isAdmin: boolean;
  hasBank: boolean;
  isMe: boolean;
}

/** Bàn tối đa 6 ghế cho dễ nhìn; đông hơn thì ghế cuối hiện "+N" */
export const MAX_SEATS = 6;

const W = 360;
const FLAG_COLORS = ["#de864c", "#f2c14e", "#e48aa3", "#5aa36f", "#8f6fd6"];

interface Props {
  seats: Seat[];
  /** Số người không có chỗ trên bàn (hiện "+N") */
  extra: number;
  selectedId: number | null;
  onSelect: (id: number) => void;
}

/**
 * Cảnh bàn trà hoạt hình: mỗi người trong phòng là một nhân vật ngồi sau ly món hay gọi, tên ở bảng gỗ.
 * Chạm (hoặc Enter) vào một người → nhân vật nhảy lên và chọn người đó.
 */
export function TeaTableScene({ seats, extra, selectedId, onSelect }: Props) {
  const [hop, setHop] = useState<number | null>(null);
  useEffect(() => {
    if (hop === null) return;
    const t = setTimeout(() => setHop(null), 750);
    return () => clearTimeout(t);
  }, [hop]);

  const columns = seats.length + (extra > 0 ? 1 : 0);
  const slot = W / Math.max(columns, 1);
  const pick = (id: number) => {
    onSelect(id);
    setHop(id);
  };
  const onKey = (id: number) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(id);
    }
  };

  return (
    <svg viewBox={`0 0 ${W} 232`} role="group" aria-label="Bàn trà của phòng" style={{ display: "block", width: "100%", height: "auto" }}>
      <defs>
        <linearGradient id="tc-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf3ea" />
          <stop offset="1" stopColor="#f6dcc8" />
        </linearGradient>
      </defs>
      <rect width={W} height="232" fill="url(#tc-wall)" />
      <path d="M0 6q180 26 360 0" fill="none" stroke="#c9905f" strokeWidth={1.2} />
      {Array.from({ length: 13 }, (_, i) => {
        const x = 8 + i * 28;
        const y = 8 + Math.sin((i / 12) * Math.PI) * 10;
        return <path key={i} d={`M${x} ${y}l14 1-6 12z`} fill={FLAG_COLORS[i % FLAG_COLORS.length]} opacity={0.85} />;
      })}
      <g opacity={0.95}>
        <rect x="282" y="30" width="62" height="46" rx="9" fill="#fffaf3" stroke="#efc3a6" strokeWidth={1.5} />
        <path d="M313 30v46M282 53h62" stroke="#efc3a6" strokeWidth={1.5} />
        <circle cx="330" cy="42" r="6" fill="#f6cf6a" />
        <rect x="18" y="34" width="40" height="30" rx="6" fill="#fff" stroke="#efc3a6" strokeWidth={1.5} />
        <path d="M25 56l8-9 6 6 4-4 8 7" fill="none" stroke="#de864c" strokeWidth={1.6} strokeLinejoin="round" />
      </g>
      <path d="M150 46L104 146h152L210 46z" fill="#fff6d6" opacity={0.45} />
      <g className="tc-sway">
        <path d="M180 0v30" stroke="#7b3a0f" strokeWidth={2} />
        <path d="M161 44a19 14 0 0 1 38 0z" fill="#c96524" />
        <rect x="160" y="42.5" width="40" height="4" rx="2" fill="#964815" />
        <circle cx="180" cy="48" r="4" fill="#ffe9a8" />
      </g>

      {seats.map((s, i) => {
        const cx = slot * (i + 0.5);
        return (
          <g key={s.id} transform={`translate(${cx - 36} 46)`} className={hop === s.id ? "tc-hop" : undefined} onClick={() => pick(s.id)} style={{ cursor: "pointer" }}>
            <g className="tc-bob" style={{ animationDelay: `${(i * 0.55).toFixed(2)}s` }}>
              <AvatarFigure look={s.look} blinkDelay={(i * 1.3) % 4} />
            </g>
          </g>
        );
      })}

      <rect x="14" y="160" width="332" height="72" rx="4" fill="#b07a4c" />
      <rect x="4" y="144" width="352" height="18" rx="9" fill="#d29a66" />
      <rect x="12" y="146.5" width="336" height="3" rx="1.5" fill="#fff" opacity={0.2} />
      <path d="M14 222h332" stroke="#9a6a40" strokeWidth={2} opacity={0.5} />

      {seats.map((s, i) => {
        const cx = slot * (i + 0.5);
        const tagW = Math.min(slot - 8, 18 + s.name.length * 7.4);
        const badgeX = cx + tagW / 2 - 3;
        const on = selectedId === s.id;
        return (
          <g key={s.id} className="tc-seat" role="button" tabIndex={0} aria-label={`${s.name}: xem thông tin`} aria-pressed={on} onClick={() => pick(s.id)} onKeyDown={onKey(s.id)} style={{ cursor: "pointer", outline: "none" }}>
            <rect x={cx - slot / 2} y="40" width={slot} height="160" fill="transparent" />
            <g transform={`translate(${cx - 19} ${s.drink === "cake" || s.drink === "bowl" ? 115 : 109}) scale(0.95)`}>
              <DrinkArt kind={s.drink} />
            </g>
            {s.drink === "tea" && (
              <g className="tc-steam" fill="none" stroke="#d6b79a" strokeWidth={1.6} strokeLinecap="round" opacity={0.7}>
                <path d={`M${cx - 5} 106c-2.5-3 2.5-5 0-8.5`} />
                <path d={`M${cx + 3} 103c-2.5-3 2.5-5 0-8.5`} style={{ animationDelay: "1.2s" }} />
              </g>
            )}
            <rect className="tc-tag" x={cx - tagW / 2} y="172" width={tagW} height="24" rx="12" fill={on ? "var(--mantine-color-brand-7)" : s.isMe ? "#fdf3ec" : "#fff"} />
            <text x={cx} y="188.4" textAnchor="middle" fontSize="12" fontWeight={700} fill={on ? "#fff" : "#3b2a1e"}>
              {s.name.length > 10 ? `${s.name.slice(0, 9)}…` : s.name}
            </text>
            {s.isAdmin && (
              <>
                <circle cx={badgeX} cy="173" r="6" fill="#f2c14e" />
                <path d={`M${badgeX} 169.6l1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z`} fill="#fff" />
              </>
            )}
            {!s.hasBank && (
              <>
                <circle cx={s.isAdmin ? badgeX - 13 : badgeX} cy="173" r="6" fill="#e8590c" />
                <text x={s.isAdmin ? badgeX - 13 : badgeX} y="176.6" textAnchor="middle" fontSize="9" fontWeight={800} fill="#fff">
                  !
                </text>
              </>
            )}
          </g>
        );
      })}

      {extra > 0 && (
        <g>
          <circle cx={slot * (seats.length + 0.5)} cy="110" r="22" fill="#fff" stroke="#de864c" strokeWidth={1.6} strokeDasharray="4 3" />
          <text x={slot * (seats.length + 0.5)} y="116" textAnchor="middle" fontSize="16" fontWeight={800} fill="#964815">
            +{extra}
          </text>
        </g>
      )}
    </svg>
  );
}
