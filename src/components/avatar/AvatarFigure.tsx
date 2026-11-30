import type { AvatarLook } from "@/lib/avatar/look";
import { hairLayers } from "./hair";

const INK = "#2b1d14";
const MOUTH = "#8a3d22";
const BLUSH = "#f2877a";

/**
 * Nhân vật hoạt hình nhìn thẳng, vẽ trong khung 72×104 (đầu + vai).
 * Dùng trong <svg> — tự chọn viewBox: cả người cho cảnh bàn trà, cắt mặt cho avatar tròn.
 */
export function AvatarFigure({ look, blinkDelay = 0 }: { look: AvatarLook; blinkDelay?: number }) {
  const hair = hairLayers(look);
  const skin = look.skin;
  const hatted = look.hair === "cap" || look.hair === "beanie";
  const female = !["short", "sidepart", "buzz", "spiky", "quiff", "curly", "cap", "beanie"].includes(look.hair);

  return (
    <g>
      {hair.back}
      <path d="M6 104C6 82 18 70 36 70s30 12 30 34Z" fill={look.shirt} />
      {look.collar === 1 ? (
        <path d="M30 70.5q6 4 12 0" fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round" />
      ) : (
        <path d="M29 71l7 7 7-7" fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round" />
      )}
      <rect x="31" y="58" width="10" height="14" rx="4" fill={skin} />
      <path d="M31 64h10v3c-3 2-7 2-10 0z" fill="#000" opacity={0.08} />
      <circle cx="18.6" cy="46.5" r="3.2" fill={skin} />
      <circle cx="53.4" cy="46.5" r="3.2" fill={skin} />
      <circle cx="36" cy="44" r="18" fill={skin} />
      {hair.front}
      {hair.over}
      {!hatted && (
        <path d="M26.6 40.6q2.9-1.7 5.8 0M39.6 40.6q2.9-1.7 5.8 0" stroke={look.hairColor} strokeWidth={1.4} fill="none" strokeLinecap="round" opacity={0.75} />
      )}
      {look.eyes === 1 ? (
        <path d="M27 46.4q2.5-3 5 0M40 46.4q2.5-3 5 0" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      ) : (
        <g className="tc-blink" style={{ animationDelay: `${blinkDelay}s` }}>
          <ellipse cx="29.5" cy="45.6" rx="2.1" ry="2.6" fill={INK} />
          <ellipse cx="42.5" cy="45.6" rx="2.1" ry="2.6" fill={INK} />
          <circle cx="30.2" cy="44.7" r=".75" fill="#fff" />
          <circle cx="43.2" cy="44.7" r=".75" fill="#fff" />
          {female && <path d="M27.3 43.6l-1.7-1.1M44.7 43.6l1.7-1.1" stroke={INK} strokeWidth={1.1} strokeLinecap="round" />}
        </g>
      )}
      <ellipse cx="24.6" cy="51.6" rx="3.2" ry="2.1" fill={BLUSH} opacity={0.38} />
      <ellipse cx="47.4" cy="51.6" rx="3.2" ry="2.1" fill={BLUSH} opacity={0.38} />
      {look.extra === "beard" && (
        <path d="M21.5 49c1.5 9.5 7.5 14 14.5 14s13-4.5 14.5-14c-2.5 3.5-6.5 5.5-14.5 5.5S24 52.5 21.5 49Z" fill={look.hairColor} opacity={0.85} />
      )}
      {look.extra === "mustache" && (
        <path d="M30.5 51.2c2-1.6 4-1.4 5.5.2 1.5-1.6 3.5-1.8 5.5-.2-1.6 1.6-3.8 1.9-5.5.9-1.7 1-3.9.7-5.5-.9Z" fill={look.hairColor} />
      )}
      <Mouth kind={look.mouth} />
      {look.extra === "earrings" && (
        <>
          <circle cx="18.6" cy="50.6" r="1.7" fill="#f2c14e" />
          <circle cx="53.4" cy="50.6" r="1.7" fill="#f2c14e" />
        </>
      )}
      {look.extra === "bow" && (
        <g transform="translate(47 23)">
          <path d="M0 0l7-4.5v9zM0 0l-7-4.5v9z" fill={look.accent} />
          <circle r="2.2" fill={look.accent} />
        </g>
      )}
      {look.extra === "glasses" && (
        <g fill="none" stroke="#3a2a20" strokeWidth={1.4}>
          <circle cx="29.5" cy="45.5" r="4.9" />
          <circle cx="42.5" cy="45.5" r="4.9" />
          <path d="M34.4 45.2h3.2" />
        </g>
      )}
    </g>
  );
}

function Mouth({ kind }: { kind: number }) {
  if (kind === 1) {
    return (
      <>
        <path d="M31.6 52.4h8.8a4.4 4.4 0 0 1-8.8 0Z" fill={MOUTH} />
        <path d="M33.4 55.3q2.6 1.5 5.2 0" fill={BLUSH} />
      </>
    );
  }
  if (kind === 2) return <path d="M33.5 53.4q2.5 2 5 0" fill="none" stroke={MOUTH} strokeWidth={1.6} strokeLinecap="round" />;
  return <path d="M32 53q4 3.6 8 0" fill="none" stroke={MOUTH} strokeWidth={1.7} strokeLinecap="round" />;
}
