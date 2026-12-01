import { DrawScreen } from "@/components/draw/DrawScreen";

export const metadata = { title: "Bốc bài" };

/** /draw (phòng bốc thăm của tôi) · /draw?room=12 (chọn phòng — admin, hoặc người ở nhiều phòng) */
export default async function DrawPage({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const { room } = await searchParams;
  const roomId = Number(room);
  return <DrawScreen roomParam={Number.isSafeInteger(roomId) && roomId > 0 ? roomId : null} />;
}
