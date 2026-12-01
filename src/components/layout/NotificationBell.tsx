"use client";

import { ActionIcon, Indicator } from "@mantine/core";
import { IconBell } from "@tabler/icons-react";
import Link from "next/link";
import { useGetNotifications } from "@/client/notifications/notifications.api";

/** Chuông thông báo ở đầu trang (thay tab Thông báo): số chưa đọc hiện trên chuông */
export function NotificationBell() {
  const unread = useGetNotifications().data?.unread ?? 0;
  return (
    <Indicator disabled={unread === 0} label={unread > 9 ? "9+" : unread} size={16} offset={5} color="red">
      <ActionIcon
        component={Link}
        href="/notifications"
        variant="light"
        size="lg"
        radius="xl"
        aria-label={unread > 0 ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}
      >
        <IconBell size={20} />
      </ActionIcon>
    </Indicator>
  );
}
