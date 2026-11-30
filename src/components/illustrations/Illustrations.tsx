import type { ReactNode } from "react";
import { DrinkArt } from "@/components/drink/DrinkArt";
import type { DrinkKind } from "@/lib/drinkKind";

/** Đặt một hình món (khung 40×40) vào hình minh hoạ: góc trên-trái (x, y), cạnh `size` */
const Drink = ({ kind, x, y, size }: { kind: DrinkKind; x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size / 40})`}>
    <DrinkArt kind={kind} />
  </g>
);

const Sparkle = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => (
  <path d={`M${x} ${y - r}l${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3}-${r * 0.7} ${r * 0.3}-${r * 0.3} ${r * 0.7}-${r * 0.3}-${r * 0.7}-${r * 0.7}-${r * 0.3} ${r * 0.7}-${r * 0.3}z`} fill={fill} />
);

function Frame({ label, maxWidth = 320, children }: { label: string; maxWidth?: number; children: ReactNode }) {
  return (
    <svg viewBox="0 0 320 170" role="img" aria-label={label} style={{ display: "block", width: "100%", maxWidth, height: "auto", margin: "0 auto" }}>
      {children}
    </svg>
  );
}

/** Màn đăng nhập: bàn trà có trà sữa, cà phê, trà đào và tờ hoá đơn */
export function TeaTableIllustration() {
  return (
    <Frame label="Bàn trà chiều với ly trà sữa, cà phê, trà đào và tờ hoá đơn">
      <circle cx="78" cy="70" r="52" fill="#fbe9da" />
      <circle cx="268" cy="44" r="26" fill="#fdf3ec" />
      <circle cx="232" cy="112" r="50" fill="#f8e2d3" />
      <Sparkle x={150} y={28} r={10} fill="#de864c" />
      <Sparkle x={292} y={98} r={6.5} fill="#efc3a6" />
      <g transform="rotate(-7 162 92)">
        <path d="M134 46h58v80l-7.25-5-7.25 5-7.25-5-7.25 5-7.25-5-7.25 5-7.25-5-7.25 5z" fill="#fff" stroke="#e6d8ca" />
        <rect x="142" y="56" width="30" height="5" rx="2.5" fill="#c96524" />
        <rect x="142" y="69" width="42" height="3" rx="1.5" fill="#e4d8cc" />
        <rect x="142" y="77" width="34" height="3" rx="1.5" fill="#e4d8cc" />
        <rect x="142" y="85" width="39" height="3" rx="1.5" fill="#e4d8cc" />
        <path d="M142 96h42" stroke="#d8c8b8" strokeDasharray="3 2" />
        <rect x="142" y="102" width="24" height="6" rx="2" fill="#7b3a0f" />
      </g>
      <rect x="18" y="138" width="284" height="10" rx="5" fill="#c9905f" />
      <rect x="40" y="148" width="8" height="20" rx="3" fill="#b07a4c" />
      <rect x="272" y="148" width="8" height="20" rx="3" fill="#b07a4c" />
      <Drink kind="milk" x={34} y={60} size={86} />
      <Drink kind="coffee" x={186} y={70} size={74} />
      <Drink kind="fruit" x={244} y={80} size={64} />
      <ellipse cx="128" cy="135" rx="10" ry="3.6" fill="#d9a21b" />
      <ellipse cx="128" cy="131.5" rx="10" ry="3.6" fill="#f2c14e" />
      <ellipse cx="128" cy="128" rx="10" ry="3.6" fill="#f6cf6a" stroke="#d9a21b" strokeWidth={0.8} />
    </Frame>
  );
}

/** Người mới chưa vào phòng: bàn trà còn ghế trống */
export function EmptySeatsIllustration() {
  const Seat = ({ x }: { x: number }) => (
    <>
      <g fill="none" stroke="#d9a982" strokeWidth={2} strokeDasharray="5 4" strokeLinecap="round">
        <rect x={x} y="124" width="46" height="10" rx="5" />
        <path d={`M${x + 8} 134v26M${x + 38} 134v26`} />
      </g>
      <circle cx={x + 23} cy="100" r="13" fill="#fff" stroke="#de864c" strokeWidth={1.6} strokeDasharray="3 3" />
      <path d={`M${x + 23} 94v12M${x + 17} 100h12`} stroke="#de864c" strokeWidth={2} strokeLinecap="round" />
    </>
  );
  return (
    <Frame label="Bàn trà còn hai ghế trống" maxWidth={280}>
      <circle cx="160" cy="84" r="72" fill="#fbe9da" />
      <Sparkle x={236} y={38} r={8} fill="#efc3a6" />
      <ellipse cx="160" cy="118" rx="82" ry="14" fill="#c9905f" />
      <rect x="154" y="124" width="12" height="36" fill="#b07a4c" />
      <ellipse cx="160" cy="161" rx="30" ry="5" fill="#b07a4c" />
      <Drink kind="tea" x={134} y={70} size={52} />
      <Seat x={26} />
      <Seat x={248} />
    </Frame>
  );
}

const CONFETTI: [number, number, string, number][] = [
  [70, 40, "#de864c", 25], [244, 64, "#0c8a5f", -30], [96, 132, "#f2c14e", 40],
  [232, 136, "#8a2fa3", -15], [58, 96, "#1b67b3", -35], [262, 108, "#de864c", 20],
];

/** Hoá đơn đã xong: hai ly cụng nhau, pháo giấy */
export function CheersIllustration() {
  return (
    <Frame label="Hai ly trà cụng nhau, pháo giấy" maxWidth={290}>
      <circle cx="160" cy="94" r="68" fill="#d5f4e6" />
      {CONFETTI.map(([x, y, c, r]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="8" height="4" rx="1" fill={c} transform={`rotate(${r} ${x + 4} ${y + 2})`} />
      ))}
      <circle cx="108" cy="30" r="3" fill="#f2c14e" />
      <circle cx="214" cy="28" r="3" fill="#de864c" />
      <g transform="rotate(-16 122 112)">
        <Drink kind="milk" x={78} y={46} size={88} />
      </g>
      <g transform="rotate(16 198 112)">
        <Drink kind="fruit" x={154} y={46} size={88} />
      </g>
      <Sparkle x={160} y={36} r={12} fill="#f2c14e" />
      <path d="M146 46l-6-5M174 46l6-5M160 20v-6" stroke="#f2c14e" strokeWidth={2.4} strokeLinecap="round" />
      <circle cx="236" cy="48" r="16" fill="#0c8a5f" />
      <path d="M229 48l5 5 9-10" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}
