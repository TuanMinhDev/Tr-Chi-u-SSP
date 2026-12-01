"use client";

import { ActionIcon, Button, Chip, Group, Menu, ScrollArea, Skeleton, Stack, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconCards, IconDots, IconHistory, IconPlayerStop } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";
import { useGetMe } from "@/client/auth/auth.api";
import { useEndDraw, useGetDraw } from "@/client/draw/draw.api";
import { useGetRooms } from "@/client/rooms/rooms.api";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import classes from "./Draw.module.css";
import { DrawHistoryBody } from "./DrawHistoryScreen";
import { DrawIdle } from "./DrawIdle";
import { DrawTable } from "./DrawTable";
import { useDrawClock } from "./useDrawClock";

/** Tab Bốc bài: bàn bốc thăm của phòng bốc thăm mình đang ở (admin chọn phòng) */
export function DrawScreen({ roomParam }: { roomParam: number | null }) {
  const me = useGetMe().data;
  const rooms = useGetRooms();
  const [picked, setPicked] = useState<number | null>(roomParam);

  return (
    <QueryState query={rooms} loader={<Skeleton height={480} radius="xl" />}>
      {(list) => {
        const drawRooms = list.filter((r) => r.kind === "DRAW");
        if (drawRooms.length === 0) {
          return (
            <Stack gap="md">
              <PageHeader title="Bốc bài" />
              <EmptyState
                icon={<IconCards size={28} />}
                title="Bạn chưa ở phòng bốc thăm nào"
                description="Nhập mã phòng bốc thăm bạn được gửi, hoặc tự tạo phòng ở tab Nhóm."
                action={<Button component={Link} href="/rooms">Tới tab Nhóm</Button>}
              />
            </Stack>
          );
        }
        const room = drawRooms.find((r) => r.id === picked) ?? drawRooms[0];
        return (
          <Stack gap="sm">
            {drawRooms.length > 1 && (
              <ScrollArea type="never" scrollbars="x">
                <Chip.Group value={String(room.id)} onChange={(v) => setPicked(Number(v))}>
                  <Group gap={6} wrap="nowrap" py={2}>
                    {drawRooms.map((r) => (
                      <Chip key={r.id} value={String(r.id)} size="sm">
                        {r.name}
                      </Chip>
                    ))}
                  </Group>
                </Chip.Group>
              </ScrollArea>
            )}
            {me && <DrawRoomView key={room.id} roomId={room.id} meId={me.id} isOwner={room.isOwner} />}
          </Stack>
        );
      }}
    </QueryState>
  );
}

function DrawRoomView({ roomId, meId, isOwner }: { roomId: number; meId: number; isOwner: boolean }) {
  const draw = useGetDraw(roomId);
  const end = useEndDraw();
  const clock = useDrawClock(draw.data);
  const s = draw.data;
  const game = s?.game;
  const subtitle = game?.active ? `Lượt ${game.drawn + 1} · còn ${game.remaining} lá` : s ? `Bộ bài ${s.cardCount} lá` : "";
  // Máy tính rộng: lịch sử bốc luôn hiện ở cột phải (điện thoại xem ở nút Lịch sử)
  const wide = useMediaQuery("(min-width: 75em)") ?? false;

  return (
    <div className={classes.roomGrid} data-wide={wide || undefined}>
      <Stack gap="md" style={{ minWidth: 0 }}>
        <PageHeader
          title={s?.room.name ?? "Bốc bài"}
          subtitle={subtitle}
          actions={
            <>
              {/* Máy tính rộng đã có lịch sử ở cột phải */}
              {!wide && (
                <Button component={Link} href={`/draw/history?room=${roomId}`} variant="light" size="sm" radius="xl" leftSection={<IconHistory size={18} />}>
                  Lịch sử
                </Button>
              )}
              {s && (s.room.canAdd || s.canEnd) && (
                <Menu position="bottom-end" shadow="md" radius="md">
                  <Menu.Target>
                    <ActionIcon variant="subtle" color="dark" size="lg" radius="xl" aria-label="Thêm thao tác">
                      <IconDots size={20} />
                    </ActionIcon>
                  </Menu.Target>
                  <Menu.Dropdown>
                    {s.room.canAdd && (
                      <Menu.Item component={Link} href={`/draw/deck?room=${roomId}`} leftSection={<IconCards size={16} />}>
                        Bộ bài · thêm lá
                      </Menu.Item>
                    )}
                    {s.canEnd && (
                      <Menu.Item
                        color="red"
                        leftSection={<IconPlayerStop size={16} />}
                        onClick={() => window.confirm("Kết thúc ván này? Lịch sử bốc vẫn được giữ.") && end.mutate(roomId)}
                      >
                        Kết thúc ván
                      </Menu.Item>
                    )}
                  </Menu.Dropdown>
                </Menu>
              )}
            </>
          }
        />
        <QueryState query={draw} loader={<Skeleton height={440} radius="xl" />}>
          {(state) =>
            state.game?.active ? (
              <DrawTable state={state} game={state.game} meId={meId} revealing={clock.revealing} waitLeft={clock.waitLeft} />
            ) : (
              <DrawIdle state={state} meId={meId} isOwner={isOwner} />
            )
          }
        </QueryState>
      </Stack>
      {wide && (
        <aside className={classes.sidePanel} aria-label="Lịch sử bốc">
          <Group justify="space-between" mb="sm">
            <Text fw={800} fz={15.5}>
              Lịch sử bốc
            </Text>
            <Button component={Link} href={`/draw/history?room=${roomId}`} variant="subtle" size="compact-sm">
              Xem các ván cũ
            </Button>
          </Group>
          <DrawHistoryBody roomId={roomId} compact />
        </aside>
      )}
    </div>
  );
}
