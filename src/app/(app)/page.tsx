"use client";

import { ActionIcon, Anchor, Stack, Text } from "@mantine/core";
import { IconCalendarMonth, IconChartBar, IconHistory, IconReceipt, IconSparkles } from "@tabler/icons-react";
import Link from "next/link";
import { useGetMe } from "@/client/auth/auth.api";
import { useGetBills } from "@/client/bills/bills.api";
import { useGetPaymentSummary } from "@/client/payments/payments.api";
import { useGetRooms } from "@/client/rooms/rooms.api";
import { BillCard } from "@/components/bill/BillCard";
import { EmptyState } from "@/components/EmptyState";
import { BalanceHero } from "@/components/home/BalanceHero";
import { RefundsToGet, RefundsToSend } from "@/components/home/RefundLists";
import { ToPayList } from "@/components/home/ToPayList";
import { ToReceiveList } from "@/components/home/ToReceiveList";
import { WheelCard } from "@/components/home/WheelCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { CardSkeleton, QueryState } from "@/components/QueryState";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { useTagline } from "@/components/home/useTagline";
import { JoinRoomCard } from "@/components/room/JoinRoomCard";
import { Section } from "@/components/Section";
import { formatVnd, sum } from "@/lib/money";

const SHORTCUTS = [
  { href: "/calendar", label: "Lịch uống", icon: IconCalendarMonth },
  { href: "/stats", label: "Thống kê", icon: IconChartBar },
  { href: "/history", label: "Lịch sử", icon: IconHistory },
];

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
  const bills = useGetBills();
  const rooms = useGetRooms();
  // Người mới chưa vào phòng nào (không có mã lúc đăng ký): chờ admin thêm hoặc nhập mã ở đây
  const noRoom = me?.role !== "ADMIN" && rooms.data?.length === 0;
  const tagline = useTagline();

  return (
    <Stack gap="lg">
      <PageHeader
        // Biệt danh dùng nguyên vẹn ("Vân Anh" chứ không cắt còn "Anh")
        title={`Chào ${me?.displayName ?? ""} 👋`}
        subtitle={tagline}
        leading={
          me && (
            <Link href="/profile" aria-label="Mở trang Tôi" style={{ display: "flex", flex: "none" }}>
              <UserAvatar userId={me.id} look={me.avatar} name={me.displayName} size={48} />
            </Link>
          )
        }
        actions={
          // Điện thoại không có tab riêng cho Lịch sử / Lịch / Thống kê → 3 nút tròn ở đây
          SHORTCUTS.map(({ href, label, icon: Icon }) => (
            <ActionIcon key={href} component={Link} href={href} variant="light" size="lg" radius="xl" aria-label={label} hiddenFrom="sm">
              <Icon size={20} />
            </ActionIcon>
          ))
        }
      />

      {noRoom && <JoinRoomCard />}

      <QueryState query={summary} loader={<CardSkeleton count={1} height={120} />}>
        {(data) => (
          <Stack gap="lg">
            <BalanceHero summary={data} />

            <WheelCard />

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

            {data.toPay.length + data.toReceive.length + data.refundsToSend.length + data.refundsToGet.length === 0 && (
              <Text size="sm" c="dimmed" ta="center">
                <IconSparkles size={14} style={{ verticalAlign: -2 }} /> Không ai nợ ai — sạch sẽ!
              </Text>
            )}
          </Stack>
        )}
      </QueryState>

      <Section
        title="Hoá đơn gần đây"
        action={
          <Anchor component={Link} href="/history" size="sm">
            Xem lịch sử
          </Anchor>
        }
      >
        <QueryState query={bills}>
          {(list) =>
            list.length === 0 ? (
              <EmptyState
                icon={<IconReceipt size={28} />}
                title="Chưa có hoá đơn nào"
                description="Uống trà xong, chụp hoá đơn là app tự chia tiền cho cả nhóm."
              />
            ) : (
              <Stack gap="sm" className="tc-stagger">
                {list.slice(0, 8).map((bill) => (
                  <BillCard key={bill.id} bill={bill} />
                ))}
              </Stack>
            )
          }
        </QueryState>
      </Section>
    </Stack>
  );
}
