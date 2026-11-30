import type { getDrinkCalendar } from "@/server/services/drinkCalendar";
import type { drinkSummary, getDrinkHistory } from "@/server/services/drinkHistory";
import type { getHistory } from "@/server/services/history";
import type { historyPeople, personSummary } from "@/server/services/historySummary";
import type { HistoryKind } from "@/server/validators/history";

export type { HistoryKind };
/** Mục trên màn Lịch sử: 3 loại hoạt động + "Đã uống" (ai uống gì mỗi ngày) */
export type HistoryTab = HistoryKind | "drinks";
export type IHistoryPage = Awaited<ReturnType<typeof getHistory>>;
export type IHistoryEntry = IHistoryPage["entries"][number];
export type IHistoryBillEntry = Extract<IHistoryEntry, { source: "bill" }>;
export type IHistoryPayEntry = Extract<IHistoryEntry, { source: "share" }>;
export type IHistoryPerson = Awaited<ReturnType<typeof historyPeople>>[number];
export type IPersonSummary = Awaited<ReturnType<typeof personSummary>>;

export type IDrinkHistoryPage = Awaited<ReturnType<typeof getDrinkHistory>>;
export type IDrinkDay = IDrinkHistoryPage["days"][number];
export type IDrinkBill = IDrinkDay["bills"][number];
export type IDrinkSummary = Awaited<ReturnType<typeof drinkSummary>>;

export type IDrinkCalendarPage = Awaited<ReturnType<typeof getDrinkCalendar>>;
export type ICalendarMonth = IDrinkCalendarPage["months"][number];
export type ICalendarDay = ICalendarMonth["days"][number];

export interface HistoryFilter {
  /** null = mọi người */
  userId: number | null;
  kind: HistoryTab;
  /** Xem từ ngày này trở về trước ("2026-11-20"), null = từ hôm nay */
  until: string | null;
}

/** Bộ lọc của danh sách hoạt động (không gồm mục "Đã uống") */
export type ActivityFilter = Omit<HistoryFilter, "kind"> & { kind: HistoryKind };
