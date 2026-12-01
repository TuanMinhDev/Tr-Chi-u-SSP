import { IconCalendarMonth, IconCamera, IconCards, IconChartBar, IconHistory, IconPlus, IconRotateClockwise2, type Icon } from "@tabler/icons-react";
import Link from "next/link";
import classes from "./Home.module.css";

type Tile = { href: string; label: string; icon: Icon };

/** Ô lối tắt dưới thẻ số dư (chỉ điện thoại — máy tính có menu trái), đổi theo phòng mình ở */
export function HomeTiles({ billRoom, drawRoomId }: { billRoom: boolean; drawRoomId: number | null }) {
  let tiles: Tile[];
  if (!billRoom && drawRoomId) {
    tiles = [
      { href: `/draw?room=${drawRoomId}`, label: "Bốc bài", icon: IconCards },
      { href: `/draw/history?room=${drawRoomId}`, label: "Lịch sử", icon: IconHistory },
      { href: `/draw/deck?room=${drawRoomId}`, label: "Thêm lá", icon: IconPlus },
    ];
  } else {
    tiles = [
      { href: "/bills/new", label: "Chụp đơn", icon: IconCamera },
      drawRoomId ? { href: `/draw?room=${drawRoomId}`, label: "Bốc bài", icon: IconCards } : { href: "/wheel", label: "Vòng quay", icon: IconRotateClockwise2 },
      drawRoomId ? { href: "/wheel", label: "Vòng quay", icon: IconRotateClockwise2 } : { href: "/calendar", label: "Lịch uống", icon: IconCalendarMonth },
      { href: "/stats", label: "Thống kê", icon: IconChartBar },
    ];
  }
  return (
    <nav className={classes.tiles} data-count={tiles.length} aria-label="Lối tắt">
      {tiles.map(({ href, label, icon: TileIcon }) => (
        <Link key={href} href={href} className={`${classes.tile} tc-press`}>
          <TileIcon size={22} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
