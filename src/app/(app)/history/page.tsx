import { HistoryScreen } from "@/components/history/HistoryScreen";
import { isValidIsoDate } from "@/lib/date";

export const metadata = { title: "Lịch sử" };

/** /history?user=12&kind=scan|pay|drinks&until=2026-11-20 */
export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ user?: string; kind?: string; until?: string }>;
}) {
  const { user, kind, until } = await searchParams;
  const userId = Number(user);
  return (
    <HistoryScreen
      initial={{
        userId: Number.isSafeInteger(userId) && userId > 0 ? userId : null,
        kind: kind === "scan" || kind === "pay" || kind === "drinks" ? kind : "all",
        until: until && isValidIsoDate(until) ? until : null,
      }}
    />
  );
}
