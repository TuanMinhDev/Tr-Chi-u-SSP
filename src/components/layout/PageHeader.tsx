"use client";

import { Group, Text, Title } from "@mantine/core";
import { IconChevronLeft } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { NotificationBell } from "./NotificationBell";
import classes from "./PageHeader.module.css";

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Link nút quay lại (không truyền = không có nút) */
  backHref?: string;
  /** Thứ hiện bên trái tiêu đề (vd avatar ở trang chủ) */
  leading?: ReactNode;
  actions?: ReactNode;
  /** Chuông thông báo. Mặc định có ở trang gốc của tab, tức trang không có nút quay lại */
  bell?: boolean;
}

/** Tiêu đề trang: trên điện thoại dính trên cùng (nền kem mờ), trên máy tính nằm trong nội dung */
export function PageHeader({ title, subtitle, backHref, leading, actions, bell = !backHref }: Props) {
  return (
    <header className={classes.header} data-sub={backHref ? true : undefined}>
      <Group gap="sm" wrap="nowrap" justify="space-between">
        <Group gap={10} wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
          {backHref && (
            <Link href={backHref} className={classes.iconBtn} aria-label="Quay lại">
              <IconChevronLeft size={22} />
            </Link>
          )}
          {leading}
          <div style={{ minWidth: 0 }}>
            <Title order={1} className={classes.title} lineClamp={1}>
              {title}
            </Title>
            {subtitle && (
              <Text size="sm" c="dimmed" lineClamp={1}>
                {subtitle}
              </Text>
            )}
          </div>
        </Group>
        {(actions || bell) && (
          <Group gap={8} wrap="nowrap">
            {actions}
            {bell && <NotificationBell />}
          </Group>
        )}
      </Group>
    </header>
  );
}
