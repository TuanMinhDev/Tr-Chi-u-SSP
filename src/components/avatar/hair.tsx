import type { ReactNode } from "react";
import type { AvatarLook } from "@/lib/avatar/look";

/** Các lớp tóc của nhân vật (khung 72×104): sau đầu, trước đầu, đè lên áo (tóc tết) */
export interface HairLayers {
  back?: ReactNode;
  front: ReactNode;
  over?: ReactNode;
}

/** Tóc mai lộ ra dưới mũ */
const capSides = (c: string) => <path d="M17.6 45c0-3 .8-5.8 2-8h32.8c1.2 2.2 2 5 2 8-4-4-10-6-18.4-6S21.6 41 17.6 45Z" fill={c} />;
const fringe = (c: string) => <path d="M17.8 42C17.5 28 25.5 21 36 21s18.5 7 18.2 21C50 35 44 31.5 36 31.5S22 35 17.8 42Z" fill={c} />;
const longBack = (c: string) => <path d="M14.5 46C12.5 24 24 15.5 36 15.5S59.5 24 57.5 46L60 76H12Z" fill={c} />;
const longFront = (c: string) => (
  <path d="M18 41C19 27 27 21 36 21s17 6 18 20c-4-5-9-8-15-8.5-2 3-6 5-11 5.5-3 .3-6 1.3-10 3Z" fill={c} />
);

