"use client";

import { Button, Stack } from "@mantine/core";
import { IconCup, IconHistory } from "@tabler/icons-react";
import Link from "next/link";
import { useGetDrinkDay } from "@/client/history/history.api";
import { historyHref } from "@/components/history/HistoryScreen";
import { DrinkBillCard } from "@/components/history/drinks/DrinkBillCard";
import { EmptyState } from "@/components/EmptyState";
import { CardSkeleton, QueryState } from "@/components/QueryState";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";
import { dayHeading } from "@/lib/history";

interface Props {
  opened: boolean;
  /** Ngày vừa bấm — giữ lại cả lúc bảng đang đóng để nội dung không nháy */
  day: string | null;
  today: string;
  userId: number | null;
  meId: number;
  onClose: () => void;
}

/** Bấm vào một ô trên lịch: các hoá đơn hôm đó, ai uống gì + phần tiền */
export function DaySheet({ opened, day, today, userId, meId, onClose }: Props) {
  const bills = useGetDrinkDay(userId, day);
  const heading = day ? dayHeading(day, today) : null;
  const title = heading ? `${heading.relative ?? heading.weekday}, ${heading.date}` : "";

  return (
    <ResponsiveSheet opened={opened} onClose={onClose} title={title}>
      <QueryState query={bills} loader={<CardSkeleton count={2} height={140} />}>
        {(list) => (
          <Stack gap="sm">
            {list.length === 0 ? (
              <EmptyState icon={<IconCup size={28} />} title="Không có hoá đơn" description="Hoá đơn ngày này có thể vừa bị xoá." />
            ) : (
              list.map((bill) => <DrinkBillCard key={bill.id} bill={bill} meId={meId} />)
            )}
            {day && (
              <Button
                component={Link}
                href={historyHref({ userId, kind: "drinks", until: day })}
                variant="light"
                leftSection={<IconHistory size={18} />}
              >
                Xem trong Lịch sử
              </Button>
            )}
          </Stack>
        )}
      </QueryState>
    </ResponsiveSheet>
  );
}
