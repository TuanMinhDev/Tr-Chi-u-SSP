"use client";

import { Card, Group, SimpleGrid, Text } from "@mantine/core";
import { IconArrowDownRight, IconArrowUpRight } from "@tabler/icons-react";
import type { IStats } from "@/client/stats/stats.type";
import { AnimatedMoney } from "@/components/AnimatedMoney";
import { SummaryStat } from "@/components/history/SummaryParts";
import { formatVnd } from "@/lib/money";
import { previousLabel } from "@/lib/stats";

/** "↑ 12% so với tháng trước" — không tô màu tốt/xấu, chỉ nói tăng hay giảm */
function Delta({ now, before, period }: { now: number; before: number; period: string }) {
  if (before === 0) {
    return (
      <Text size="xs" c="dimmed">
        {previousLabel(period)[0].toUpperCase() + previousLabel(period).slice(1)} chưa tiêu gì
      </Text>
    );
  }
  const pct = Math.round(((now - before) / before) * 100);
  const Icon = pct >= 0 ? IconArrowUpRight : IconArrowDownRight;
  return (
    <Group gap={4} wrap="nowrap">
      <Icon size={14} />
      <Text size="xs" c="dimmed">
        {pct === 0 ? "Bằng" : `${pct > 0 ? "Tăng" : "Giảm"} ${Math.abs(pct)}% so với`} {previousLabel(period)} ({formatVnd(before)})
      </Text>
    </Group>
  );
}

/** Số tổng của kỳ: tiền đã tiêu (lớn) + so với kỳ trước, rồi số ngày · số phần · trung bình mỗi ngày */
export function TotalsCard({ stats }: { stats: IStats }) {
  const who = stats.person ? (stats.person.isMe ? "Bạn" : stats.person.displayName) : "Cả nhóm";
  const { totals } = stats;
  return (
    <Card>
      <Text size="sm" c="dimmed">
        {who} đã tiêu
      </Text>
      <Text component="div" fw={800} fz={32} lh={1.2}>
        <AnimatedMoney value={totals.spent} />
      </Text>
      <Delta now={totals.spent} before={stats.previousSpent} period={stats.period} />
      <SimpleGrid cols={3} spacing="sm" mt="md">
        <SummaryStat label="Số ngày uống" value={`${totals.days} ngày`} />
        <SummaryStat label="Số ly / phần" value={`${totals.portions} phần`} />
        <SummaryStat label="TB mỗi ngày" money={totals.perDay} />
      </SimpleGrid>
    </Card>
  );
}
