import { NewBillScreen } from "@/components/bill/new/NewBillScreen";

export const metadata = { title: "Hoá đơn mới" };

/** /bills/new?roomId=3 — chọn sẵn phòng khi đi từ trang phòng */
export default async function NewBillPage({ searchParams }: { searchParams: Promise<{ roomId?: string }> }) {
  const { roomId } = await searchParams;
  return <NewBillScreen initialRoomId={Number(roomId) || null} />;
}
