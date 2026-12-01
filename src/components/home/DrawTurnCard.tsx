"use client";

import { Button, Card, Group, Stack, Text } from "@mantine/core";
import { IconCards, IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";
import type { IDrawState } from "@/client/draw/draw.type";
import type { IDrawHistory } from "@/client/draw/draw.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { formatTime } from "@/lib/history";

/**
 * Trang chủ: tình hình phòng bốc thăm. Tới lượt mình → thẻ nâu "Tới lượt bạn · Bốc ngay";
 * người khác đang bốc → dòng nhỏ; chưa có ván → nhắc vào bắt đầu. Kèm vài lá vừa bốc (nếu có).
 */
export function DrawTurnCard({ state, history, meId }: { state: IDrawState; history?: IDrawHistory; meId: number }) {
  const href = `/draw?room=${state.room.id}`;
  const game = state.game;
  const recent = (history?.picks ?? []).slice(0, 3);
  const turnName = game?.order.find((p) => p.id === game.turnUserId)?.displayName;

  return (
    <Stack gap="sm">
      {game?.active && state.myTurn ? (
        <Card
          component={Link}
          href={href}
          className="tc-press"
          style={{ background: "linear-gradient(135deg, #7b3a0f, #b0561b 65%, #d27a3c)", color: "#fff", border: 0, textDecoration: "none" }}
        >
          <Group wrap="nowrap">
            <div style={{ flex: 1, minWidth: 0 }}>
              <Text size="xs" c="brand.1" lineClamp={1}>
                {state.room.name} · lượt {game.drawn + 1}
              </Text>
              <Text fw={800} fz={22} lh={1.2}>
                Tới lượt bạn
              </Text>
              <Text size="xs" c="brand.1">
                Còn {game.remaining} lá
              </Text>
            </div>
            <Button component="span" variant="white" color="brand" radius="xl">
              Bốc ngay
            </Button>
          </Group>
        </Card>
      ) : (
        <Card component={Link} href={href} className="tc-press" padding="sm" style={{ textDecoration: "none" }}>
          <Group wrap="nowrap" gap="sm">
            <IconCards size={22} color="var(--mantine-color-brand-7)" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <Text fw={700} lineClamp={1}>
                {state.room.name}
              </Text>
              <Text size="sm" c="dimmed" lineClamp={1}>
                {game?.active ? `Đang tới lượt ${turnName ?? "?"} · còn ${game.remaining} lá` : state.room.approved ? `Chưa có ván nào · bộ bài ${state.cardCount} lá` : state.room.feeClaimed ? "Đã mời trà sữa, chờ admin mở phòng" : "Mời app một ly trà sữa để mở phòng"}
              </Text>
            </div>
            <IconChevronRight size={18} color="var(--mantine-color-gray-5)" />
          </Group>
        </Card>
      )}

      {recent.length > 0 && (
        <Card padding="xs" px="sm">
          <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb={4}>
            Vừa bốc
          </Text>
          {recent.map((p) => (
            <Group key={p.turn} gap="sm" wrap="nowrap" py={6}>
              <UserAvatar userId={p.user.id} look={p.user.avatar} name={p.user.displayName} size={30} />
              <Text size="sm" style={{ flex: 1, minWidth: 0 }} lineClamp={2}>
                <b>{p.user.id === meId ? "Bạn" : p.user.displayName}:</b> {p.content}
              </Text>
              <Text size="xs" c="dimmed">
                {formatTime(p.createdAt)}
              </Text>
            </Group>
          ))}
        </Card>
      )}
    </Stack>
  );
}
