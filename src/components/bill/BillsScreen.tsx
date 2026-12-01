"use client";

import { Stack, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconReceipt } from "@tabler/icons-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useGetBills } from "@/client/bills/bills.api";
import type { IBillSummary } from "@/client/bills/bills.type";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { Section } from "@/components/Section";
import { monthOf } from "@/lib/calendar";
import { formatVnd, sum } from "@/lib/money";
import { periodLabel } from "@/lib/stats";
import { BillDetailScreen } from "./detail/BillDetailScreen";
import { BillRow } from "./BillRow";
import classes from "./Bills.module.css";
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

/**
 * Tab Hoá đơn › Hoá đơn: 50 hoá đơn gần nhất, lọc nhanh, gom theo tháng.
 * Máy tính rộng: danh sách bên trái, chi tiết hoá đơn đang chọn bên phải (/bills?bill=12) — không phải chuyển trang.
 */
export function BillsScreen() {
  const bills = useGetBills();
  const [filter, setFilter] = useState<Filter>("all");
  const test = FILTERS.find((f) => f.value === filter)!.test;
  // 75em = breakpoint lg của Mantine (cùng mốc với CSS chia cột)
  const split = useMediaQuery("(min-width: 75em)") ?? false;
  const picked = Number(useSearchParams().get("bill")) || null;

  return (
    <QueryState query={bills}>
      {(list) => {
        const shown = list.filter(test);
        const sent = shown.filter((b) => b.status !== "DRAFT");
        const selected = split ? (sent.find((b) => b.id === picked) ?? sent[0] ?? null) : null;
        return (
          <div className={classes.split} data-split={selected ? true : undefined}>
            <div className={classes.listCol}>
              <PageHeader title="Hoá đơn" subtitle="Mọi hoá đơn của nhóm, mới nhất trước" />
              <BillsTabs value="/bills" />
              <div className="tc-chips" role="group" aria-label="Lọc hoá đơn">
                {FILTERS.map((f) => (
                  <button key={f.value} type="button" className="tc-chip" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
                    {f.label}
                  </button>
                ))}
              </div>

              {shown.length === 0 ? (
                <EmptyState
                  icon={<IconReceipt size={28} />}
                  title={filter === "all" ? "Chưa có hoá đơn nào" : "Không có hoá đơn nào ở mục này"}
                  description={filter === "all" ? "Uống trà xong, chụp hoá đơn là app tự chia tiền cho cả nhóm." : "Thử chọn “Tất cả” để xem mọi hoá đơn."}
                />
              ) : (
                <Stack gap="lg">
                  {byMonth(shown).map((group) => (
                    <Section
                      key={group.month}
                      title={periodLabel(group.month)}
                      action={`${group.bills.length} hoá đơn · ${formatVnd(sum(group.bills.map((b) => b.total)))}`}
                    >
                      <div className="tc-list tc-stagger">
                        {group.bills.map((bill) => (
                          <BillRow
                            key={bill.id}
                            bill={bill}
                            // Máy tính chia cột: hoá đơn đã gửi mở ở cột phải; nháp vẫn mở trang sửa
                            href={split && bill.status !== "DRAFT" ? `/bills?bill=${bill.id}` : undefined}
                            selected={selected?.id === bill.id}
                          />
                        ))}
                      </div>
                    </Section>
                  ))}
                  {list.length >= 50 && (
                    <Text size="xs" c="dimmed" ta="center">
                      Đang hiện 50 hoá đơn gần nhất. Cũ hơn thì xem ở mục Hoạt động.
                    </Text>
                  )}
                </Stack>
              )}
            </div>

            {selected && (
              <section className={classes.detailCol} aria-label="Chi tiết hoá đơn">
                <BillDetailScreen key={selected.id} id={selected.id} embedded />
              </section>
            )}
          </div>
        );
      }}
    </QueryState>
  );
}
