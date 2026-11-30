"use client";

import { useReducedMotion } from "@mantine/hooks";
import { WHEEL_SPIN_MS } from "@/lib/wheel";

const COLORS = ["#de864c", "#f8e2d3", "#b0561b", "#fdf3ec", "#e6a275", "#f3e1cf"];
const LIGHT = new Set(["#f8e2d3", "#fdf3ec", "#f3e1cf"]);
const R = 140;
const C = 150;

export interface WheelSlice {
  /** Chữ chính trên ô (ý kiến) */
  label: string;
  /** Dòng nhỏ bên dưới, vd "(Minh)" — biệt danh người nhập */
  sub?: string;
}

interface Props {
  slices: WheelSlice[];
  /** Góc đã quay (độ, chiều kim đồng hồ) — tăng dần mỗi lần quay */
  rotation: number;
  spinning: boolean;
  onSpinEnd: () => void;
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** Cỡ chữ theo số ô: càng nhiều ô càng nhỏ */
function fontSizes(n: number) {
  if (n <= 8) return { main: 12, sub: 9.5, max: 14 };
  if (n <= 14) return { main: 10, sub: 8, max: 13 };
  return { main: 8.5, sub: 7, max: 12 };
}

const point = (deg: number, r: number) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(rad), C + r * Math.sin(rad)] as const;
};

/** Vòng quay SVG: các ô xếp từ đỉnh theo chiều kim đồng hồ, kim cố định ở đỉnh */
export function SpinWheel({ slices, rotation, spinning, onSpinEnd }: Props) {
  const reduced = useReducedMotion();
  const n = Math.max(slices.length, 1);
  const seg = 360 / n;
  const size = fontSizes(n);

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 340, margin: "0 auto" }}>
      <svg viewBox="0 0 300 300" style={{ display: "block", width: "100%", height: "auto" }} role="img" aria-label={`Vòng quay ${slices.length} ý kiến`}>
        <circle cx={C} cy={C} r={R + 8} fill="#7b3a0f" />
        <g
          style={{
            transformOrigin: `${C}px ${C}px`,
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? `transform ${reduced ? 600 : WHEEL_SPIN_MS}ms cubic-bezier(0.17, 0.85, 0.25, 1)` : "none",
          }}
          onTransitionEnd={onSpinEnd}
        >
          {slices.length === 0 && <circle cx={C} cy={C} r={R} fill="#f3e1cf" />}
          {slices.map(({ label, sub }, i) => {
            // Ô cuối trùng màu ô đầu (hai ô cạnh nhau) thì đổi sang màu kế tiếp
            const wraps = n > 1 && i === n - 1 && i % COLORS.length === 0;
            const color = COLORS[wraps ? 1 : i % COLORS.length];
            const [x1, y1] = point(i * seg, R);
            const [x2, y2] = point((i + 1) * seg, R);
            const large = seg > 180 ? 1 : 0;
            const mid = i * seg + seg / 2;
            const [tx, ty] = point(mid, R * 0.62);
            const fill = LIGHT.has(color) ? "#7b3a0f" : "#fff";
            return (
              <g key={`${label}-${i}`}>
                {n === 1 ? (
                  <circle cx={C} cy={C} r={R} fill={color} />
                ) : (
                  <path d={`M${C} ${C}L${x1} ${y1}A${R} ${R} 0 ${large} 1 ${x2} ${y2}Z`} fill={color} stroke="#fff" strokeWidth={1.5} />
                )}
                <text
                  x={tx}
                  y={ty}
                  transform={`rotate(${mid - 90} ${tx} ${ty})`}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={size.main}
                  fontWeight={700}
                  fill={fill}
                >
                  <tspan x={tx} dy={sub ? "-0.45em" : 0}>
                    {clip(label, size.max)}
                  </tspan>
                  {sub && (
                    <tspan x={tx} dy="1.25em" fontSize={size.sub} fontWeight={500} opacity={0.9}>
                      {clip(sub, size.max + 2)}
                    </tspan>
                  )}
                </text>
              </g>
            );
          })}
        </g>
        <circle cx={C} cy={C} r="24" fill="#fff" stroke="#7b3a0f" strokeWidth={4} />
        <circle cx={C} cy={C} r="9" fill="#de864c" />
        {Array.from({ length: 12 }, (_, i) => {
          const [x, y] = point(i * 30, R + 4);
          return <circle key={i} cx={x} cy={y} r="2.4" fill="#f6cf6a" />;
        })}
      </svg>
      {/* Kim chỉ ở đỉnh */}
      <svg viewBox="0 0 40 44" width={36} style={{ position: "absolute", top: -6, left: "50%", transform: "translateX(-50%)", filter: "drop-shadow(0 2px 3px rgba(0,0,0,.25))" }} aria-hidden>
        <path d="M20 42L6 10a14 14 0 1 1 28 0z" fill="#c0504d" />
        <circle cx="20" cy="14" r="5" fill="#fff" />
      </svg>
    </div>
  );
}
