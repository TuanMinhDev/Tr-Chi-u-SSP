"use client";

import { ActionIcon, Group, Text, Title } from "@mantine/core";
import { IconChevronLeft } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";
import classes from "./PageHeader.module.css";

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Link nút quay lại (không truyền = không có nút) */
  backHref?: string;
  /** Thứ hiện bên trái tiêu đề (vd avatar ở trang chủ) */
  leading?: ReactNode;
  actions?: ReactNode;
}

/** Tiêu đề trang: trên điện thoại dính trên cùng (nền mờ), trên máy tính nằm trong nội dung */
export function PageHeader({ title, subtitle, backHref, leading, actions }: Props) {
  return (
    <header className={classes.header}>
      <Group gap="xs" wrap="nowrap" justify="space-between">
        <Group gap={leading ? 12 : 4} wrap="nowrap" style={{ minWidth: 0 }}>
          {leading}
          {backHref && (
            <ActionIcon component={Link} href={backHref} variant="subtle" color="dark" size="lg" radius="xl" aria-label="Quay lại" ml={-8}>
              <IconChevronLeft size={24} />
            </ActionIcon>
          )}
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
        {actions && (
          <Group gap={6} wrap="nowrap">
            {actions}
          </Group>
        )}
      </Group>
    </header>
  );
}
