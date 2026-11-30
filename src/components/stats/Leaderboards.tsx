"use client";

import { Card, Group, SegmentedControl, Stack, Text } from "@mantine/core";
import { useState } from "react";
import type { IStatsBoards } from "@/client/stats/stats.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { formatVnd } from "@/lib/money";
import { formatDuration } from "@/lib/stats";

type BoardKey = keyof IStatsBoards;

const BOARDS: { value: BoardKey; label: string; hint: string }[] = [
  { value: "drinkers", label: "Uống nhiều", hint: "Theo số ly / phần được chọn lúc chia" },
  { value: "treaters", label: "Trả quán nhiều", hint: "Tổng tiền các hoá đơn đã trả quán trước" },
  { value: "fastPayers", label: "Trả nợ nhanh", hint: "Trung bình từ lúc gửi hoá đơn đến lúc báo đã trả" },
];

const MEDALS = ["🥇", "🥈", "🥉"];

/** Số bên phải mỗi dòng, tuỳ bảng */
function valueOf(row: IStatsBoards[BoardKey][number]): string {
  if ("portions" in row) return `${row.portions} phần · ${formatVnd(row.spent)}`;
  if ("total" in row) return `${row.bills} lần · ${formatVnd(row.total)}`;
  return `${formatDuration(row.avgMs)} · ${row.count} lần`;
}

/** Ba bảng xếp hạng của cả nhóm trong kỳ, chọn bằng nút trên đầu */
export function Leaderboards({ boards, meId }: { boards: IStatsBoards; meId: number }) {
  const [board, setBoard] = useState<BoardKey>("drinkers");
  const rows = boards[board];

  return (
    <Card>
      <Text fw={700}>Bảng xếp hạng cả nhóm</Text>
      <Text size="xs" c="dimmed" mb="sm">
        {BOARDS.find((b) => b.value === board)?.hint}
      </Text>
      <SegmentedControl fullWidth size="xs" data={BOARDS} value={board} onChange={(v) => setBoard(v as BoardKey)} mb="sm" />
      {rows.length === 0 ? (
        <Text size="sm" c="dimmed" ta="center" py="md">
          Chưa có ai trong kỳ này
        </Text>
      ) : (
        <Stack gap={10} className="tc-stagger" key={board}>
          {rows.map((row, i) => (
            <Group key={row.userId} gap="sm" wrap="nowrap">
              <Text w={26} ta="center" fw={700} c="dimmed" fz={MEDALS[i] ? 20 : "sm"} style={{ flexShrink: 0 }} aria-label={`Hạng ${i + 1}`}>
                {MEDALS[i] ?? i + 1}
              </Text>
              <UserAvatar userId={row.userId} name={row.displayName} size={32} />
              <Text size="sm" fw={row.userId === meId ? 700 : 500} lineClamp={1} style={{ flex: 1, minWidth: 0 }}>
                {row.userId === meId ? `${row.displayName} (bạn)` : row.displayName}
              </Text>
              <Text size="sm" c="dimmed" className="tabular-nums" style={{ flexShrink: 0 }}>
                {valueOf(row)}
              </Text>
            </Group>
          ))}
        </Stack>
      )}
    </Card>
  );
}
