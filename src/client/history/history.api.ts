import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { addDays, vnDayStart } from "@/lib/history";
import { api, type ApiResponse } from "../api";
import type {
  ActivityFilter,
  HistoryFilter,
  HistoryKind,
  IDrinkCalendarPage,
  IDrinkHistoryPage,
  IDrinkSummary,
  IHistoryPage,
  IHistoryPerson,
  IPersonSummary,
} from "./history.type";

export const GET_HISTORY = "history";
export const GET_HISTORY_PEOPLE = "history/people";
export const GET_HISTORY_SUMMARY = "history/summary";
export const GET_DRINK_HISTORY = "history/drinks";
export const GET_DRINK_SUMMARY = "history/drinks/summary";
export const GET_DRINK_CALENDAR = "history/calendar";

const historyUri = {
  list: "/history",
  people: "/history/people",
  summary: "/history/summary",
  drinks: "/history/drinks",
  drinkSummary: "/history/drinks/summary",
  calendar: "/history/calendar",
};

export const historyApis = {
  list: (params: { userId?: number; kind: HistoryKind; before?: string }) =>
    api.get<ApiResponse<IHistoryPage>>(historyUri.list, { params }),
  people: () => api.get<ApiResponse<IHistoryPerson[]>>(historyUri.people),
  summary: (userId: number) => api.get<ApiResponse<IPersonSummary>>(historyUri.summary, { params: { userId } }),
  drinks: (params: { userId?: number; before?: string }) => api.get<ApiResponse<IDrinkHistoryPage>>(historyUri.drinks, { params }),
  drinkSummary: (userId: number) => api.get<ApiResponse<IDrinkSummary>>(historyUri.drinkSummary, { params: { userId } }),
  calendar: (params: { userId?: number; month?: string }) => api.get<ApiResponse<IDrinkCalendarPage>>(historyUri.calendar, { params }),
};

// -- Hooks --

/** Lịch sử theo ngày giờ, mỗi trang 7 ngày có hoạt động — gọi fetchNextPage để xem cũ hơn */
export function useGetHistory({ userId, kind, until }: ActivityFilter) {
  return useInfiniteQuery({
    queryKey: [GET_HISTORY, userId ?? "all", kind, until ?? "today"],
    queryFn: ({ pageParam }) => historyApis.list({ userId: userId ?? undefined, kind, before: pageParam }),
    // Chọn ngày → lấy mọi hoạt động trước 00:00 ngày hôm sau (giờ VN)
    initialPageParam: until ? vnDayStart(addDays(until, 1)).toISOString() : undefined,
    getNextPageParam: (last) => last.data.data.nextBefore ?? undefined,
    select: (d) => d.pages.flatMap((p) => p.data.data.entries),
    refetchInterval: 60_000,
  });
}

export function useGetHistoryPeople() {
  return useQuery({ queryKey: [GET_HISTORY_PEOPLE], queryFn: historyApis.people, select: (r) => r.data.data });
}

export function useGetPersonSummary(userId: number | null) {
  return useQuery({
    queryKey: [GET_HISTORY_SUMMARY, userId],
    queryFn: () => historyApis.summary(userId ?? 0),
    select: (r) => r.data.data,
    enabled: userId !== null,
  });
}

/** Ai uống gì mỗi ngày (theo ngày trên hoá đơn), mỗi trang 7 ngày — gọi fetchNextPage để xem cũ hơn */
export function useGetDrinkHistory({ userId, until }: Pick<HistoryFilter, "userId" | "until">) {
  return useInfiniteQuery({
    queryKey: [GET_DRINK_HISTORY, userId ?? "all", until ?? "today"],
    queryFn: ({ pageParam }) => historyApis.drinks({ userId: userId ?? undefined, before: pageParam }),
    // Chọn ngày → lấy cả ngày đó (mọi hoá đơn có ngày trước hôm sau)
    initialPageParam: until ? addDays(until, 1) : undefined,
    getNextPageParam: (last) => last.data.data.nextBefore ?? undefined,
    select: (d) => d.pages.flatMap((p) => p.data.data.days),
    refetchInterval: 60_000,
  });
}

export function useGetDrinkSummary(userId: number | null) {
  return useQuery({
    queryKey: [GET_DRINK_SUMMARY, userId],
    queryFn: () => historyApis.drinkSummary(userId ?? 0),
    select: (r) => r.data.data,
    enabled: userId !== null,
  });
}

/** Lịch uống: mỗi trang 3 tháng (tháng này trước) — gọi fetchNextPage để xem các tháng trước */
export function useGetDrinkCalendar(userId: number | null, enabled = true) {
  return useInfiniteQuery({
    queryKey: [GET_DRINK_CALENDAR, userId ?? "all"],
    queryFn: ({ pageParam }) => historyApis.calendar({ userId: userId ?? undefined, month: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.data.data.nextMonth ?? undefined,
    select: (d) => d.pages.flatMap((p) => p.data.data.months),
    refetchInterval: 60_000,
    enabled,
  });
}

/** Ai uống gì trong một ngày (bấm vào ô trên lịch) — lấy trang "Đã uống" kết thúc ở ngày đó */
export function useGetDrinkDay(userId: number | null, day: string | null) {
  return useQuery({
    queryKey: [GET_DRINK_HISTORY, userId ?? "all", "day", day],
    queryFn: () => historyApis.drinks({ userId: userId ?? undefined, before: addDays(day ?? "", 1) }),
    select: (r) => r.data.data.days.find((d) => d.day === day)?.bills ?? [],
    enabled: day !== null,
  });
}
