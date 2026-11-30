"use client";

import { Indicator } from "@mantine/core";
import { IconCamera } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGetNotifications } from "@/client/notifications/notifications.api";
import classes from "./BottomNav.module.css";
import { NAV_ITEMS, type NavItem } from "./navItems";

/** Thanh tab dưới cho điện thoại — nút chụp hoá đơn nổi ở giữa */
export function BottomNav() {
  const pathname = usePathname();
  const unread = useGetNotifications().data?.unread ?? 0;
  const [first, second, ...rest] = NAV_ITEMS.filter((item) => !item.desktopOnly);

  const renderItem = (item: NavItem) => {
    const active = item.match(pathname);
    const Icon = item.icon;
    return (
      <Link key={item.href} href={item.href} className={classes.item} data-active={active || undefined}>
        <Indicator
          disabled={item.badge !== "unread" || unread === 0}
          label={unread > 9 ? "9+" : unread}
          size={16}
          offset={3}
          color="red"
        >
          <Icon size={24} stroke={active ? 2.2 : 1.6} />
        </Indicator>
        <span>{item.label}</span>
      </Link>
    );
  };

  return (
    <nav className={classes.nav} aria-label="Điều hướng chính">
      {renderItem(first)}
      {renderItem(second)}
      <Link href="/bills/new" className={classes.fabWrap} aria-label="Chụp hoá đơn">
        <span className={classes.fab}>
          <IconCamera size={26} stroke={2} />
        </span>
      </Link>
      {rest.map(renderItem)}
    </nav>
  );
}
