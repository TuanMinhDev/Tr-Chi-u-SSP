"use client";

import { Chip, Group, ScrollArea, Stack, Text } from "@mantine/core";
import { IconReceipt } from "@tabler/icons-react";
import { useState } from "react";
import { useGetBills } from "@/client/bills/bills.api";
import type { IBillSummary } from "@/client/bills/bills.type";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { monthOf } from "@/lib/calendar";
import { formatVnd, sum } from "@/lib/money";
import { periodLabel } from "@/lib/stats";
import { BillCard } from "./BillCard";
import { BillsTabs } from "./BillsTabs";

type Filter = "all" | "owe" | "paid" | "draft";

const FILTERS: { value: Filter; label: string; test: (b: IBillSummary) => boolean }[] = [
  { value: "all", label: "Tất cả", test: () => true },
  { value: "owe", label: "Tôi còn nợ", test: (b) => b.status !== "DRAFT" && !b.isPayer && (b.myShare?.outstanding ?? 0) > 0 },
  { value: "paid", label: "Tôi trả quán", test: (b) => b.status !== "DRAFT" && b.isPayer },
  { value: "draft", label: "Nháp", test: (b) => b.status === "DRAFT" },
];

/** Gom hoá đơn (đã xếp mới → cũ) theo tháng trên hoá đơn */
function byMonth(bills: IBillSummary[]): { month: string; bills: IBillSummary[] }[] {
  const groups: { month: string; bills: IBillSummary[] }[] = [];
  for (const bill of bills) {
    const month = monthOf(bill.billDate);
    const last = groups.at(-1);
    if (last?.month === month) last.bills.push(bill);
    else groups.push({ month, bills: [bill] });
  }
  return groups;
}

/** Tab Hoá đơn › Hoá đơn: 50 hoá đơn gần nhất, lọc nhanh, gom theo tháng */
export function BillsScreen() {
  const bills = useGetBills();
  const [filter, setFilter] = useState<Filter>("all");
  const test = FILTERS.find((f) => f.value === filter)!.test;

  return (
    <Stack gap="md">
      <PageHeader title="Hoá đơn" subtitle="Mọi hoá đơn của nhóm, mới nhất trước" />
      <Stack gap="sm">
        <BillsTabs value="/bills" />
        <ScrollArea type="never" scrollbars="x" mx="calc(-1 * var(--mantine-spacing-md))">
          <Chip.Group value={filter} onChange={(v) => setFilter(v as Filter)}>
            <Group gap={6} wrap="nowrap" px="md" py={2}>
              {FILTERS.map((f) => (
                <Chip key={f.value} value={f.value} size="sm">
                  {f.label}
                </Chip>
              ))}
            </Group>
          </Chip.Group>
        </ScrollArea>
      </Stack>

      <QueryState query={bills}>
        {(list) => {
          const shown = list.filter(test);
          if (shown.length === 0) {
            return (
              <EmptyState
                icon={<IconReceipt size={28} />}
                title={filter === "all" ? "Chưa có hoá đơn nào" : "Không có hoá đơn nào ở mục này"}
                description={filter === "all" ? "Uống trà xong, chụp hoá đơn là app tự chia tiền cho cả nhóm." : "Thử chọn “Tất cả” để xem mọi hoá đơn."}
              />
            );
          }
          return (
            <Stack gap="lg">
              {byMonth(shown).map((group) => (
                <Stack key={group.month} gap="xs" component="section" aria-label={periodLabel(group.month)}>
                  <Group justify="space-between" align="baseline">
                    <Text fw={700}>
                      {periodLabel(group.month)}{" "}
                      <Text span c="dimmed" fw={500} size="sm">
                        · {group.bills.length} hoá đơn
                      </Text>
                    </Text>
                    <Text size="sm" c="dimmed" className="tabular-nums">
                      {formatVnd(sum(group.bills.map((b) => b.total)))}
                    </Text>
                  </Group>
                  <Stack gap="sm" className="tc-stagger">
                    {group.bills.map((bill) => (
                      <BillCard key={bill.id} bill={bill} />
                    ))}
                  </Stack>
                </Stack>
              ))}
              {list.length >= 50 && (
                <Text size="xs" c="dimmed" ta="center">
                  Đang hiện 50 hoá đơn gần nhất. Cũ hơn thì xem ở mục Hoạt động.
                </Text>
              )}
            </Stack>
          );
        }}
      </QueryState>
    </Stack>
  );
}
