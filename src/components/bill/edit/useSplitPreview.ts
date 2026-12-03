"use client";

import { useFormContext, useWatch } from "react-hook-form";
import type { BillFormValues } from "@/client/bills/bills.type";
import { splitBill, type SplitResult } from "@/lib/billSplit";
import { ROUND_TO } from "@/lib/constants";

/** Tính thử phần mỗi người theo form đang sửa (cùng hàm server dùng khi chốt) */
export function useSplitPreview(): {
  result: SplitResult | null;
  error: string | null;
  printedTotal: number;
  payerId: number;
  /** Tổng tiền xe — không nằm trên hoá đơn của quán, bỏ ra khi đối chiếu với tổng in trên hoá đơn */
  rideTotal: number;
} {
  const { control } = useFormContext<BillFormValues>();
  const values = useWatch({ control });
  const payerId = values.payerId ?? 0;
  const rideTotal = (values.rides ?? []).reduce((total, r) => total + (r?.amount ?? 0), 0);
  try {
    const result = splitBill({
      mode: values.splitMode ?? "EQUAL",
      participantIds: (values.participantIds ?? []).filter((id): id is number => typeof id === "number"),
      payerId,
      parts: (values.participantParts ?? []).flatMap((p) =>
        typeof p?.userId === "number" && typeof p.parts === "number" ? [{ userId: p.userId, parts: p.parts }] : [],
      ),
      items: [
        ...(values.items ?? []).map((i) => ({
          amount: i?.amount ?? 0,
          eaters: (i?.eaters ?? []).flatMap((e) =>
            typeof e?.userId === "number" && typeof e.portions === "number" ? [{ userId: e.userId, portions: e.portions }] : [],
          ),
        })),
        // Tiền xe: chia đều cho người đi chuyến đó
        ...(values.rides ?? []).map((r) => ({
          amount: r?.amount ?? 0,
          eaters: (r?.riderIds ?? []).flatMap((id) => (typeof id === "number" ? [{ userId: id, portions: 1 }] : [])),
          ride: true,
        })),
      ],
      extras: (values.extras ?? []).map((e) => ({ amount: e?.amount ?? 0 })),
      roundTo: ROUND_TO,
    });
    return { result, error: null, printedTotal: values.printedTotal ?? 0, payerId, rideTotal };
  } catch (err) {
    return { result: null, error: (err as Error).message, printedTotal: values.printedTotal ?? 0, payerId, rideTotal };
  }
}
