"use client";

import { Alert, Button, Card, Group, Stack, Text } from "@mantine/core";
import { IconAlertCircle, IconRefresh } from "@tabler/icons-react";
import { useSpinWheel, useGetWheel } from "@/client/wheel/wheel.api";
import { Confetti } from "@/components/Confetti";
import { CardSkeleton } from "@/components/QueryState";
import { SpinHistory } from "./SpinHistory";
import { SpinWheel } from "./SpinWheel";
import { useSpinReplay } from "./useSpinReplay";
import { WheelEntries } from "./WheelEntries";
import { WinnerCard } from "./WinnerCard";

interface Props {
  roomId: number;
  meId: number;
  isAdmin: boolean;
}

/** Chấm xanh "Trực tiếp" — mất kết nối thì báo đỏ (vẫn tự thử lại) */
function LiveStatus({ offline, people }: { offline: boolean; people: number }) {
  return (
    <Group gap={6} wrap="nowrap">
      <span
        aria-hidden
        style={{
          width: 8,
          height: 8,
          borderRadius: 99,
          flex: "none",
          background: offline ? "var(--mantine-color-red-6)" : "var(--mantine-color-teal-6)",
          animation: offline ? undefined : "tc-blink 1.6s ease-in-out infinite",
        }}
      />
      <Text size="xs" c={offline ? "red.7" : "dimmed"}>
        {offline ? "Mất kết nối, đang thử lại…" : people > 0 ? `Trực tiếp · ${people} người góp ý` : "Trực tiếp"}
      </Text>
    </Group>
  );
}

/** Vòng quay chung của một phòng: ý kiến của mọi người + nút quay + kết quả + lịch sử */
export function RoomWheel({ roomId, meId, isAdmin }: Props) {
  const query = useGetWheel(roomId);
  const replay = useSpinReplay(query.data);
  const spin = useSpinWheel();

  if (query.isPending) return <CardSkeleton count={2} height={220} />;
  // Đã có dữ liệu mà lần hỏi sau lỗi thì vẫn hiện vòng quay (kèm báo mất kết nối), chỉ báo lỗi khi chưa tải được lần nào
  if (!query.data) {
    return (
      <Alert color="red" radius="lg" icon={<IconAlertCircle />} title="Không tải được vòng quay">
        {query.error?.message}
        <Button mt="sm" size="xs" variant="white" color="red" onClick={() => query.refetch()}>
          Thử lại
        </Button>
      </Alert>
    );
  }

  const wheel = query.data;
  const latest = replay.spins.at(-1) ?? null;
  const people = new Set(wheel.entries.map((e) => e.user.id)).size;
  const spinnerName = replay.spinner ? (replay.spinner.id === meId ? "Bạn" : replay.spinner.displayName) : "";
  const slices = replay.entries.map((e) => ({ label: e.text, sub: `(${e.user.displayName})` }));

  return (
    <Stack gap="md">
      <Card>
        <Stack gap="md" align="center">
          <Group justify="space-between" w="100%" wrap="nowrap">
            <Text fw={700}>{wheel.round ? "Vòng hôm nay" : "Vòng mới"}</Text>
            <LiveStatus offline={query.isError} people={people} />
          </Group>
          <SpinWheel slices={slices} rotation={replay.rotation} spinning={replay.spinning} onSpinEnd={replay.onSpinEnd} />
          <Button
            size="lg"
            fullWidth
            leftSection={<IconRefresh size={20} />}
            onClick={() => spin.mutate(roomId)}
            loading={spin.isPending}
            disabled={replay.spinning || wheel.entries.length < 2 || wheel.archived}
          >
            {replay.spinning ? `${spinnerName} đang quay…` : "Quay"}
          </Button>
          {wheel.entries.length < 2 && !replay.spinning && (
            <Text size="sm" c="dimmed">
              Cần ít nhất 2 ý kiến để quay
            </Text>
          )}
        </Stack>
      </Card>

      {latest && !replay.spinning && <WinnerCard spin={latest} fresh={replay.celebrate === latest.id} meId={meId} />}
      {replay.celebrate !== null && <Confetti key={replay.celebrate} active />}

      <WheelEntries wheel={wheel} meId={meId} isAdmin={isAdmin} spinning={replay.spinning} />
      <SpinHistory spins={replay.spins} previous={wheel.previous} meId={meId} />
    </Stack>
  );
}
