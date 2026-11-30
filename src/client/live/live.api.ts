import { useQuery } from "@tanstack/react-query";
import { LIVE_POLL_MS } from "@/lib/live";
import { api, type ApiResponse } from "../api";
import type { ILivePulse } from "./live.type";

export const GET_LIVE = "live";

export const liveApis = {
  pulse: () => api.get<ApiResponse<ILivePulse>>("/live", { timeout: 10_000 }),
};

// -- Hooks --

/** Hỏi "có gì mới" đều đặn khi đang mở app (tab ẩn thì thôi). Chỉ gắn một chỗ: LiveSync trong AppLayout. */
export function useLivePulse() {
  return useQuery({
    queryKey: [GET_LIVE],
    queryFn: liveApis.pulse,
    select: (r) => r.data.data,
    refetchInterval: LIVE_POLL_MS,
    refetchIntervalInBackground: false,
    staleTime: 0,
  });
}

/** Cho chấm "Trực tiếp": chỉ đọc trạng thái nhịp đang chạy, không tự hỏi thêm máy chủ */
export function useLiveOffline() {
  return useQuery({ queryKey: [GET_LIVE], queryFn: liveApis.pulse, enabled: false, select: () => true }).isError;
}
