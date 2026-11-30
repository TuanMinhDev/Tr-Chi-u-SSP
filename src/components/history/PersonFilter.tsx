"use client";

import { Chip, Group, ScrollArea } from "@mantine/core";
import { useGetHistoryPeople } from "@/client/history/history.api";

interface Props {
  /** null = mọi người */
  value: number | null;
  onChange: (userId: number | null) => void;
}

/** Hàng chọn người (vuốt ngang): Mọi người · Tôi · từng người cùng phòng */
export function PersonFilter({ value, onChange }: Props) {
  const people = useGetHistoryPeople().data ?? [];
  return (
    <ScrollArea type="never" scrollbars="x" mx="calc(-1 * var(--mantine-spacing-md))">
      <Chip.Group value={value === null ? "all" : String(value)} onChange={(v) => onChange(v === "all" ? null : Number(v))}>
        <Group gap={6} wrap="nowrap" px="md" py={2}>
          <Chip value="all" size="sm">
            Mọi người
          </Chip>
          {people.map((p) => (
            <Chip key={p.id} value={String(p.id)} size="sm">
              {p.isMe ? "Tôi" : p.displayName}
            </Chip>
          ))}
        </Group>
      </Chip.Group>
    </ScrollArea>
  );
}
