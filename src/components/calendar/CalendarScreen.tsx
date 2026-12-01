"use client";

import { SimpleGrid, Skeleton, Stack } from "@mantine/core";
import { useState } from "react";
import { useGetMe } from "@/client/auth/auth.api";
import { useGetDrinkCalendar } from "@/client/history/history.api";
import { LoadOlder } from "@/components/history/LoadOlder";
import { PersonFilter } from "@/components/history/PersonFilter";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { todayVn } from "@/lib/date";
import { DaySheet } from "./DaySheet";
import { MonthCard } from "./MonthCard";

/** Người đang xem trên lịch: undefined = chính mình (chờ biết mình là ai), null = mọi người */
export type CalendarPick = number | null | undefined;

/** Link trang Lịch: của mình thì không cần tham số */
export function calendarHref(pick: CalendarPick): string {
  if (pick === undefined) return "/calendar";
  return `/calendar?user=${pick ?? "all"}`;
}

/**
 * Lịch uống theo tháng (kiểu lịch "Kỷ niệm"): ngày có uống là ô vuông bo góc chứa icon món,
 * tối đa 2 icon; 3 món trở lên thì 1 icon + "+N". Bấm ô để xem hôm đó ai uống gì.
 */
export function CalendarScreen({ initial }: { initial: CalendarPick }) {
  const me = useGetMe().data;
  const [pick, setPick] = useState<CalendarPick>(initial);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);
  const today = todayVn();

  // Admin không ở phòng nào nên mặc định xem mọi người
  const userId = pick !== undefined ? pick : me ? (me.role === "ADMIN" ? null : me.id) : null;
  const calendar = useGetDrinkCalendar(userId, pick !== undefined || me !== undefined);

  const choose = (next: number | null) => {
    const value = next === me?.id && me?.role !== "ADMIN" ? undefined : next;
    setPick(value);
    window.history.replaceState(null, "", calendarHref(value));
  };

  return (
    <Stack gap="md">
      <PageHeader title="Lịch uống" subtitle="Mỗi ô là một ngày có uống — bấm để xem chi tiết" backHref="/rooms" />
      <PersonFilter value={userId} onChange={choose} />

      <QueryState query={calendar} loader={<Skeleton height={360} radius="xl" />}>
        {(months) => (
          <Stack gap="lg">
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              {months.map((m) => (
                <MonthCard
                  key={m.month}
                  month={m}
                  today={today}
                  canAdd={userId === null || userId === me?.id}
                  onOpen={(day) => {
                    setOpenDay(day);
                    setOpened(true);
                  }}
                />
              ))}
            </SimpleGrid>
            <LoadOlder
              hasMore={calendar.hasNextPage}
              loading={calendar.isFetchingNextPage}
              onLoad={() => calendar.fetchNextPage()}
              label="Xem các tháng trước"
              doneLabel="Đã xem hết các tháng"
            />
          </Stack>
        )}
      </QueryState>

      <DaySheet opened={opened} day={openDay} today={today} userId={userId} meId={me?.id ?? 0} onClose={() => setOpened(false)} />
    </Stack>
  );
}
