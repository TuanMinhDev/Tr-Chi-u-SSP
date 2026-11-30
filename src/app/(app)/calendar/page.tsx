import { CalendarScreen } from "@/components/calendar/CalendarScreen";

export const metadata = { title: "Lịch uống" };

/** /calendar (của tôi) · /calendar?user=12 (một người) · /calendar?user=all (mọi người) */
export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ user?: string }> }) {
  const { user } = await searchParams;
  const userId = Number(user);
  return <CalendarScreen initial={user === "all" ? null : Number.isSafeInteger(userId) && userId > 0 ? userId : undefined} />;
}
