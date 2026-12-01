"use client";

import { Button, Card, Group, Stack, Text, TextInput } from "@mantine/core";
import { IconKey } from "@tabler/icons-react";
import { useState } from "react";
import { showSuccess } from "@/client/api";
import { useJoinRoom } from "@/client/rooms/rooms.api";
import { EmptySeatsIllustration } from "@/components/illustrations/Illustrations";
import { isJoinCodeShape, JOIN_CODE_MAX, normalizeJoinCode } from "@/lib/joinCode";

/**
 * Người chưa ở phòng nào: hình bàn trà ghế trống + ô nhập mã phòng (không có mã thì chờ admin thêm).
 * `formOnly`: chỉ ô nhập mã (vd người đã ở một phòng muốn vào thêm phòng loại khác).
 */
export function JoinRoomCard({ formOnly = false, onJoined }: { formOnly?: boolean; onJoined?: () => void }) {
  const [code, setCode] = useState("");
  const join = useJoinRoom({
    onSuccess: (r) => {
      showSuccess(`Đã vào ${r.name}`);
      onJoined?.();
    },
  });

  return (
    <Stack gap="md">
      {!formOnly && <Card>
        <Stack gap={6} align="center" ta="center">
          <EmptySeatsIllustration />
          <Text fw={700} size="lg">
            Bạn chưa ở phòng nào
          </Text>
          <Text size="sm" c="dimmed" maw={320}>
            Admin đã được báo. Khi được thêm vào phòng, hoá đơn và số tiền cần trả sẽ hiện ở đây.
          </Text>
        </Stack>
      </Card>}
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isJoinCodeShape(code)) join.mutate(code);
          }}
        >
          <Stack gap="xs">
            <Text fw={700}>Có mã phòng?</Text>
            <Text size="xs" c="dimmed" mt={-4}>
              Nhập mã nhóm gửi cho bạn để vào phòng luôn, không cần chờ admin.
            </Text>
            <Group gap="xs" wrap="nowrap">
              <TextInput
                aria-label="Mã phòng"
                placeholder="VD: KT7M4Q"
                leftSection={<IconKey size={18} />}
                value={code}
                autoComplete="off"
                onChange={(e) => setCode(normalizeJoinCode(e.currentTarget.value).slice(0, JOIN_CODE_MAX))}
                style={{ flex: 1 }}
                styles={{ input: { letterSpacing: code ? "0.14em" : undefined, fontWeight: code ? 600 : undefined } }}
              />
              <Button type="submit" disabled={!isJoinCodeShape(code)} loading={join.isPending}>
                Vào phòng
              </Button>
            </Group>
          </Stack>
        </form>
      </Card>
    </Stack>
  );
}
