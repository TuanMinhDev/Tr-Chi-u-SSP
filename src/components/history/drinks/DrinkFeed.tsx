"use client";

import { Stack } from "@mantine/core";
import { IconCup } from "@tabler/icons-react";
import { useGetDrinkHistory } from "@/client/history/history.api";
import type { HistoryFilter } from "@/client/history/history.type";
import { EmptyState } from "@/components/EmptyState";
import { CardSkeleton, QueryState } from "@/components/QueryState";
import { todayVn } from "@/lib/date";
import { LoadOlder } from "../LoadOlder";
import { DrinkDay } from "./DrinkDay";

/** Mục "Đã uống": ai uống gì theo từng ngày, bấm "Xem cũ hơn" để lùi thêm 7 ngày */
export function DrinkFeed({ userId, until, meId }: Pick<HistoryFilter, "userId" | "until"> & { meId: number }) {
  const drinks = useGetDrinkHistory({ userId, until });
  const today = todayVn();

  return (
    <QueryState query={drinks} loader={<CardSkeleton count={3} height={160} />}>
      {(days) =>
        days.length === 0 ? (
          <EmptyState
            icon={<IconCup size={28} />}
            title="Chưa có ai uống gì"
            description={
              userId !== null || until
                ? "Thử bỏ bớt bộ lọc (người, ngày) để xem thêm."
                : "Hoá đơn chốt & gửi xong, ai uống món gì sẽ hiện ở đây theo từng ngày."
            }
          />
        ) : (
          <Stack gap="lg">
            {days.map((d) => (
              <DrinkDay key={d.day} day={d.day} today={today} bills={d.bills} meId={meId} />
            ))}
            <LoadOlder hasMore={drinks.hasNextPage} loading={drinks.isFetchingNextPage} onLoad={() => drinks.fetchNextPage()} />
          </Stack>
        )
      }
    </QueryState>
  );
}
