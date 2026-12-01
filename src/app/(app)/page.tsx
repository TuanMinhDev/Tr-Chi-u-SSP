"use client";

import { Stack, Text } from "@mantine/core";
import { IconSparkles } from "@tabler/icons-react";
import { useGetMe } from "@/client/auth/auth.api";
import { useGetDraw, useGetDrawHistory } from "@/client/draw/draw.api";
import { useGetPaymentSummary } from "@/client/payments/payments.api";
import { useGetRooms } from "@/client/rooms/rooms.api";
import { BalanceHero } from "@/components/home/BalanceHero";
import classes from "@/components/home/Home.module.css";
import { DrawHero, DrawTurnStrip, RecentPicks } from "@/components/home/HomeDraw";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeStart } from "@/components/home/HomeStart";
import { HomeTiles } from "@/components/home/HomeTiles";
import { RecentActivity } from "@/components/home/RecentActivity";
import { RefundsToGet, RefundsToSend } from "@/components/home/RefundLists";
import { todoCount, TodoList } from "@/components/home/TodoList";
import { CardSkeleton, QueryState } from "@/components/QueryState";
import { Section } from "@/components/Section";

/**
 * Trang chủ theo phòng mình ở (người dùng chốt 01/12/2026):
 * - chưa có phòng: nhập mã / tự tạo phòng;
 * - có phòng chia tiền: thẻ số dư nâu, ô lối tắt, "Việc cần làm" gom mọi khoản (máy tính: cột phải là hoạt động);
 * - chỉ phòng bốc thăm: thẻ nâu "đang tới lượt ai" + lá vừa bốc, không có phần tiền (trừ khi còn nợ cũ);
 * - ở cả hai: phần tiền + thẻ "tới lượt bốc".
 */
export default function HomePage() {
  const me = useGetMe().data;
  const summary = useGetPaymentSummary();
  const rooms = useGetRooms();
  const isAdmin = me?.role === "ADMIN";
  const noRoom = !isAdmin && rooms.data?.length === 0;
  const billRoom = rooms.data?.find((r) => r.kind === "BILL") ?? null;
  const drawRoom = isAdmin ? null : (rooms.data?.find((r) => r.kind === "DRAW") ?? null);
  const drawOnly = drawRoom !== null && billRoom === null;
  // Trang chủ hỏi bàn bốc thưa hơn trang Bốc bài (5 giây / lần)
  const draw = useGetDraw(drawRoom?.id ?? null, 5000);
  const drawHistory = useGetDrawHistory(drawOnly ? drawRoom.id : null);

  if (!me) return null;

  return (
    <div className={classes.page}>
      <HomeHero me={me} billRoom={billRoom} drawRoom={drawRoom} />

      {noRoom ? (
        <HomeStart />
      ) : (
        <div className={classes.grid}>
          <div className={classes.col}>
            {drawOnly && draw.data && <DrawHero state={draw.data} meId={me.id} />}

            <QueryState query={summary} loader={drawOnly ? <></> : <CardSkeleton count={1} height={120} />}>
              {(data) => {
                const count = todoCount(data.toPay, data.payTo, data.toReceive);
                const hasMoney = count + data.refundsToSend.length + data.refundsToGet.length > 0;
                // Chỉ ở phòng bốc thăm và không còn khoản tiền nào → ẩn phần tiền
                if (drawOnly && !hasMoney) return <HomeTiles billRoom={false} drawRoomId={drawRoom.id} />;
                return (
                  <Stack gap={16}>
                    <BalanceHero summary={data} billsLink={billRoom !== null || isAdmin} />
                    <HomeTiles billRoom={!drawOnly} drawRoomId={drawRoom?.id ?? null} />
                    {draw.data && !drawOnly && (
                      <div className={classes.mobileOnly}>
                        <DrawTurnStrip state={draw.data} meId={me.id} />
                      </div>
                    )}

                    {count > 0 && (
                      <Section title="Việc cần làm" action={`${count} việc`}>
                        <TodoList toPay={data.toPay} payTo={data.payTo} toReceive={data.toReceive} />
                      </Section>
                    )}

                    {data.refundsToSend.length > 0 && (
                      <Section title="Cần hoàn lại (người khác trả thừa)">
                        <RefundsToSend items={data.refundsToSend} />
                      </Section>
                    )}

                    {data.refundsToGet.length > 0 && (
                      <Section title="Được hoàn lại">
                        <RefundsToGet items={data.refundsToGet} />
                      </Section>
                    )}

                    {!hasMoney && (
                      <Text size="sm" c="dimmed" ta="center">
                        <IconSparkles size={14} style={{ verticalAlign: -2 }} /> Không ai nợ ai — sạch sẽ!
                      </Text>
                    )}
                  </Stack>
                );
              }}
            </QueryState>

            {drawOnly && drawHistory.data && <RecentPicks history={drawHistory.data} meId={me.id} offline={drawHistory.isError} />}
          </div>

          {!drawOnly && (
            <aside className={classes.aside}>
              {draw.data && <DrawTurnStrip state={draw.data} meId={me.id} tall />}
              <RecentActivity meId={me.id} />
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
