"use client";

import { Group, Text } from "@mantine/core";
import { UserAvatar } from "../avatar/UserAvatar";
import { MoneyText } from "../MoneyText";

/** Đầu thẻ tổng kết một người: avatar · biệt danh ("Bạn" nếu là mình) · họ tên */
export function PersonHeading({ person }: { person: { id: number; displayName: string; fullName: string; isMe: boolean } }) {
  return (
    <Group wrap="nowrap" gap="sm" mb="sm">
      <UserAvatar userId={person.id} name={person.displayName} size={44} />
      <div style={{ minWidth: 0 }}>
        <Text fw={700} lineClamp={1}>
          {person.isMe ? "Bạn" : person.displayName}
        </Text>
        <Text size="xs" c="dimmed" lineClamp={1}>
          {person.fullName}
        </Text>
      </div>
    </Group>
  );
}

/** Một ô số liệu: nhãn nhỏ + số (hoặc số tiền) đậm */
export function SummaryStat({ label, value, money }: { label: string; value?: string; money?: number }) {
  return (
    <div style={{ minWidth: 0 }}>
      <Text size="xs" c="dimmed" lineClamp={1}>
        {label}
      </Text>
      {money !== undefined ? (
        <MoneyText value={money} fw={700} size="md" />
      ) : (
        <Text fw={700} size="md">
          {value}
        </Text>
      )}
    </div>
  );
}
