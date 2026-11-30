import type { getHistory } from "@/server/services/history";
import type { historyPeople, personSummary } from "@/server/services/historySummary";
import type { HistoryKind } from "@/server/validators/history";

export type { HistoryKind };
export type IHistoryPage = Awaited<ReturnType<typeof getHistory>>;
export type IHistoryEntry = IHistoryPage["entries"][number];
export type IHistoryBillEntry = Extract<IHistoryEntry, { source: "bill" }>;
export type IHistoryPayEntry = Extract<IHistoryEntry, { source: "share" }>;
export type IHistoryPerson = Awaited<ReturnType<typeof historyPeople>>[number];
export type IPersonSummary = Awaited<ReturnType<typeof personSummary>>;

export interface HistoryFilter {
  /** null = mọi người */
  userId: number | null;
  kind: HistoryKind;
  /** Xem từ ngày này trở về trước ("2026-11-20"), null = từ hôm nay */
  until: string | null;
}
