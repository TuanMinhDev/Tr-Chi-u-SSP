import { redirect } from "next/navigation";
import { DeckScreen } from "@/components/draw/DeckScreen";

export const metadata = { title: "Bộ bài" };

/** /draw/deck?room=12 — chủ phòng soạn bộ bài */
export default async function DeckPage({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const roomId = Number((await searchParams).room);
  if (!Number.isSafeInteger(roomId) || roomId <= 0) redirect("/draw");
  return <DeckScreen roomId={roomId} />;
}
