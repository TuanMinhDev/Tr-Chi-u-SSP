"use client";

import { Button, Card, Group, Stack, Text } from "@mantine/core";
import { IconCards, IconHistory, IconPlayerPlay } from "@tabler/icons-react";
import Link from "next/link";
import { useStartDraw } from "@/client/draw/draw.api";
import type { IDrawState } from "@/client/draw/draw.type";
import { EmptyState } from "@/components/EmptyState";
import { RoomFeeCard } from "@/components/room/RoomFeeCard";
import { cardAuthor, DrawDeck } from "./DrawDeck";

/**
 * Chưa có ván đang chơi: phòng chờ duyệt phí · bộ bài trống · chưa chơi ván nào · ván vừa xong (hiện lá cuối).
 */
export function DrawIdle({ state, meId, isOwner }: { state: IDrawState; meId: number; isOwner: boolean }) {
  const start = useStartDraw();
  const roomId = state.room.id;
  const deckHref = `/draw/deck?room=${roomId}`;

  if (!state.room.approved) {
    return (
      <Stack gap="md">
        <RoomFeeCard roomId={roomId} isOwner={isOwner} kind="DRAW" />
        {state.room.canAdd && (
          <Button component={Link} href={deckHref} variant="light" leftSection={<IconCards size={18} />}>
            Soạn bộ bài trong lúc chờ ({state.cardCount} lá)
          </Button>
        )}
      </Stack>
    );
  }

  if (state.cardCount === 0) {
    return (
      <EmptyState
        icon={<IconCards size={28} />}
        title="Bộ bài chưa có lá nào"
        description="Ai trong phòng cũng thêm lá được: tự gõ hoặc nhờ AI viết."
        action={state.room.canAdd && <Button component={Link} href={deckHref}>Thêm lá bài</Button>}
      />
    );
  }

  const game = state.game;
  const last = game?.lastPick ?? null;
  return (
    <Stack gap="lg" align="center">
      {game && last ? (
        <Text fw={700} ta="center">
          Ván vừa xong · đã bốc {game.drawn}/{game.total} lá
        </Text>
      ) : (
        <Text fw={700} ta="center">
          Chưa có ván nào · bộ bài {state.cardCount} lá
        </Text>
      )}
      <div style={{ padding: "8px 0 18px" }}>
        <DrawDeck
          mode="wait"
          shuffleCount={0}
          reveal={last ? { who: last.user.id === meId ? "Bạn bốc lá cuối" : `${last.user.displayName} bốc lá cuối`, content: last.content, turn: last.turn, author: cardAuthor(last, meId) } : null}
          onTap={() => {}}
          label="Chưa có ván nào đang chơi"
        />
      </div>
      <Card w="100%" maw={420}>
        <Stack gap="sm">
          <Text size="sm" c="dimmed">
            Bấm bắt đầu: bộ bài được trộn, bạn bốc trước rồi tới mọi người theo thứ tự vào phòng ({state.members.length} người).
          </Text>
          <Group grow>
            {game && (
              <Button component={Link} href={`/draw/history?room=${roomId}`} variant="default" leftSection={<IconHistory size={18} />}>
                Lịch sử
              </Button>
            )}
            <Button
              leftSection={<IconPlayerPlay size={18} />}
              disabled={!state.canStart}
              loading={start.isPending}
              onClick={() => start.mutate(roomId)}
            >
              {game ? "Ván mới" : "Bắt đầu"}
            </Button>
          </Group>
        </Stack>
      </Card>
    </Stack>
  );
}
