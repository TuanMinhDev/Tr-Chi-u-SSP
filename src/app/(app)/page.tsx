"use client";

import { Box, Card, Group, Stack, Text } from "@mantine/core";
import { IconChevronRight, IconReceipt, IconSparkles } from "@tabler/icons-react";
import Link from "next/link";
import { useGetMe } from "@/client/auth/auth.api";
import { useGetDraw, useGetDrawHistory } from "@/client/draw/draw.api";
import { useGetPaymentSummary } from "@/client/payments/payments.api";
import { useGetRooms } from "@/client/rooms/rooms.api";
import { BalanceHero } from "@/components/home/BalanceHero";
import { DrawTurnCard } from "@/components/home/DrawTurnCard";
import { HomeHero } from "@/components/home/HomeHero";
import { RefundsToGet, RefundsToSend } from "@/components/home/RefundLists";
import { ToPayList } from "@/components/home/ToPayList";
import { ToReceiveList } from "@/components/home/ToReceiveList";
import { CardSkeleton, QueryState } from "@/components/QueryState";
import { JoinRoomCard } from "@/components/room/JoinRoomCard";
import { Section } from "@/components/Section";
import { formatVnd, sum } from "@/lib/money";

/** Tổng tiền của cả mục, hiện bên phải tiêu đề */
function SectionTotal({ value, color }: { value: number; color: string }) {
  return (
    <Text size="sm" c="dimmed">
      Tổng{" "}
      <Text span fw={800} c={color} className="tabular-nums">
        {formatVnd(value)}
      </Text>
    </Text>
  );
}

export default function HomePage() {
  const me = useGetMe().data;
  const summary = useGetPaymentSummary();
  const rooms = useGetRooms();
  const isAdmin = me?.role === "ADMIN";
  // Người mới chưa vào phòng nào (không có mã lúc đăng ký): chờ admin thêm hoặc nhập mã ở đây
  const noRoom = !isAdmin && rooms.data?.length === 0;
  const billRoom = rooms.data?.find((r) => r.kind === "BILL") ?? null;
  const drawRoom = isAdmin ? null : (rooms.data?.find((r) => r.kind === "DRAW") ?? null);
  // Trang chủ hỏi bàn bốc thưa hơn trang Bốc bài (5 giây / lần)
  const draw = useGetDraw(drawRoom?.id ?? null, 5000);
  const drawHistory = useGetDrawHistory(drawRoom && !billRoom ? drawRoom.id : null);
  // Chỉ ở phòng bốc thăm và không còn khoản tiền nào thì ẩn phần tiền
  const showMoney = isAdmin || billRoom !== null || !drawRoom;

  return (
    <Stack gap="lg">
      {me && <HomeHero me={me} billRoom={billRoom} drawRoom={drawRoom} turnUserId={draw.data?.game?.turnUserId ?? null} />}

      {noRoom && <JoinRoomCard />}

      {draw.data && me && <DrawTurnCard state={draw.data} history={drawHistory.data} meId={me.id} />}

      <QueryState query={summary} loader={<CardSkeleton count={1} height={120} />}>
        {(data) => {
          const hasMoney = data.toPay.length + data.toReceive.length + data.refundsToSend.length + data.refundsToGet.length > 0;
          if (!showMoney && !hasMoney) return null;
          return (
          <Stack gap="lg">
            <BalanceHero summary={data} />

            {/* Ở cả hai loại phòng: thanh tab dưới không có Hoá đơn → lối vào ở đây (máy tính đã có ở menu trên) */}
            {billRoom && drawRoom && (
              <Box hiddenFrom="sm">
                <Card component={Link} href="/bills" padding="sm" className="tc-press" style={{ textDecoration: "none" }}>
                  <Group wrap="nowrap" gap="sm">
                    <IconReceipt size={20} color="var(--mantine-color-brand-7)" />
                    <Text fw={700} style={{ flex: 1 }}>
                      Hoá đơn & thống kê
                    </Text>
                    <IconChevronRight size={18} color="var(--mantine-color-gray-5)" />
                  </Group>
                </Card>
              </Box>
            )}

            {data.toPay.length > 0 && (
              <Section title="Bạn cần trả" action={<SectionTotal value={sum(data.toPay.map((i) => i.amount))} color="red.7" />}>
                <ToPayList items={data.toPay} payTo={data.payTo} />
              </Section>
            )}

            {data.toReceive.length > 0 && (
              <Section
                title="Chờ người khác trả bạn"
                action={<SectionTotal value={sum(data.toReceive.map((i) => i.amount))} color="teal.8" />}
              >
                <ToReceiveList items={data.toReceive} />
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
    </Stack>
  );
}
