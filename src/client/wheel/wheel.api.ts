import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { AxiosResponse } from "axios";
import { WHEEL_POLL_MS } from "@/lib/wheel";
import { api, showError, type ApiResponse, type MutationCallbacks } from "../api";
import type { IWheel } from "./wheel.type";

export const GET_WHEEL = "wheel";

const wheelUri = {
  detail: (roomId: number) => `/rooms/${roomId}/wheel`,
  spin: (roomId: number) => `/rooms/${roomId}/wheel/spin`,
  newRound: (roomId: number) => `/rooms/${roomId}/wheel/new-round`,
  entry: (roomId: number, entryId: number) => `/rooms/${roomId}/wheel/entries/${entryId}`,
};

type WheelRes = Promise<AxiosResponse<ApiResponse<IWheel>>>;

export const wheelApis = {
  detail: (roomId: number): WheelRes => api.get(wheelUri.detail(roomId)),
  add: ({ roomId, text }: { roomId: number; text: string }): WheelRes => api.post(wheelUri.detail(roomId), { text }),
  remove: ({ roomId, entryId }: { roomId: number; entryId: number }): WheelRes => api.delete(wheelUri.entry(roomId, entryId)),
  spin: (roomId: number): WheelRes => api.post(wheelUri.spin(roomId)),
  newRound: (roomId: number): WheelRes => api.post(wheelUri.newRound(roomId)),
};

// -- Hooks --

/**
 * Vòng quay của phòng, hỏi lại máy chủ mỗi WHEEL_POLL_MS khi đang mở trang (ẩn tab thì thôi)
 * → ý kiến / lần quay của người khác hiện lên gần như ngay.
 */
export function useGetWheel(roomId: number | null) {
  return useQuery({
    queryKey: [GET_WHEEL, roomId],
    queryFn: () => wheelApis.detail(roomId ?? 0),
    select: (r) => r.data.data,
    enabled: roomId !== null,
    refetchInterval: WHEEL_POLL_MS,
    refetchIntervalInBackground: false,
  });
}

/** Thao tác nào cũng trả lại cả vòng quay → ghi thẳng vào cache, máy mình thấy ngay không cần chờ lần hỏi kế */
function useWheelMutation<V>(fn: (vars: V) => WheelRes, roomOf: (vars: V) => number, cb?: MutationCallbacks) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    // Lần hỏi định kỳ đang chạy dở có thể trả dữ liệu cũ hơn kết quả thao tác → huỷ đi
    onMutate: (vars) => qc.cancelQueries({ queryKey: [GET_WHEEL, roomOf(vars)] }),
    onSuccess: (res, vars) => {
      putWheel(qc, roomOf(vars), res);
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}

function putWheel(qc: QueryClient, roomId: number, res: AxiosResponse<ApiResponse<IWheel>>) {
  qc.setQueryData([GET_WHEEL, roomId], res);
}

export const useAddWheelEntry = (cb?: MutationCallbacks) => useWheelMutation(wheelApis.add, (v) => v.roomId, cb);
export const useRemoveWheelEntry = (cb?: MutationCallbacks) => useWheelMutation(wheelApis.remove, (v) => v.roomId, cb);
export const useSpinWheel = (cb?: MutationCallbacks) => useWheelMutation(wheelApis.spin, (roomId) => roomId, cb);
export const useNewWheelRound = (cb?: MutationCallbacks) => useWheelMutation(wheelApis.newRound, (roomId) => roomId, cb);
