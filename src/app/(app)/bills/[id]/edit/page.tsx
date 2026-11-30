import { BillEditScreen } from "@/components/bill/edit/BillEditScreen";

export const metadata = { title: "Chia hoá đơn" };

export default async function BillEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BillEditScreen id={Number(id)} />;
}
