import type { DrinkKind } from "@/lib/drinkKind";

/** Hình món vẽ trong khung 40×40 — dùng cho icon món và trong các hình minh hoạ */
export function DrinkArt({ kind }: { kind: DrinkKind }) {
  switch (kind) {
    case "milk":
      return (
        <g>
          <rect x="22.6" y="1.5" width="3" height="14" rx="1.5" transform="rotate(14 24 8.5)" fill="#c96524" />
          <path d="M11 14h18l-2.2 19.5a2.5 2.5 0 0 1-2.5 2.2h-8.6a2.5 2.5 0 0 1-2.5-2.2z" fill="#e8c7a4" />
          <path d="M11.7 19.5h16.6" stroke="#fff" strokeOpacity={0.55} strokeWidth={1.2} />
          <rect x="9" y="11" width="22" height="4.5" rx="2.2" fill="#fff" stroke="#d8c2ad" strokeWidth={1} />
          <g fill="#4a2c1a">
            <circle cx="16" cy="31.2" r="1.8" />
            <circle cx="20" cy="32.6" r="1.8" />
            <circle cx="24" cy="31.2" r="1.8" />
            <circle cx="18" cy="28.2" r="1.6" />
            <circle cx="22.3" cy="28.3" r="1.6" />
          </g>
        </g>
      );
    case "coffee":
      return (
        <g>
          <path d="M11 8h18l-1.8 25.2a2.5 2.5 0 0 1-2.5 2.3h-9.4a2.5 2.5 0 0 1-2.5-2.3z" fill="#f6f0ea" stroke="#d9cabb" strokeWidth={1} />
          <path d="M12.3 22h15.4l-.8 11.1a1.6 1.6 0 0 1-1.6 1.5h-10.6a1.6 1.6 0 0 1-1.6-1.5z" fill="#5b3420" />
          <path d="M12.8 14h14.4l-.5 8H13.3z" fill="#cfa47a" />
          <rect x="15" y="11.5" width="5" height="5" rx="1" fill="#fff" fillOpacity={0.85} transform="rotate(-12 17.5 14)" />
          <rect x="21" y="14.5" width="4.5" height="4.5" rx="1" fill="#fff" fillOpacity={0.7} transform="rotate(10 23 17)" />
        </g>
      );
    case "fruit":
      return (
        <g>
          <path d="M12 8h16l-1.6 25.3a2.5 2.5 0 0 1-2.5 2.3h-7.8a2.5 2.5 0 0 1-2.5-2.3z" fill="#fff6ec" stroke="#ecd3b8" strokeWidth={1} />
          <path d="M12.6 15h14.8l-1.1 18.2a1.6 1.6 0 0 1-1.6 1.5h-9.4a1.6 1.6 0 0 1-1.6-1.5z" fill="#f4a259" />
          <rect x="15.4" y="17" width="4.6" height="4.6" rx="1" fill="#fff" fillOpacity={0.55} />
          <path d="M15.5 2.5l2.6 17" stroke="#7bb661" strokeWidth={2} strokeLinecap="round" />
          <circle cx="27.5" cy="9.5" r="5.6" fill="#f39a6b" />
          <circle cx="27.5" cy="9.5" r="3.6" fill="#fcd0ab" />
          <path d="M27.5 9.5L22 10.6M27.5 9.5l2.6-4.8" stroke="#f39a6b" strokeWidth={1} />
        </g>
      );
    case "cake":
      return (
        <g>
          <ellipse cx="20" cy="27.5" rx="15" ry="6.5" fill="#d99a4e" />
          <ellipse cx="20" cy="24.5" rx="15" ry="7" fill="#e9b064" />
          <ellipse cx="20" cy="24.5" rx="14.2" ry="6.4" fill="none" stroke="#c7843a" strokeWidth={1.6} strokeDasharray="1.6 2.2" />
          <ellipse cx="20" cy="23.4" rx="11.2" ry="4.9" fill="#f7d46a" />
          <ellipse cx="16" cy="22.4" rx="2.6" ry="1.3" fill="#d9902f" fillOpacity={0.7} />
          <ellipse cx="23.8" cy="24.3" rx="2" ry="1" fill="#d9902f" fillOpacity={0.6} />
        </g>
      );
    case "bowl":
      return (
        <g>
          <path d="M24.5 3.5l-6.5 17M29 4.5l-6.5 16" stroke="#8a4b2a" strokeWidth={1.8} strokeLinecap="round" />
          <path d="M5 21h30a15 12.5 0 0 1-30 0Z" fill="#fff" stroke="#d9c4b0" strokeWidth={1} />
          <path d="M8 27.5h24" stroke="#de864c" strokeWidth={1.6} opacity={0.6} />
          <ellipse cx="20" cy="21" rx="15" ry="3.6" fill="#f1dcc3" />
          <path d="M10 21c3-4.5 5.5 1.5 8.5-3s6 2.5 9-2.5" fill="none" stroke="#f2c14e" strokeWidth={2} strokeLinecap="round" />
          <rect x="15" y="33" width="10" height="3" rx="1.5" fill="#d9c4b0" />
        </g>
      );
    case "ride":
      return (
        <g>
          <path d="M11 19l3.2-6.5h11.6L29 19Z" fill="#3f8f9c" />
          <path d="M14.8 13.8h4.4v4.6h-6.6zM20.8 13.8h4.4l2.2 4.6h-6.6z" fill="#dff3f6" />
          <rect x="5.5" y="18.5" width="29" height="11" rx="4" fill="#4c9fad" />
          <rect x="31" y="21.5" width="3" height="2.6" rx="1" fill="#f6cf6a" />
          <rect x="6" y="21.5" width="2.6" height="2.6" rx="1" fill="#f08c6a" />
          <circle cx="12.5" cy="30" r="3.8" fill="#2f2a27" />
          <circle cx="27.5" cy="30" r="3.8" fill="#2f2a27" />
          <circle cx="12.5" cy="30" r="1.4" fill="#cfc8c2" />
          <circle cx="27.5" cy="30" r="1.4" fill="#cfc8c2" />
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx="20" cy="33" rx="14" ry="3.2" fill="#ead9c8" />
          <path d="M9 17h20v6a10 10 0 0 1-20 0z" fill="#fff" stroke="#d9c4b0" strokeWidth={1} />
          <path d="M29 19.5h2.2a3.3 3.3 0 0 1 0 6.6H28" fill="none" stroke="#d9c4b0" strokeWidth={2} />
          <ellipse cx="19" cy="17.6" rx="9.4" ry="1.8" fill="#c98a4b" />
          <path d="M15 6c-1.5 1.8 1.5 3 0 5M20 4.5c-1.5 1.8 1.5 3 0 5M25 6c-1.5 1.8 1.5 3 0 5" fill="none" stroke="#d6b79a" strokeWidth={1.4} strokeLinecap="round" />
        </g>
      );
  }
}
