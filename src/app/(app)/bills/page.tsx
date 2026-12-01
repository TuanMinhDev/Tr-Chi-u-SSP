import { BillsScreen } from "@/components/bill/BillsScreen";

export const metadata = { title: "Hoá đơn" };

/** Tab Hoá đơn: danh sách hoá đơn (hai mục còn lại là /history và /stats) */
export default function BillsPage() {
  return <BillsScreen />;
}
