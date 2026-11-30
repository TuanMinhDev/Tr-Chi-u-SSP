"use client";

import { Button, Container, Group, Indicator, Text, UnstyledButton } from "@mantine/core";
import { IconCamera } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { IMe } from "@/client/auth/auth.type";
import { useGetNotifications } from "@/client/notifications/notifications.api";
import { BrandMark } from "./BrandMark";
import { ADMIN_NAV_ITEMS, NAV_ITEMS } from "./navItems";
import classes from "./TopNav.module.css";

/** Thanh menu trên cùng cho máy tính / máy tính bảng (điện thoại dùng BottomNav) */
export function TopNav({ me }: { me: IMe }) {
  const pathname = usePathname();
  const unread = useGetNotifications().data?.unread ?? 0;
  const links = [
    ...NAV_ITEMS.map((item) => ({ href: item.href, label: item.label, active: item.match(pathname), unread: item.badge ? unread : 0 })),
    ...(me.role === "ADMIN"
      ? ADMIN_NAV_ITEMS.map((item) => ({ ...item, active: pathname.startsWith(item.href), unread: 0 }))
      : []),
  ];

  return (
    <div className={classes.bar}>
      <Container size={960} px="md">
        <Group h={60} justify="space-between" wrap="nowrap">
          <UnstyledButton component={Link} href="/">
            <BrandMark />
          </UnstyledButton>
          <Group gap={4} wrap="nowrap">
            {links.map((link) => (
              <Indicator key={link.href} disabled={link.unread === 0} label={link.unread} size={16} offset={4} color="red">
                <Link href={link.href} className={classes.link} data-active={link.active || undefined}>
                  <Text span size="sm" fw={link.active ? 700 : 500}>
                    {link.label}
                  </Text>
                </Link>
              </Indicator>
            ))}
          </Group>
          <Button component={Link} href="/bills/new" leftSection={<IconCamera size={18} />}>
            Chụp hoá đơn
          </Button>
        </Group>
      </Container>
    </div>
  );
}
