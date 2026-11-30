"use client";

import { Group, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";
import { dayHeading } from "@/lib/history";

interface Props {
  day: string;
  today: string;
  /** Dòng thống kê bên phải tiêu đề ("2 hoá đơn · 1 lần trả tiền") */
  summary: string;
  children: ReactNode;
}

/** Một ngày trong Lịch sử: "Hôm nay · Thứ Sáu, 27/11/2026" + thống kê, rồi nội dung của ngày đó */
export function DaySection({ day, today, summary, children }: Props) {
  const heading = dayHeading(day, today);
  return (
    <Stack gap={6} component="section" aria-label={`${heading.weekday}, ${heading.date}`}>
      {/* Màn hẹp không đủ chỗ thì dòng thống kê tự xuống dưới, không cắt ngày */}
      <Group justify="space-between" align="baseline" gap={2} style={{ columnGap: "var(--mantine-spacing-sm)" }}>
        <Group gap={6} align="baseline" wrap="nowrap">
          <Text fw={700} style={{ whiteSpace: "nowrap" }}>
            {heading.relative ?? heading.weekday}
          </Text>
          <Text size="sm" c="dimmed" style={{ whiteSpace: "nowrap" }}>
            {heading.relative ? `${heading.weekday}, ${heading.date}` : heading.date}
          </Text>
        </Group>
        <Text size="xs" c="dimmed">
          {summary}
        </Text>
      </Group>
      {children}
    </Stack>
  );
}
