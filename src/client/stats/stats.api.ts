import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, type ApiResponse } from "../api";
import type { IStats } from "./stats.type";

export const GET_STATS = "stats";

const statsUri = { get: "/stats" };

export const statsApis = {
  get: (params: { period: string; userId?: number }) => api.get<ApiResponse<IStats>>(statsUri.get, { params }),
};

// -- Hooks --

/** Thống kê một kỳ ("2026-11" hoặc "2026"); `userId` null = cả nhóm. Đổi kỳ vẫn giữ số cũ trong lúc tải */
export function useGetStats(period: string, userId: number | null, enabled = true) {
  return useQuery({
    queryKey: [GET_STATS, period, userId ?? "all"],
    queryFn: () => statsApis.get({ period, userId: userId ?? undefined }),
    select: (r) => r.data.data,
    placeholderData: keepPreviousData,
    enabled,
  });
}
