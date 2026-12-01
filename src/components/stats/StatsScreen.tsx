"use client";

import { LoadingOverlay, Skeleton, Stack } from "@mantine/core";
import { useState } from "react";
import { useGetMe } from "@/client/auth/auth.api";
import { useGetStats } from "@/client/stats/stats.api";
import { BillsTabs } from "@/components/bill/BillsTabs";
import type { CalendarPick } from "@/components/calendar/CalendarScreen";
import { PersonFilter } from "@/components/history/PersonFilter";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import type { StatsPeriod } from "@/lib/stats";
import { Leaderboards } from "./Leaderboards";
import { MonthlyChart } from "./MonthlyChart";
import { PeriodPicker } from "./PeriodPicker";
import { TopLists } from "./TopLists";
import { TotalsCard } from "./TotalsCard";

/** Link trang Thống kê (của mình, tháng này thì không cần tham số) */
export function statsHref(pick: CalendarPick, period: StatsPeriod | null): string {
  const params = new URLSearchParams();
  if (period) params.set("period", period);
  if (pick !== undefined) params.set("user", pick === null ? "all" : String(pick));
  const query = params.toString();
  return query ? `/stats?${query}` : "/stats";
}

/**
 * Thống kê theo tháng / năm: số tổng + so với kỳ trước, biểu đồ tiền theo tháng, món & quán hay gọi,
 * bảng xếp hạng cả nhóm. Mặc định là số của mình; chọn "Mọi người" để xem cả nhóm.
 */
export function StatsScreen({ initialPick, initialPeriod }: { initialPick: CalendarPick; initialPeriod: StatsPeriod }) {
  const me = useGetMe().data;
  const [pick, setPick] = useState<CalendarPick>(initialPick);
  const [period, setPeriod] = useState(initialPeriod);

  // Admin không ở phòng nào nên mặc định xem cả nhóm
  const userId = pick !== undefined ? pick : me ? (me.role === "ADMIN" ? null : me.id) : null;
  const stats = useGetStats(period, userId, pick !== undefined || me !== undefined);

  const update = (nextPick: CalendarPick, nextPeriod: StatsPeriod) => {
    setPick(nextPick);
    setPeriod(nextPeriod);
    window.history.replaceState(null, "", statsHref(nextPick, nextPeriod));
  };
  const choosePerson = (next: number | null) => update(next === me?.id && me?.role !== "ADMIN" ? undefined : next, period);

  return (
    <Stack gap="md">
      <PageHeader title="Hoá đơn" subtitle="Tiêu bao nhiêu, uống gì, ai bao nhiều nhất" />
      <Stack gap="sm">
        <BillsTabs value="/stats" />
        <PeriodPicker value={period} onChange={(p) => update(pick, p)} />
        <PersonFilter value={userId} onChange={choosePerson} />
      </Stack>

      <QueryState query={stats} loader={<Skeleton height={420} radius="lg" />}>
        {(s) => (
          <Stack gap="md" pos="relative">
            {/* Đổi kỳ / người: giữ số cũ, phủ mờ trong lúc tải */}
            <LoadingOverlay visible={stats.isPlaceholderData} zIndex={5} overlayProps={{ blur: 1, radius: "lg" }} loaderProps={{ size: "sm" }} />
            <TotalsCard stats={s} />
            <MonthlyChart trend={s.trend} period={s.period} onPick={(month) => update(pick, month)} />
            <TopLists stats={s} />
            <Leaderboards boards={s.boards} meId={me?.id ?? 0} />
          </Stack>
        )}
      </QueryState>
    </Stack>
  );
}
