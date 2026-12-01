"use client";

import { SegmentedControl } from "@mantine/core";
import { useRouter } from "next/navigation";

const TABS = [
  { value: "/bills", label: "Hoá đơn" },
  { value: "/history", label: "Hoạt động" },
  { value: "/stats", label: "Thống kê" },
];

/** Ba mục của tab Hoá đơn — mỗi mục là một trang riêng (/bills, /history, /stats) */
export function BillsTabs({ value }: { value: "/bills" | "/history" | "/stats" }) {
  const router = useRouter();
  return <SegmentedControl fullWidth data={TABS} value={value} onChange={(href) => router.push(href)} aria-label="Mục trong tab Hoá đơn" />;
}
