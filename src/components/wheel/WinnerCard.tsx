"use client";

import { Card, Group, Text } from "@mantine/core";
import type { IWheelSpin } from "@/client/wheel/wheel.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { formatTime } from "@/lib/history";
import { personLabel } from "@/lib/wheel";

interface Props {
  spin: IWheelSpin;
  /** Vừa quay xong (hiệu ứng "Trúng rồi!"), không thì chỉ là lần quay gần nhất */
  fresh: boolean;
  meId: number;
}

/** Kết quả lần quay mới nhất: ý kiến trúng + "Họ tên (biệt danh)" người đưa ý kiến */
export function WinnerCard({ spin, fresh, meId }: Props) {
  const owner = spin.entry.user;
  const spinner = spin.spunBy.id === meId ? "Bạn" : spin.spunBy.displayName;
  return (
    <Card
      key={spin.id}
      bg="brand.0"
      className={fresh ? "tc-pop" : undefined}
      style={{ borderColor: "var(--mantine-color-brand-2)" }}
      aria-live="polite"
    >
      <Group wrap="nowrap" align="flex-start">
        <UserAvatar userId={owner.id} name={owner.displayName} size={48} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Text size="sm" c="dimmed">
            {fresh ? "Trúng rồi!" : "Kết quả gần nhất"} · Lần {spin.number}
          </Text>
          <Text fw={800} size="xl" c="brand.9" style={{ overflowWrap: "anywhere" }}>
            {spin.entry.text}
          </Text>
          <Text size="sm">
            Ý kiến của{" "}
            <Text span fw={700}>
              {personLabel(owner)}
            </Text>
          </Text>
          <Text size="xs" c="dimmed" mt={2}>
            {spinner} quay lúc {formatTime(spin.createdAt)} · {spin.entryCount} ý kiến trên vòng
          </Text>
        </div>
      </Group>
    </Card>
  );
}
