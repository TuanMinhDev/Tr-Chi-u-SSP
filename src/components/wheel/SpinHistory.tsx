"use client";

import { Badge, Card, Divider, Group, Stack, Text } from "@mantine/core";
import { IconHistory } from "@tabler/icons-react";
import { Fragment } from "react";
import type { IWheelRound, IWheelSpin } from "@/client/wheel/wheel.type";
import { dayHeading, formatTime, vnDayKey } from "@/lib/history";
import { personLabel } from "@/lib/wheel";

interface Props {
  /** Các lần quay của vòng đang dùng (đã lộ kết quả), lần 1 → lần mới nhất */
  spins: IWheelSpin[];
  previous: IWheelRound[];
  meId: number;
}

const spinnerName = (spin: IWheelSpin, meId: number) => (spin.spunBy.id === meId ? "Bạn" : spin.spunBy.displayName);

/** Một lần quay: "Lần 2 · 14:32 — Trà đào cam sả — của Hồ Tuấn Minh (Minh) · Hùng quay" */
function SpinRow({ spin, meId }: { spin: IWheelSpin; meId: number }) {
  return (
    <Group wrap="nowrap" align="flex-start" gap="sm">
      <Badge variant="light" radius="sm" size="lg" w={64} style={{ flex: "none" }} styles={{ label: { textTransform: "none" } }}>
        Lần {spin.number}
      </Badge>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Group justify="space-between" wrap="nowrap" gap="xs" align="baseline">
          <Text fw={700} style={{ overflowWrap: "anywhere" }}>
            {spin.entry.text}
          </Text>
          <Text size="sm" c="dimmed" className="tabular-nums" style={{ flex: "none" }}>
            {formatTime(spin.createdAt)}
          </Text>
        </Group>
        <Text size="sm" c="dimmed">
          của {personLabel(spin.entry.user)} · {spinnerName(spin, meId)} quay · {spin.entryCount} ý kiến
        </Text>
      </div>
    </Group>
  );
}

/** Tiêu đề một vòng trước: "Hôm qua · 29/11/2026, 14:02" */
function roundTitle(round: IWheelRound): string {
  const h = dayHeading(vnDayKey(round.createdAt), vnDayKey(new Date()));
  return `${h.relative ?? h.weekday} · ${h.date}, ${formatTime(round.createdAt)}`;
}

/** Lịch sử quay: lần 1, lần 2… của vòng hôm nay (mới nhất trên cùng) + vài vòng trước */
export function SpinHistory({ spins, previous, meId }: Props) {
  const latestFirst = [...spins].reverse();
  return (
    <Card>
      <Stack gap="sm">
        <Group gap={6}>
          <IconHistory size={18} color="var(--mantine-color-brand-7)" />
          <Text fw={700}>Lịch sử quay</Text>
          {spins.length > 0 && (
            <Text span c="dimmed" size="sm">
              ({spins.length} lần)
            </Text>
          )}
        </Group>
        {latestFirst.length === 0 ? (
          <Text size="sm" c="dimmed">
            Vòng này chưa quay lần nào.
          </Text>
        ) : (
          latestFirst.map((s, i) => (
            <Fragment key={s.id}>
              {i > 0 && <Divider />}
              <SpinRow spin={s} meId={meId} />
            </Fragment>
          ))
        )}

        {previous.length > 0 && (
          <Stack gap="xs" mt="sm">
            <Text fw={700} size="sm" c="dimmed">
              Các vòng trước
            </Text>
            {previous.map((round) => (
              <Card key={round.id} withBorder={false} bg="gray.0" p="sm" radius="md">
                <Text size="xs" fw={700} c="dimmed" mb={4}>
                  {roundTitle(round)}
                </Text>
                <Stack gap={4}>
                  {[...round.spins].reverse().map((s) => (
                    <Text key={s.id} size="sm">
                      <Text span fw={700}>
                        Lần {s.number}
                      </Text>{" "}
                      <Text span c="dimmed" className="tabular-nums">
                        {formatTime(s.createdAt)}
                      </Text>{" "}
                      · {s.entry.text}{" "}
                      <Text span c="dimmed">
                        — {personLabel(s.entry.user)}
                      </Text>
                    </Text>
                  ))}
                </Stack>
              </Card>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}
