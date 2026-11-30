"use client";

import { ActionIcon, Group, Text } from "@mantine/core";
import { IconMinus, IconPlus } from "@tabler/icons-react";
import type { IRoomMemberOfBill } from "@/client/bills/bills.type";
import { MemberPill } from "@/components/MemberPill";

type Eater = { userId: number; portions: number };

interface Props {
  members: IRoomMemberOfBill[];
  eaters: Eater[];
  /** Món có mấy phần (ly / cốc / suất) */
  portions: number;
  onChange: (eaters: Eater[]) => void;
}

/**
 * Chọn ai lấy món, mấy phần. Bấm tên = lấy 1 phần; món nhiều phần thì có nút −/+.
 * Ví dụ combo 3 ly: Lan 2, Hùng 1 → Lan trả 2/3, Hùng 1/3.
 */
export function EaterPicker({ members, eaters, portions, onChange }: Props) {
  const portionsOf = (userId: number) => eaters.find((e) => e.userId === userId)?.portions ?? 0;
  const set = (userId: number, value: number) => {
    const rest = eaters.filter((e) => e.userId !== userId);
    onChange(value > 0 ? [...rest, { userId, portions: value }] : rest);
  };
  const assigned = eaters.reduce((t, e) => t + e.portions, 0);
  const multi = portions > 1;

  return (
    <div>
      <Group gap={6} mt={8}>
        {members.map((m) => {
          const mine = portionsOf(m.id);
          return (
            <Group key={m.id} gap={2} wrap="nowrap">
              <MemberPill size="sm" userId={m.id} name={m.displayName} selected={mine > 0} onToggle={() => set(m.id, mine > 0 ? 0 : 1)} />
              {multi && mine > 0 && (
                <Group gap={0} wrap="nowrap" className="tc-pop">
                  <ActionIcon size="sm" variant="subtle" radius="xl" aria-label="Bớt 1 phần" onClick={() => set(m.id, mine - 1)}>
                    <IconMinus size={12} />
                  </ActionIcon>
                  <Text size="sm" fw={700} w={18} ta="center" className="tabular-nums">
                    {mine}
                  </Text>
                  <ActionIcon size="sm" variant="subtle" radius="xl" aria-label="Thêm 1 phần" onClick={() => set(m.id, mine + 1)}>
                    <IconPlus size={12} />
                  </ActionIcon>
                </Group>
              )}
            </Group>
          );
        })}
      </Group>
      <Text size="xs" mt={6} c={assigned === 0 ? "dimmed" : assigned === portions ? "teal.8" : "orange.8"}>
        {assigned === 0
          ? "Chưa chọn ai → chia đều cả nhóm"
          : multi
            ? assigned === portions
              ? `Đủ ${portions}/${portions} phần`
              : `${assigned}/${portions} phần đã chọn — đang chia theo số phần đã chọn`
            : null}
      </Text>
    </div>
  );
}