export function hairLayers(l: AvatarLook): HairLayers {
  const c = l.hairColor;
  const a = l.accent;
  switch (l.hair) {
    case "short":
      return {
        front: (
          <>
            <path d="M17.6 43C16.5 27 25 19.5 36 19.5S55.5 27 54.4 43C51 34 44.5 30 36 30S21 34 17.6 43Z" fill={c} />
            <path d="M36 30c-3-3-9-4-13-2 3-4 9-6 14-4z" fill={c} />
          </>
        ),
      };
    case "sidepart":
      return { front: <path d="M17.6 44C16 27 25 19.5 36 19.5S56 27 54.4 44c-1.5-7-5-12-10-14-7 1-15 3-20 7-2.5 2-4.7 4.5-6.8 7Z" fill={c} /> };
    case "buzz":
      return { front: <path d="M18.2 41C18.5 28 26 21.5 36 21.5S53.5 28 53.8 41C49 35 43 33 36 33S23 35 18.2 41Z" fill={c} opacity={0.85} /> };
    case "spiky":
      return {
        front: <path d="M17.5 42L18 28l5 3 2-10 5 5 4-9 4 8 5-7 2 9 5-5 .5 9 4.5-2-.5 13C50 35 44 31.5 36 31.5S22 35 17.5 42Z" fill={c} />,
      };
    case "quiff":
      return {
        front: <path d="M17.6 43C16.5 29 24 21.5 33 20.5c4-6.5 15-6 19.5 0 3 4.5 2.8 11.5 1.9 22.5C51 35 44.5 30.5 36 30.5S21 34 17.6 43Z" fill={c} />,
      };
    case "curly":
      return {
        front: (
          <g fill={c}>
            {[[20, 37, 5.5], [23.5, 29.5, 6.5], [30.5, 24, 7], [38.5, 23, 7], [46, 26.5, 6.5], [51.5, 33, 6], [53, 39.5, 4.5], [19, 43, 4]].map(([x, y, r]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
            ))}
          </g>
        ),
      };
    case "cap":
      return {
        front: (
          <>
            {capSides(c)}
            <path d="M18.5 36.5C18.5 25 26.5 19 36 19s17.5 6 17.5 17.5Z" fill={a} />
            <path d="M15 34.5h42a2.6 2.6 0 0 1 0 5.2H15a2.6 2.6 0 0 1 0-5.2Z" fill={a} />
            <rect x="15" y="37.4" width="42" height="2.3" rx="1.1" fill="#000" opacity={0.18} />
            <circle cx="36" cy="19.6" r="1.7" fill={a} />
          </>
        ),
      };
    case "beanie":
      return {
        front: (
          <>
            {capSides(c)}
            <path d="M17 38C17 25 25.5 17.5 36 17.5S55 25 55 38Z" fill={a} />
            <rect x="16" y="34" width="40" height="7.5" rx="3.7" fill={a} />
            <rect x="16" y="34" width="40" height="7.5" rx="3.7" fill="#fff" opacity={0.2} />
            <circle cx="36" cy="16.5" r="4.2" fill="#fff" opacity={0.92} />
          </>
        ),
      };
    case "long":
      return { back: longBack(c), front: longFront(c) };
    case "bob":
      return {
        back: <path d="M15 46C13 24 24 16 36 16s23 8 21 30c0 6-1 10-3 14H18c-2-4-3-8-3-14Z" fill={c} />,
        front: <path d="M18.4 38.5C19.5 26 27 20.5 36 20.5S52.5 26 53.6 38.5Z" fill={c} />,
      };
    case "bun":
      return {
        front: (
          <>
            <circle cx="36" cy="17" r="8.5" fill={c} />
            {fringe(c)}
          </>
        ),
      };
    case "pony":
      return {
        back: <path d="M52 27c10 1 13 14 8 27-2-8-5-13-9-15Z" fill={c} />,
        front: (
          <>
            <path d="M17.8 42C17.5 28 25.5 21 36 21s18.5 7 18.2 21C49 33 42 30 34 30.5 26 31 21 35 17.8 42Z" fill={c} />
            <circle cx="52.5" cy="28.5" r="2.6" fill={a} />
          </>
        ),
      };
    case "pigtails":
      return {
        back: (
          <g fill={c}>
            <path d="M17 33c-9 2-12 15-7 26 2-7 5-12 9-15Z" />
            <path d="M55 33c9 2 12 15 7 26-2-7-5-12-9-15Z" />
          </g>
        ),
        front: (
          <>
            {fringe(c)}
            <circle cx="17.5" cy="34" r="2.6" fill={a} />
            <circle cx="54.5" cy="34" r="2.6" fill={a} />
          </>
        ),
      };
    case "braid":
      return {
        back: <path d="M15.5 46C14 26 25 18 36 18s21 8 20.5 28Z" fill={c} />,
        front: <path d="M18 42C18.5 28 26 21 36 21s17.5 7 18 21c-6-6-11-9-18-9.5-6 .5-12 3.5-18 9.5Z" fill={c} />,
        over: (
          <>
            <g fill={c}>
              <ellipse cx="51" cy="60" rx="4.2" ry="3.6" />
              <ellipse cx="52" cy="66" rx="4.2" ry="3.6" />
              <ellipse cx="53" cy="72" rx="4" ry="3.4" />
              <ellipse cx="53.8" cy="78" rx="3.6" ry="3.2" />
            </g>
            <circle cx="54.2" cy="82" r="2.2" fill={a} />
          </>
        ),
      };
    case "curlylong":
      return {
        back: (
          <g fill={c}>
            {[[17, 44, 7], [55, 44, 7], [16, 55, 7], [56, 55, 7], [18, 65, 6.5], [54, 65, 6.5], [20, 32, 8], [52, 32, 8], [36, 20, 10], [27, 23, 8], [45, 23, 8]].map(([x, y, r]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
            ))}
          </g>
        ),
        front: (
          <g fill={c}>
            {[[24, 31, 5], [31, 27.5, 5.5], [39, 27, 5.5], [46.5, 30, 5]].map(([x, y, r]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
            ))}
          </g>
        ),
      };
    case "headband":
      return {
        back: longBack(c),
        front: (
          <>
            {longFront(c)}
            <path d="M19.5 33.5c4-7 10-10.5 16.5-10.5s12.5 3.5 16.5 10.5" stroke={a} strokeWidth={3.6} fill="none" strokeLinecap="round" />
          </>
        ),
      };
  }
}
