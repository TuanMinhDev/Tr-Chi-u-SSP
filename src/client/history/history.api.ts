import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { addDays, vnDayStart } from "@/lib/history";
import { api, type ApiResponse } from "../api";
import type { HistoryFilter, HistoryKind, IHistoryPage, IHistoryPerson, IPersonSummary } from "./history.type";

export const GET_HISTORY = "history";
export const GET_HISTORY_PEOPLE = "history/people";
export const GET_HISTORY_SUMMARY = "history/summary";

const historyUri = {
  list: "/history",
  people: "/history/people",
  summary: "/history/summary",
};

export const historyApis = {
  list: (params: { userId?: number; kind: HistoryKind; before?: string }) =>
    api.get<ApiResponse<IHistoryPage>>(historyUri.list, { params }),
  people: () => api.get<ApiResponse<IHistoryPerson[]>>(historyUri.people),
  summary: (userId: number) => api.get<ApiResponse<IPersonSummary>>(historyUri.summary, { params: { userId } }),
};

// -- Hooks --

/** Lịch sử theo ngày giờ, mỗi trang 7 ngày có hoạt động — gọi fetchNextPage để xem cũ hơn */
export function useGetHistory({ userId, kind, until }: HistoryFilter) {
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
