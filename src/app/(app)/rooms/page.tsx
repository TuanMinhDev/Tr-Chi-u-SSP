import { RoomsScreen } from "@/components/room/RoomsScreen";

export const metadata = { title: "Phòng" };

/** /rooms (phòng đầu tiên) · /rooms?room=12 (chọn sẵn phòng — bấm tên phòng ở menu trái máy tính) */
export default async function RoomsPage({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const { room } = await searchParams;
  const roomId = Number(room);
  return <RoomsScreen key={room ?? "first"} roomParam={Number.isSafeInteger(roomId) && roomId > 0 ? roomId : null} />;
}
