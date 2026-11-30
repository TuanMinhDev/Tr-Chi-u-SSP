import { notifications } from "@mantine/notifications";
import axios, { type AxiosError } from "axios";

/** Lỗi API đã chuẩn hoá */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: ApiError;
  }
}

/** Mọi response thành công đều dạng { data } */
export type ApiResponse<T> = { data: T };

/** Callback cho hook mutation: không truyền onError thì hook tự hiện thông báo lỗi */
export interface MutationCallbacks<T = void> {
  onSuccess?: (data: T) => void;
  onError?: (error: ApiError) => void;
}

/** Instance axios duy nhất: cookie phiên, lỗi chuẩn hoá thành ApiError */
export const api = axios.create({ baseURL: "/api", withCredentials: true, timeout: 30_000 });

api.interceptors.response.use(
  (res) => res,
  (err: AxiosError<{ error?: { code?: string; message?: string } }>) => {
    const status = err.response?.status ?? 0;
    const body = err.response?.data?.error;
    const error = new ApiError(
      body?.code ?? (status ? `HTTP_${status}` : "NETWORK"),
      body?.message ?? (status ? "Có lỗi xảy ra, thử lại sau" : "Không kết nối được máy chủ"),
      status,
    );
    redirectIfNeeded(error);
    return Promise.reject(error);
  },
);

function redirectIfNeeded(error: ApiError) {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  if (error.status === 401 && path !== "/login") window.location.assign("/login");
  else if (error.code === "MUST_CHANGE_PASSWORD" && path !== "/change-password") {
    window.location.assign("/change-password");
  }
}

export function showError(error: ApiError) {
  notifications.show({ color: "red", title: "Chưa được", message: error.message });
}

export function showSuccess(message: string) {
  notifications.show({ color: "teal", message });
}
