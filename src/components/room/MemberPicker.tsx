"use client";

import { Anchor, Group, Loader, Stack, Text } from "@mantine/core";
import { MemberPill } from "@/components/MemberPill";
import { useGetAdminUsers } from "@/client/users/users.api";

interface Props {
  value: number[];
  onChange: (ids: number[]) => void;
  /** Phòng đang sửa — người ở phòng này vẫn chọn được */
  roomId?: number;
  /** Loại phòng đang sửa — người đã ở phòng khác CÙNG LOẠI thì không chọn được */
  kind?: "BILL" | "DRAW";
}

/**
 * Admin chọn thành viên phòng: tài khoản đang hoạt động, không phải admin (admin không ở phòng nào),
 * và chưa ở phòng khác cùng loại (mỗi người 1 phòng chia tiền + 1 phòng bốc thăm).
 */
export function MemberPicker({ value, onChange, roomId, kind }: Props) {
  const users = useGetAdminUsers();
  if (users.isPending) return <Loader size="sm" />;
  const candidates = (users.data ?? []).filter((u) => u.active && u.role !== "ADMIN");
  const busyRoom = (u: (typeof candidates)[number]) => u.rooms.find((r) => r.id !== roomId && (!kind || r.kind === kind));
  const busy = candidates.filter((u) => busyRoom(u));
  const active = candidates.filter((u) => !busy.includes(u));
  const allSelected = active.length > 0 && active.every((u) => value.includes(u.id));

  return (
    <Stack gap={8}>
      <Group justify="space-between">
        <Text size="sm" fw={500}>
          Thành viên <Text span c="dimmed">({value.length})</Text>
        </Text>
        <Anchor size="sm" component="button" type="button" onClick={() => onChange(allSelected ? [] : active.map((u) => u.id))}>
          {allSelected ? "Bỏ chọn hết" : "Chọn tất cả"}
        </Anchor>
      </Group>
      <Group gap={8}>
        {active.map((u) => (
          <MemberPill
            key={u.id}
            userId={u.id}
            name={u.displayName}
            selected={value.includes(u.id)}
            onToggle={() => onChange(value.includes(u.id) ? value.filter((id) => id !== u.id) : [...value, u.id])}
          />
        ))}
      </Group>
      {active.length === 0 && (
        <Text size="sm" c="dimmed">
          Chưa có ai để thêm — gửi mã phòng hoặc link đăng ký cho mọi người.
        </Text>
      )}
      {busy.length > 0 && (
        <Text size="xs" c="dimmed">
          Đang ở phòng khác cùng loại (mỗi người một phòng mỗi loại): {busy.map((u) => `${u.displayName} · ${busyRoom(u)?.name}`).join(", ")}
        </Text>
      )}
    </Stack>
  );
}
