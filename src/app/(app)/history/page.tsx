import { redirect } from "next/navigation";
import { HistoryScreen } from "@/components/history/HistoryScreen";
import { isValidIsoDate } from "@/lib/date";

export const metadata = { title: "Lịch sử" };

/** /history?user=12&kind=scan|pay&until=2026-11-20 — mục "Đã uống" cũ (kind=drinks) nay là Lịch uống */
export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ user?: string; kind?: string; until?: string }>;
}) {
  const { user, kind, until } = await searchParams;
  const userId = Number(user);
  if (kind === "drinks") redirect(Number.isSafeInteger(userId) && userId > 0 ? `/calendar?user=${userId}` : "/calendar");
  return (
    <HistoryScreen
      initial={{
        userId: Number.isSafeInteger(userId) && userId > 0 ? userId : null,
        kind: kind === "scan" || kind === "pay" ? kind : "all",
        until: until && isValidIsoDate(until) ? until : null,
      }}
    />
  );
}
