"use client";

import { Badge, Button, Group, Stack, Text } from "@mantine/core";
import { IconArrowsShuffle } from "@tabler/icons-react";
import { usePickCard, useShuffleDeck } from "@/client/draw/draw.api";
import type { IDrawGame, IDrawState } from "@/client/draw/draw.type";
import { cardAuthor, DrawDeck, type Reveal } from "./DrawDeck";
import { DrawRing } from "./DrawRing";

interface Props {
  state: IDrawState;
  game: IDrawGame;
  meId: number;
  revealing: boolean;
  waitLeft: number;
}

/** "còn 2 lượt nữa tới bạn" / "bạn bốc sau Lan" / "" (không có trong ván) */
function myQueue(game: IDrawGame, meId: number): string {
  const n = game.order.length;
  const me = game.order.findIndex((p) => p.id === meId);
  const turn = game.order.findIndex((p) => p.id === game.turnUserId);
  if (me < 0 || turn < 0) return "bạn đang xem";
  const k = (me - turn + n) % n;
  if (k === 1) return `bạn bốc sau ${game.order[turn].displayName}`;
  return `còn ${k} lượt nữa tới bạn`;
}

/** Bàn đang chơi: xấp bài to (chạm để bốc khi tới lượt), nút Xáo bài, lá vừa bốc lật ra cho cả bàn */
export function DrawTable({ state, game, meId, revealing, waitLeft }: Props) {
  const roomId = state.room.id;
  const pick = usePickCard();
  const shuffle = useShuffleDeck();
  const turnName = game.order.find((p) => p.id === game.turnUserId)?.displayName ?? "?";
  const last = game.lastPick;
  const reveal: Reveal | null =
    revealing && last
      ? { who: last.user.id === meId ? "Bạn bốc được" : `${last.user.displayName} bốc được`, content: last.content, turn: last.turn, author: cardAuthor(last, meId) }
      : null;
  const busy = pick.isPending || shuffle.isPending;
  const canAct = state.myTurn && waitLeft === 0 && !revealing && !busy;

  let tag: { text: string; color: string };
  if (revealing && last && game.turnUserId !== last.user.id) {
    tag = { text: `Đã tự chuyển lượt cho ${game.turnUserId === meId ? "bạn" : turnName}`, color: "blue" };
  } else if (state.myTurn) tag = { text: "Tới lượt bạn", color: "teal" };
  else tag = { text: `Tới lượt ${turnName}`, color: "yellow" };

  let hint: string;
  if (state.myTurn) {
    hint = waitLeft > 0 || revealing ? `Chờ ${Math.max(1, Math.ceil(waitLeft / 1000))} giây để cả bàn xem lá vừa bốc` : "Chạm vào lá bài để bốc";
  } else hint = `Đang chờ ${turnName} bốc… · ${myQueue(game, meId)}`;

  return (
    // overflow-x: clip — lá văng ra lúc xáo bài không làm trang rộng ra (điện thoại sẽ co cả trang, thanh tab nhảy)
    <Stack gap="lg" align="center" style={{ overflowX: "clip" }}>
      <Stack gap={10} align="center" w="100%">
        <Badge color={tag.color} variant="light" size="lg" radius="xl" tt="none">
          {tag.text}
        </Badge>
        <DrawRing order={game.order} turnUserId={game.turnUserId} meId={meId} />
      </Stack>

      <div style={{ padding: "18px 0 26px" }}>
        <DrawDeck
          mode={canAct ? "tap" : "wait"}
          shuffleCount={game.shuffleCount}
          reveal={reveal}
          onTap={() => pick.mutate(roomId)}
          label={canAct ? "Chạm để bốc một lá" : hint}
        />
      </div>

      <Stack gap={8} align="center">
        <Button
          variant="light"
          size="md"
          radius="xl"
          leftSection={<IconArrowsShuffle size={20} />}
          disabled={!canAct}
          loading={shuffle.isPending}
          onClick={() => shuffle.mutate(roomId)}
        >
          Xáo bài
        </Button>
        <Text size="sm" c="dimmed" ta="center" aria-live="polite">
          {hint}
        </Text>
        <Group gap={6}>
          <Text size="xs" c="dimmed">
            Đã bốc {game.drawn}/{game.total} lá · còn {game.remaining} lá
          </Text>
        </Group>
      </Stack>
    </Stack>
  );
}
