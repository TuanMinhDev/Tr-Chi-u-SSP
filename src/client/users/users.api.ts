import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, showError, type ApiResponse, type MutationCallbacks } from "../api";
import type { IAdminUser, ResetPasswordPayload, UpdateUserPayload } from "./users.type";

export const GET_ADMIN_USERS = "admin/users";

const usersUri = {
  list: "/admin/users",
  detail: (id: number) => `/admin/users/${id}`,
  resetPassword: (id: number) => `/admin/users/${id}/reset-password`,
};

export const usersApis = {
  list: () => api.get<ApiResponse<IAdminUser[]>>(usersUri.list),
  update: ({ id, ...payload }: UpdateUserPayload) => api.patch<ApiResponse<null>>(usersUri.detail(id), payload),
  resetPassword: ({ id, password }: ResetPasswordPayload) =>
    api.post<ApiResponse<null>>(usersUri.resetPassword(id), { password }),
};

// -- Hooks --

export function useGetAdminUsers() {
  return useQuery({ queryKey: [GET_ADMIN_USERS], queryFn: usersApis.list, select: (r) => r.data.data });
}

export function useUpdateUser(cb?: MutationCallbacks) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApis.update,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [GET_ADMIN_USERS] });
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}

export function useResetPassword(cb?: MutationCallbacks) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApis.resetPassword,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [GET_ADMIN_USERS] });
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}
