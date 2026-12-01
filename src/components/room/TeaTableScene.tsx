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

/** Mỗi bàn (một hàng người) tối đa 5 ghế cho thoáng */
export const SEATS_PER_TABLE = 5;
/** Tối đa 3 bàn (3 hàng): mọi người đều hiện mặt, chỉ khi quá 15 người ghế cuối mới là "+N" */
export const MAX_TABLES = 3;
export const MAX_SEATS = SEATS_PER_TABLE * MAX_TABLES;

const W = 360;
/** Phần tường phía trên bàn đầu (dây cờ, đèn) */
const TOP = 38;
/** Chiều cao một bàn: người + mặt bàn + bảng tên */
const TABLE_H = 166;
/** Mỗi ghế rộng tối đa chừng này — ít người thì ngồi gần nhau ở giữa bàn */
const MAX_SLOT = 80;
/** Ước lượng bề rộng 1 ký tự tên (chữ 12px đậm) + lề hai bên của bảng tên */
const CHAR_W = 6.9;
const TAG_PAD = 16;
const FLAG_COLORS = ["#de864c", "#f2c14e", "#e48aa3", "#5aa36f", "#8f6fd6"];

interface Props {
  seats: Seat[];
  /** Số người không có chỗ trên bàn (hiện "+N") */
  extra: number;
  selectedId: number | null;
  onSelect?: (id: number) => void;
  /**
   * Lá bài trên bàn (phòng bốc thăm): "each" = mỗi người một lá thay cho ly (lá ngửa là người tới lượt),
   * "fan" = giữ ly, thêm xấp bài xoè giữa bàn (người ở cả phòng chia tiền lẫn phòng bốc thăm)
   */
  cards?: "each" | "fan";
  turnUserId?: number | null;
  /** false = chỉ để trang trí (ảnh nền Trang chủ): không bấm được, trình đọc màn hình đọc một câu tả */
  interactive?: boolean;
  /** Câu tả cho trình đọc màn hình khi interactive = false */
  label?: string;
}

