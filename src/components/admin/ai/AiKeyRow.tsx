"use client";

import { ActionIcon, Badge, Button, Group, Menu, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconArrowDown,
  IconArrowUp,
  IconDots,
  IconPlayerPlay,
  IconPower,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react";
import { showSuccess } from "@/client/api";
import { useDeleteAiKey, useTestAiKey, useUpdateAiKey } from "@/client/ai/ai.api";
import type { IAiKey } from "@/client/ai/ai.type";
import { formatDateTime } from "@/lib/date";

const STATUS: Record<IAiKey["status"], { label: string; color: string }> = {
  READY: { label: "Sẵn sàng", color: "teal" },
  PAUSED: { label: "Đang nghỉ", color: "orange" },
  OFF: { label: "Đã tắt", color: "gray" },
};

interface Props {
  aiKey: IAiKey;
  index: number;
  total: number;
  onMove: (from: number, to: number) => void;
}

/** Một key: trạng thái, số lần dùng, lỗi gần nhất + thao tác */
export function AiKeyRow({ aiKey, index, total, onMove }: Props) {
  const test = useTestAiKey({
    onSuccess: (r) => notifications.show({ color: r.ok ? "teal" : "red", title: r.ok ? "Key dùng được" : "Key có vấn đề", message: r.message }),
  });
  const update = useUpdateAiKey({ onSuccess: () => showSuccess("Đã cập nhật key") });
  const remove = useDeleteAiKey({ onSuccess: () => showSuccess("Đã xoá key") });
  const status = STATUS[aiKey.status];

  return (
    <Group justify="space-between" wrap="nowrap" align="flex-start" py={12}>
      <Group gap="xs" wrap="nowrap" align="flex-start" style={{ minWidth: 0 }}>
        <Stack gap={0}>
          <ActionIcon variant="subtle" color="gray" size="sm" disabled={index === 0} onClick={() => onMove(index, index - 1)} aria-label="Lên trên">
            <IconArrowUp size={14} />
          </ActionIcon>
          <ActionIcon variant="subtle" color="gray" size="sm" disabled={index === total - 1} onClick={() => onMove(index, index + 1)} aria-label="Xuống dưới">
            <IconArrowDown size={14} />
          </ActionIcon>
        </Stack>
        <div style={{ minWidth: 0 }}>
          <Group gap={6}>
            <Text fw={600} lineClamp={1}>
              {index + 1}. {aiKey.label}
            </Text>
            <Badge size="sm" color={status.color}>
              {status.label}
            </Badge>
          </Group>
          <Text size="xs" c="dimmed" className="tabular-nums">
            ••••{aiKey.last4} · đã dùng {aiKey.usageCount} lần
            {aiKey.lastUsedAt && ` · gần nhất ${formatDateTime(aiKey.lastUsedAt)}`}
          </Text>
          {aiKey.status === "PAUSED" && aiKey.exhaustedUntil && (
            <Text size="xs" c="orange.8">
              Nghỉ tới {formatDateTime(aiKey.exhaustedUntil)}
            </Text>
          )}
          {aiKey.lastError && (
            <Text size="xs" c="red.7">
              {aiKey.lastError}
            </Text>
          )}
        </div>
      </Group>

      <Group gap={4} wrap="nowrap">
        <Button size="compact-sm" variant="light" leftSection={<IconPlayerPlay size={14} />} loading={test.isPending} onClick={() => test.mutate(aiKey.id)}>
          Kiểm tra
        </Button>
        <Menu position="bottom-end" shadow="md" radius="md">
          <Menu.Target>
            <ActionIcon variant="subtle" color="gray" radius="xl" aria-label="Thêm thao tác" loading={update.isPending || remove.isPending}>
              <IconDots size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            {aiKey.status === "PAUSED" && (
              <Menu.Item leftSection={<IconRefresh size={16} />} onClick={() => update.mutate({ id: aiKey.id, resetExhausted: true })}>
                Dùng lại ngay
              </Menu.Item>
            )}
            <Menu.Item leftSection={<IconPower size={16} />} onClick={() => update.mutate({ id: aiKey.id, active: !aiKey.active })}>
              {aiKey.active ? "Tắt key" : "Bật key"}
            </Menu.Item>
            <Menu.Divider />
            <Menu.Item
              color="red"
              leftSection={<IconTrash size={16} />}
              onClick={() => window.confirm(`Xoá key "${aiKey.label}"?`) && remove.mutate(aiKey.id)}
            >
              Xoá key
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Group>
    </Group>
  );
}
