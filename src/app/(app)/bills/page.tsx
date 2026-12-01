import { Suspense } from "react";
import { BillsScreen } from "@/components/bill/BillsScreen";

export const metadata = { title: "Hoá đơn" };

/** Tab Hoá đơn: danh sách hoá đơn (hai mục còn lại là /history và /stats); máy tính chọn hoá đơn bằng ?bill= */
export default function BillsPage() {
  return (
    <Suspense>
      <BillsScreen />
    </Suspense>
  );
}
