import { isServer, QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        // Lỗi 4xx (chưa đăng nhập, không có quyền…) thì không thử lại
        retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
      },
    },
  });
}

let browserClient: QueryClient | undefined;

/** Trình duyệt dùng 1 QueryClient; server tạo mới mỗi request để không lẫn dữ liệu giữa người dùng */
export function getQueryClient() {
  if (isServer) return makeQueryClient();
  browserClient ??= makeQueryClient();
  return browserClient;
}
