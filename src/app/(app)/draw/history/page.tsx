import { redirect } from "next/navigation";
import { DrawHistoryScreen } from "@/components/draw/DrawHistoryScreen";

export const metadata = { title: "Lịch sử bốc" };

/** /draw/history?room=12 */
export default async function DrawHistoryPage({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const roomId = Number((await searchParams).room);
  if (!Number.isSafeInteger(roomId) || roomId <= 0) redirect("/draw");
  return <DrawHistoryScreen roomId={roomId} />;
}
