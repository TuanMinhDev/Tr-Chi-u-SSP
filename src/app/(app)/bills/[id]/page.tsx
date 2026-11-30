import { BillDetailScreen } from "@/components/bill/detail/BillDetailScreen";

export const metadata = { title: "Hoá đơn" };

export default async function BillPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sent?: string }>;
}) {
  const [{ id }, { sent }] = await Promise.all([params, searchParams]);
  return <BillDetailScreen id={Number(id)} celebrate={sent === "1"} />;
}
