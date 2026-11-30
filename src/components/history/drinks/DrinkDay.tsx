"use client";

import { Stack } from "@mantine/core";
import type { IDrinkBill } from "@/client/history/history.type";
import { formatVnd } from "@/lib/money";
import { DaySection } from "../DaySection";
import { DrinkBillCard } from "./DrinkBillCard";

/** "2 hoá đơn · 9 phần · 312.000đ" — chọn một người thì là số của riêng người đó */
function drinkDaySummary(bills: IDrinkBill[]): string {
  const people = bills.flatMap((b) => b.people);
  const portions = people.reduce((t, p) => t + p.items.reduce((s, i) => s + i.portions, 0), 0);
  const money = people.reduce((t, p) => t + p.amount, 0);
  return [`${bills.length} hoá đơn`, portions > 0 && `${portions} phần`, formatVnd(money)].filter(Boolean).join(" · ");
}

/** Một ngày (theo ngày trên hoá đơn): các hoá đơn hôm đó, mỗi hoá đơn ai uống gì */
export function DrinkDay({ day, today, bills, meId }: { day: string; today: string; bills: IDrinkBill[]; meId: number }) {
  return (
    <DaySection day={day} today={today} summary={drinkDaySummary(bills)}>
      <Stack gap="sm">
        {bills.map((bill) => (
          <DrinkBillCard key={bill.id} bill={bill} meId={meId} />
        ))}
      </Stack>
    </DaySection>
  );
}
