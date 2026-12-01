"use client";

import { Card, Group, SegmentedControl, Select, Skeleton, Stack, Text } from "@mantine/core";
import { IconCards } from "@tabler/icons-react";
import { useState } from "react";
import { useGetMe } from "@/client/auth/auth.api";
import { useGetDrawHistory } from "@/client/draw/draw.api";
import type { IDrawPick } from "@/client/draw/draw.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { LiveDot } from "@/components/LiveDot";
import { QueryState } from "@/components/QueryState";
import { formatDateTime } from "@/lib/date";
import { formatTime } from "@/lib/history";
import classes from "./Draw.module.css";

function MiniCard({ pick }: { pick: IDrawPick }) {
  return (
    <div className={classes.mini}>
      <Text size="10px" fw={800} c="brand.7" tt="uppercase">
        Lượt {pick.turn} · {formatTime(pick.createdAt)}
      </Text>
      <Text size="sm" fw={700} lh={1.3}>
        {pick.content}
      </Text>
    </div>
  );
}

/** Trang Lịch sử bốc: ai bốc được lá nào — theo người hoặc theo lượt. Ai trong phòng cũng xem được, cập nhật trực tiếp */
export function DrawHistoryScreen({ roomId }: { roomId: number }) {
  const [gameId, setGameId] = useState<number | undefined>(undefined);
  const history = useGetDrawHistory(roomId, gameId);
  const h = history.data;

  return (
    <Stack gap="md">
      <PageHeader
        title="Lịch sử bốc"
        subtitle={h?.game ? `${h.room.name} · ${h.game.drawn}/${h.game.total} lá đã bốc` : h?.room.name}
        backHref={`/draw?room=${roomId}`}
        actions={<LiveDot offline={history.isError} />}
      />
      <DrawHistoryBody roomId={roomId} gameId={gameId} onGame={setGameId} />
    </Stack>
  );
}

/**
 * Thân lịch sử bốc (Theo người / Theo lượt) — dùng ở trang Lịch sử bốc và cột phải màn Bốc bài trên máy tính.
 * `compact`: cột hẹp bên phải — không có ô chọn ván cũ (xem ở trang Lịch sử).
 */
export function DrawHistoryBody({
  roomId,
  gameId,
  onGame,
  compact = false,
}: {
  roomId: number;
  gameId?: number;
  onGame?: (id: number) => void;
  compact?: boolean;
}) {
  const meId = useGetMe().data?.id ?? 0;
  const [view, setView] = useState<"person" | "turn">("person");
  const history = useGetDrawHistory(roomId, gameId);

  return (
      <QueryState query={history} loader={<Skeleton height={360} radius="lg" />}>
        {(data) =>
          !data.game ? (
            <EmptyState icon={<IconCards size={28} />} title="Chưa có ai bốc" description="Bắt đầu ván ở tab Bốc bài, lá nào được bốc sẽ hiện ở đây." />
          ) : (
            <Stack gap="md">
              <Group gap="sm" wrap="nowrap">
                <SegmentedControl
                  style={{ flex: 1 }}
                  data={[
                    { value: "person", label: "Theo người" },
                    { value: "turn", label: "Theo lượt" },
                  ]}
                  value={view}
                  onChange={(v) => setView(v as "person" | "turn")}
                />
                {!compact && onGame && data.games.length > 1 && (
                  <Select
                    w={150}
                    aria-label="Chọn ván"
                    allowDeselect={false}
                    value={String(data.game.id)}
                    onChange={(v) => v && onGame(Number(v))}
                    data={data.games.map((g, i) => ({
                      value: String(g.id),
                      label: `${i === 0 ? "Ván mới nhất" : `Ván ${formatDateTime(g.startedAt)}`}`,
                    }))}
                  />
                )}
              </Group>

              {view === "person" ? (
                <Stack gap="lg">
                  {data.byPerson.map(({ user, picks }) => (
                    <Stack key={user.id} gap={8}>
                      <Group gap="sm" wrap="nowrap">
                        <UserAvatar userId={user.id} look={user.avatar} name={user.displayName} size={34} />
                        <Text fw={700} style={{ flex: 1 }}>
                          {user.id === meId ? `${user.displayName} (bạn)` : user.displayName}
                        </Text>
                        <Text size="sm" c="dimmed">
                          {picks.length} lá
                        </Text>
                      </Group>
                      {picks.length === 0 ? (
                        <Text size="sm" c="dimmed">
                          Chưa bốc lá nào
                        </Text>
                      ) : (
                        <Group gap={8} wrap="wrap">
                          {picks.map((p) => (
                            <MiniCard key={p.turn} pick={p} />
                          ))}
                        </Group>
                      )}
                    </Stack>
                  ))}
                </Stack>
              ) : (
                <Card p={0}>
                  {data.picks.map((p, i) => (
                    <Group key={p.turn} gap="sm" wrap="nowrap" px="md" py="sm" style={{ borderTop: i ? "1px solid var(--app-border)" : undefined }}>
                      <UserAvatar userId={p.user.id} look={p.user.avatar} name={p.user.displayName} size={34} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Text size="sm" fw={700}>
                          {p.user.id === meId ? "Bạn" : p.user.displayName} · lượt {p.turn}
                        </Text>
                        <Text size="sm">{p.content}</Text>
                      </div>
                      <Text size="xs" c="dimmed" style={{ flexShrink: 0 }}>
                        {formatTime(p.createdAt)}
                      </Text>
                    </Group>
                  ))}
                </Card>
              )}
            </Stack>
          )
        }
      </QueryState>
  );
}
