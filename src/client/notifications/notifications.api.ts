import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, showError, type ApiResponse, type MutationCallbacks } from "../api";
import type { INotificationList } from "./notifications.type";

export const GET_NOTIFICATIONS = "notifications";

const notificationsUri = {
  list: "/notifications",
  read: "/notifications/read",
};

export const notificationsApis = {
  list: () => api.get<ApiResponse<INotificationList>>(notificationsUri.list),
  /** Không truyền id = đánh dấu đã đọc hết */
  markRead: (id?: number) => api.post<ApiResponse<null>>(notificationsUri.read, { id }),
};

// -- Hooks --

export function useGetNotifications() {
  return useQuery({
    queryKey: [GET_NOTIFICATIONS],
    queryFn: notificationsApis.list,
    select: (r) => r.data.data,
    // Không tự hỏi lại: LiveSync tải lại ngay khi có thông báo mới
  });
}

export function useMarkRead(cb?: MutationCallbacks) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApis.markRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [GET_NOTIFICATIONS] });
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}
