"use client";

import { ActionIcon, Box, Button, Container, Group, Indicator, Menu, Text, UnstyledButton } from "@mantine/core";
import { IconCamera, IconChevronDown } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { IMe } from "@/client/auth/auth.type";
import { useGetNotifications } from "@/client/notifications/notifications.api";
import { BrandMark } from "./BrandMark";
import { ADMIN_NAV_ITEMS, NAV_ITEMS } from "./navItems";
import classes from "./TopNav.module.css";

/**
 * Thanh menu trên cùng cho máy tính / máy tính bảng (điện thoại dùng BottomNav).
 * Mục quản trị gom vào menu "Quản trị" để thanh không bị tràn; màn hẹp (máy tính bảng) chỉ hiện logo + nút chụp dạng icon.
 */
export function TopNav({ me }: { me: IMe }) {
  const pathname = usePathname();
  const unread = useGetNotifications().data?.unread ?? 0;
  const adminActive = ADMIN_NAV_ITEMS.some((item) => pathname.startsWith(item.href));

  return (
    <div className={classes.bar}>
      <Container size={1080} px="md">
        <Group h={60} justify="space-between" wrap="nowrap" gap="md">
          <UnstyledButton component={Link} href="/" aria-label="Trà Chiều SSP — Trang chủ">
            <Box visibleFrom="md">
              <BrandMark />
            </Box>
            <Box hiddenFrom="md">
              <BrandMark withText={false} />
            </Box>
          </UnstyledButton>
          <Group gap={2} wrap="nowrap">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              const count = item.badge ? unread : 0;
              return (
                <Indicator key={item.href} disabled={count === 0} label={count} size={16} offset={4} color="red">
                  <Link href={item.href} className={classes.link} data-active={active || undefined}>
                    <Text span size="sm" fw={active ? 700 : 500}>
                      {item.label}
                    </Text>
                  </Link>
                </Indicator>
              );
            })}
            {me.role === "ADMIN" && (
              <Menu position="bottom-end" shadow="md" radius="md" width={200}>
                <Menu.Target>
                  <UnstyledButton className={classes.link} data-active={adminActive || undefined}>
                    <Group gap={4} wrap="nowrap">
                      <Text span size="sm" fw={adminActive ? 700 : 500}>
                        Quản trị
                      </Text>
                      <IconChevronDown size={14} />
                    </Group>
                  </UnstyledButton>
                </Menu.Target>
                <Menu.Dropdown>
                  {ADMIN_NAV_ITEMS.map((item) => (
                    <Menu.Item key={item.href} component={Link} href={item.href} fw={pathname.startsWith(item.href) ? 700 : undefined}>
                      {item.label}
                    </Menu.Item>
                  ))}
                </Menu.Dropdown>
              </Menu>
            )}
          </Group>
          <Button component={Link} href="/bills/new" leftSection={<IconCamera size={18} />} visibleFrom="md" style={{ flexShrink: 0 }}>
            Chụp hoá đơn
          </Button>
          <ActionIcon component={Link} href="/bills/new" size="lg" radius="xl" aria-label="Chụp hoá đơn" hiddenFrom="md">
            <IconCamera size={18} />
          </ActionIcon>
        </Group>
      </Container>
    </div>
  );
}
