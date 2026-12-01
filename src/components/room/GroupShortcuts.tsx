"use client";

import { Card, SimpleGrid, Text, ThemeIcon } from "@mantine/core";
import { IconCalendarMonth, IconCards, IconChartBar, IconHistory, IconPencil, IconRotateClockwise2, type Icon } from "@tabler/icons-react";
import Link from "next/link";

type Shortcut = { href: string; label: string; hint: string; icon: Icon };

const BILL_SHORTCUTS: Shortcut[] = [
  { href: "/wheel", label: "Vòng quay", hint: "Uống gì đây", icon: IconRotateClockwise2 },
  { href: "/calendar", label: "Lịch uống", hint: "Theo ngày", icon: IconCalendarMonth },
  { href: "/stats", label: "Thống kê", hint: "Tiêu tiền", icon: IconChartBar },
];

function drawShortcuts(roomId: number): Shortcut[] {
  return [
    { href: `/draw?room=${roomId}`, label: "Bốc bài", hint: "Vào bàn bốc", icon: IconCards },
    { href: `/draw/history?room=${roomId}`, label: "Lịch sử", hint: "Ai bốc lá gì", icon: IconHistory },
    { href: `/draw/deck?room=${roomId}`, label: "Bộ bài", hint: "Thêm lá bài", icon: IconPencil },
  ];
}

/** Ba ô lớn trong tab Nhóm — phòng chia tiền: Vòng quay · Lịch uống · Thống kê; phòng bốc thăm: Bốc bài · Lịch sử · Bộ bài */
export function GroupShortcuts({ draw }: { draw?: { roomId: number } }) {
  const list = draw ? drawShortcuts(draw.roomId) : BILL_SHORTCUTS;
  return (
    <SimpleGrid cols={3} spacing="sm">
      {list.map(({ href, label, hint, icon: Icon }) => (
        <Card key={href} component={Link} href={href} className="tc-press" padding="sm" style={{ textDecoration: "none" }}>
          <ThemeIcon variant="light" size={40} radius="md" mb={8}>
            <Icon size={22} />
          </ThemeIcon>
          <Text fw={700} size="sm" lineClamp={1}>
            {label}
          </Text>
          <Text size="xs" c="dimmed" lineClamp={1}>
            {hint}
          </Text>
        </Card>
      ))}
    </SimpleGrid>
  );
}
