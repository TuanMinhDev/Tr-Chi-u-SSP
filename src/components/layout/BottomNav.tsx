"use client";

import { IconCamera } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import classes from "./BottomNav.module.css";
import { mobileNav, type NavItem } from "./navItems";
import { useNavRooms } from "./useNavRooms";

/** Thanh tab dưới nổi cho điện thoại — đổi theo phòng mình ở; có phòng chia tiền thì nút chụp hoá đơn nhô lên ở giữa */
export function BottomNav() {
  const pathname = usePathname();
  const { items, camera } = mobileNav(useNavRooms());
  const [first, second, ...rest] = items;

  const renderItem = (item: NavItem) => {
    const active = item.match(pathname);
    const Icon = item.icon;
    return (
      <Link key={item.href} href={item.href} className={classes.item} data-active={active || undefined}>
        <Icon size={23} stroke={active ? 2.1 : 1.7} />
        <span>{item.label}</span>
      </Link>
    );
  };

  return (
    <nav className={classes.nav} aria-label="Điều hướng chính" style={{ gridTemplateColumns: `repeat(${items.length + (camera ? 1 : 0)}, 1fr)` }}>
      {renderItem(first)}
      {renderItem(second)}
      {camera && (
        <Link href="/bills/new" className={classes.fabWrap} aria-label="Chụp hoá đơn">
          <span className={classes.fab}>
            <IconCamera size={26} stroke={2} />
          </span>
        </Link>
      )}
      {rest.map(renderItem)}
    </nav>
  );
}
