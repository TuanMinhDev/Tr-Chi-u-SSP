"use client";

import { IconBell } from "@tabler/icons-react";
import Link from "next/link";
import { useGetNotifications } from "@/client/notifications/notifications.api";
import classes from "./PageHeader.module.css";

/** Chuông thông báo ở đầu trang (thay tab Thông báo): ô vuông bo tròn, số chưa đọc là chấm đỏ ở góc */
export function NotificationBell() {
  const unread = useGetNotifications().data?.unread ?? 0;
  return (
    <Link href="/notifications" className={classes.iconBtn} aria-label={unread > 0 ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}>
      <IconBell size={20} stroke={1.8} />
      {unread > 0 && <span className={classes.dot}>{unread > 9 ? "9+" : unread}</span>}
    </Link>
  );
}
