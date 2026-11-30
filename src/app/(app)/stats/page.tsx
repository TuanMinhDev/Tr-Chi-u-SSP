import { StatsScreen } from "@/components/stats/StatsScreen";
import { monthOf } from "@/lib/calendar";
import { todayVn } from "@/lib/date";

export const metadata = { title: "Thống kê" };

/** /stats?period=2026-11|2026&user=12|all — không có `user` = của tôi, không có `period` = tháng này */
export default async function StatsPage({ searchParams }: { searchParams: Promise<{ user?: string; period?: string }> }) {
  const { user, period } = await searchParams;
  const userId = Number(user);
  const thisMonth = monthOf(todayVn());
  const valid = period && /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(period) && period <= thisMonth ? period : thisMonth;
  return (
    <StatsScreen
      initialPick={user === "all" ? null : Number.isSafeInteger(userId) && userId > 0 ? userId : undefined}
      initialPeriod={valid}
    />
  );
}