/** Lá bài nhỏ khung 40×50: úp (cam, viền trắng) hoặc ngửa (ngôi sao — người đang tới lượt) */
function CardArt({ x, y, rotate = 0, face = false }: { x: number; y: number; rotate?: number; face?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate} 20 25)`}>
      <rect x="2" y="3" width="40" height="50" rx="5" fill="#000" opacity={0.15} />
      {face ? (
        <>
          <rect width="40" height="50" rx="5" fill="#fff" stroke="#e9dccf" />
          <path d="M20 12l3.2 6.6 7.2 1-5.2 5 1.3 7.2-6.5-3.4-6.5 3.4 1.3-7.2-5.2-5 7.2-1z" fill="#f2c14e" />
          <rect x="9" y="38" width="22" height="3" rx="1.5" fill="#e3d3c4" />
        </>
      ) : (
        <>
          <rect width="40" height="50" rx="5" fill="#fff" />
          <rect x="3" y="3" width="34" height="44" rx="3.5" fill="#c25e22" />
          <rect x="6.5" y="6.5" width="27" height="37" rx="2.5" fill="none" stroke="#fff" strokeOpacity={0.45} strokeWidth={1.2} />
          <circle cx="20" cy="25" r="6.5" fill="none" stroke="#fff" strokeOpacity={0.85} strokeWidth={1.6} />
        </>
      )}
    </g>
  );
}

interface Table {
  /** Mép trên của bàn (toạ độ y trong khung vẽ) */
  top: number;
  slot: number;
  places: { seat: Seat; cx: number; index: number }[];
  /** Vị trí ô "+N" (chỉ ở bàn cuối khi phòng quá đông) */
  moreX: number | null;
}

/** Xếp chỗ: ≤5 người ngồi 1 bàn; đông hơn kê 2–3 bàn chia đều (7 người → 4 + 3, 11 người → 4 + 4 + 3) */
function arrange(seats: Seat[], extra: number): Table[] {
  const columns = seats.length + (extra > 0 ? 1 : 0);
  const rows = Math.min(MAX_TABLES, Math.max(1, Math.ceil(columns / SEATS_PER_TABLE)));
  const base = Math.floor(columns / rows);
  // Lẻ thì các bàn trên ngồi thêm một người
  const counts = Array.from({ length: rows }, (_, row) => base + (row < columns % rows ? 1 : 0));
  let next = 0;
  return counts.map((count, row) => {
    const slot = Math.min(MAX_SLOT, W / count);
    const start = (W - slot * count) / 2;
    const cx = (k: number) => start + slot * (k + 0.5);
    const taken = seats.slice(next, next + count);
    const places = taken.map((seat, k) => ({ seat, cx: cx(k), index: next + k }));
    next += taken.length;
    return { top: TOP + row * TABLE_H, slot, places, moreX: taken.length < count ? cx(count - 1) : null };
  });
}

/** Tên vừa bảng gỗ: dài quá thì cắt bớt và thêm "…" */
function nameTag(name: string, maxW: number) {
  const maxChars = Math.max(2, Math.floor((maxW - TAG_PAD) / CHAR_W));
  const label = name.length > maxChars ? `${name.slice(0, maxChars - 1)}…` : name;
  return { label, width: Math.min(maxW, TAG_PAD + label.length * CHAR_W) };
}

/**
 * Cảnh bàn trà hoạt hình: mỗi người trong phòng là một nhân vật ngồi sau ly món hay gọi, tên ở bảng gỗ.
 * Đông hơn 5 người thì kê 2–3 bàn (mỗi bàn một hàng) để ai cũng hiện mặt, không chật. Chạm (hoặc Enter) vào một người → nhân vật nhảy lên và chọn người đó.
 */
export function TeaTableScene({ seats, extra, selectedId, onSelect, cards, turnUserId = null, interactive = true, label }: Props) {
  const [hop, setHop] = useState<number | null>(null);
  useEffect(() => {
    if (hop === null) return;
    const t = setTimeout(() => setHop(null), 750);
    return () => clearTimeout(t);
  }, [hop]);

  const tables = arrange(seats, extra);
  const height = TOP + tables.length * TABLE_H;
  const pick = (id: number) => {
    if (!interactive) return;
    onSelect?.(id);
    setHop(id);
  };
  const onKey = (id: number) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(id);
    }
  };

  return (
    <svg
      viewBox={`0 0 ${W} ${height}`}
      role={interactive ? "group" : "img"}
      aria-label={interactive ? "Bàn trà của phòng" : (label ?? "Bàn trà của nhóm")}
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <defs>
        <linearGradient id="tc-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf3ea" />
          <stop offset="1" stopColor="#f6dcc8" />
        </linearGradient>
      </defs>
      <rect width={W} height={height} fill="url(#tc-wall)" />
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

      {tables.map((table, row) => {
        const T = table.top;
        const tagY = T + 130;
        return (
          <g key={row}>
            {row > 0 && <rect x="0" y={T - 4} width={W} height="4" fill="#ecc9ae" opacity={0.6} />}

            {table.places.map(({ seat: s, cx, index }) => (
              <g key={s.id} transform={`translate(${cx - 36} ${T + 8})`} className={hop === s.id ? "tc-hop" : undefined} onClick={() => pick(s.id)} style={{ cursor: interactive ? "pointer" : undefined }}>
                <g className="tc-bob" style={{ animationDelay: `${(index * 0.55).toFixed(2)}s` }}>
                  <AvatarFigure look={s.look} blinkDelay={(index * 1.3) % 4} />
                </g>
              </g>
            ))}

            <rect x="14" y={T + 122} width="332" height="44" rx="4" fill="#b07a4c" />
            <rect x="4" y={T + 106} width="352" height="18" rx="9" fill="#d29a66" />
            <rect x="12" y={T + 108.5} width="336" height="3" rx="1.5" fill="#fff" opacity={0.2} />
            <path d={`M14 ${T + 156}h332`} stroke="#9a6a40" strokeWidth={2} opacity={0.5} />

            {table.places.map(({ seat: s, cx }) => {
              const tag = nameTag(s.name, table.slot - 6);
              const badgeX = cx + tag.width / 2 - 3;
              const on = selectedId === s.id;
              const low = s.drink === "cake" || s.drink === "bowl";
              return (
                <g
                  key={s.id}
                  className="tc-seat"
                  {...(interactive
                    ? { role: "button", tabIndex: 0, "aria-label": `${s.name}: xem thông tin`, "aria-pressed": on, onClick: () => pick(s.id), onKeyDown: onKey(s.id) }
                    : {})}
                  style={{ cursor: interactive ? "pointer" : undefined, outline: "none" }}
                >
                  <rect x={cx - table.slot / 2} y={T} width={table.slot} height="160" fill="transparent" />
                  {cards === "each" ? (
                    <CardArt x={cx - 20} y={T + 70} face={s.id === turnUserId} />
                  ) : (
                    <g transform={`translate(${cx - 19} ${T + (low ? 83 : 77)}) scale(0.95)`}>
                      <DrinkArt kind={s.drink} />
                    </g>
                  )}
                  {cards !== "each" && s.drink === "tea" && (
                    <g className="tc-steam" fill="none" stroke="#d6b79a" strokeWidth={1.6} strokeLinecap="round" opacity={0.7}>
                      <path d={`M${cx - 5} ${T + 74}c-2.5-3 2.5-5 0-8.5`} />
                      <path d={`M${cx + 3} ${T + 71}c-2.5-3 2.5-5 0-8.5`} style={{ animationDelay: "1.2s" }} />
                    </g>
                  )}
                  <rect className="tc-tag" x={cx - tag.width / 2} y={tagY} width={tag.width} height="24" rx="12" fill={on ? "var(--mantine-color-brand-7)" : s.isMe ? "#fdf3ec" : "#fff"} />
                  <text x={cx} y={tagY + 16.4} textAnchor="middle" fontSize="12" fontWeight={700} fill={on ? "#fff" : "#3b2a1e"}>
                    {tag.label}
                  </text>
                  {s.isAdmin && (
                    <>
                      <circle cx={badgeX} cy={tagY + 1} r="6" fill="#f2c14e" />
                      <path d={`M${badgeX} ${tagY - 2.4}l1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z`} fill="#fff" />
                    </>
                  )}
                  {!s.hasBank && (
                    <>
                      <circle cx={s.isAdmin ? badgeX - 13 : badgeX} cy={tagY + 1} r="6" fill="#e8590c" />
                      <text x={s.isAdmin ? badgeX - 13 : badgeX} y={tagY + 4.6} textAnchor="middle" fontSize="9" fontWeight={800} fill="#fff">
                        !
                      </text>
                    </>
                  )}
                </g>
              );
            })}

            {table.moreX !== null && extra > 0 && (
              <g>
                <circle cx={table.moreX} cy={T + 72} r="22" fill="#fff" stroke="#de864c" strokeWidth={1.6} strokeDasharray="4 3" />
                <text x={table.moreX} y={T + 78} textAnchor="middle" fontSize="16" fontWeight={800} fill="#964815">
                  +{extra}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {cards === "fan" && (
        <g aria-hidden>
          <CardArt x={150} y={TOP + 74} rotate={-14} />
          <CardArt x={160} y={TOP + 70} />
          <CardArt x={170} y={TOP + 74} rotate={14} face />
        </g>
      )}
    </svg>
  );
}
