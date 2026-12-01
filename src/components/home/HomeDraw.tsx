"use client";

import { Button, Text } from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";
import type { IDrawHistory, IDrawState } from "@/client/draw/draw.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { myQueue } from "@/components/draw/queue";
import { LiveDot } from "@/components/LiveDot";
import { Section } from "@/components/Section";
import { formatTime } from "@/lib/history";
import classes from "./Home.module.css";

/** Chữ chính của phòng bốc thăm: tới lượt ai / chưa có ván / chờ mở phòng */
function turnText(state: IDrawState, meId: number) {
  const game = state.game;
  if (game?.active) {
    const turnName = game.order.find((p) => p.id === game.turnUserId)?.displayName ?? "?";
    return {
      small: `${state.room.name} · lượt ${game.drawn + 1} · còn ${game.remaining} lá`,
      title: state.myTurn ? "Tới lượt bạn bốc" : `Đang tới lượt ${turnName}`,
      hint: state.myTurn ? "Chạm vào lá bài để bốc" : myQueue(game, meId),
    };
  }
  return {
    small: state.room.name,
    title: state.room.approved ? "Chưa có ván nào" : state.room.feeClaimed ? "Chờ admin mở phòng" : "Phòng chưa mở",
    hint: state.room.approved ? `Bộ bài ${state.cardCount} lá` : state.room.feeClaimed ? "Đã mời trà sữa, admin sẽ mở sớm" : "Mời app một ly trà sữa để mở phòng",
  };
}

/** Ở cả hai loại phòng: thẻ "tới lượt bốc" — một hàng trên điện thoại, thẻ cao ở cột phải máy tính */
export function DrawTurnStrip({ state, meId, tall = false }: { state: IDrawState; meId: number; tall?: boolean }) {
  const t = turnText(state, meId);
  const myTurn = state.game?.active && state.myTurn;
  return (
    <Link href={`/draw?room=${state.room.id}`} className={`${classes.turn} tc-press`} data-tall={tall || undefined}>
      <div className={classes.mini} aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Text className={classes.turnSmall} lineClamp={1}>
          {t.small}
        </Text>
        <div className={classes.turnTitle}>{t.title}</div>
        {tall && (
          <Text size="xs" c="dimmed" mt={2}>
            {t.hint}
          </Text>
        )}
      </div>
      <Button component="span" size={tall ? "sm" : "compact-sm"} radius="xl" variant={myTurn ? "filled" : "light"} px={14} mt={tall ? 6 : 0}>
        {myTurn ? "Bốc ngay" : "Vào bàn"}
      </Button>
    </Link>
  );
}

/** Chỉ ở phòng bốc thăm (không có việc tiền): thẻ nâu đầu Trang chủ — đang tới lượt ai, vòng người chơi, vào bàn bốc */
export function DrawHero({ state, meId }: { state: IDrawState; meId: number }) {
  const t = turnText(state, meId);
  const game = state.game?.active ? state.game : null;
  return (
    <section className={classes.drawHero} aria-label="Bàn bốc thăm">
      <Text size="xs" c="#ffe3cc" lineClamp={1}>
        {t.small}
      </Text>
      <div className={classes.heroTitle}>{t.title}</div>
      {game && (
        <div className={classes.ring} aria-label="Thứ tự lượt">
          {game.order.map((p) => {
            const on = p.id === game.turnUserId;
            return (
              <span key={p.id} className={on ? classes.ringOn : undefined} title={p.displayName}>
                <UserAvatar userId={p.id} look={p.avatar} name={p.displayName} size={on ? 38 : 30} />
              </span>
            );
          })}
        </div>
      )}
      <Text size="xs" c="#ffe3cc">
        {t.hint}
      </Text>
      <Link href={`/draw?room=${state.room.id}`} className={classes.balLink}>
        {game && state.myTurn ? "Bốc ngay" : "Vào bàn bốc"} <IconChevronRight size={15} />
      </Link>
    </section>
  );
}

/** "Vừa bốc": vài lá mới nhất của phòng bốc thăm, cập nhật trực tiếp */
export function RecentPicks({ history, meId, offline }: { history: IDrawHistory; meId: number; offline: boolean }) {
  const picks = history.picks.slice(0, 5);
  if (picks.length === 0) return null;
  return (
    <Section title="Vừa bốc" action={<LiveDot offline={offline} />}>
      <div className="tc-list tc-stagger">
        {picks.map((p) => (
          <div key={p.turn} className="tc-row">
            <UserAvatar userId={p.user.id} look={p.user.avatar} name={p.user.displayName} size={34} />
            <div className="tc-row-text">
              <b>{p.user.id === meId ? "Bạn" : p.user.displayName}</b>
              <Text size="sm" lh={1.35}>
                {p.content}
              </Text>
            </div>
            <span className={classes.time}>{formatTime(p.createdAt)}</span>
          </div>
        ))}
      </div>
    </Section>
  );
}
