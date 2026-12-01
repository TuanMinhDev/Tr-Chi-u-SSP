"use client";

import { IconCalendarMonth, IconCards, IconChartBar, IconHistory, IconPencil, IconRotateClockwise2, type Icon } from "@tabler/icons-react";
import Link from "next/link";
import home from "@/components/home/Home.module.css";

type Shortcut = { href: string; label: string; icon: Icon };

const BILL_SHORTCUTS: Shortcut[] = [
  { href: "/wheel", label: "Vòng quay", icon: IconRotateClockwise2 },
  { href: "/calendar", label: "Lịch uống", icon: IconCalendarMonth },
  { href: "/stats", label: "Thống kê", icon: IconChartBar },
];

function drawShortcuts(roomId: number): Shortcut[] {
  return [
    { href: `/draw?room=${roomId}`, label: "Bốc bài", icon: IconCards },
    { href: `/draw/history?room=${roomId}`, label: "Lịch sử", icon: IconHistory },
    { href: `/draw/deck?room=${roomId}`, label: "Bộ bài", icon: IconPencil },
  ];
}

/** Ba ô trong tab Nhóm — phòng chia tiền: Vòng quay · Lịch uống · Thống kê; phòng bốc thăm: Bốc bài · Lịch sử · Bộ bài */
export function GroupShortcuts({ draw }: { draw?: { roomId: number } }) {
  const list = draw ? drawShortcuts(draw.roomId) : BILL_SHORTCUTS;
  return (
    <nav className={`${home.tiles} ${home.tilesAlways}`} data-count={3} aria-label="Lối tắt của phòng">
      {list.map(({ href, label, icon: TileIcon }) => (
        <Link key={href} href={href} className={`${home.tile} tc-press`}>
          <TileIcon size={22} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
