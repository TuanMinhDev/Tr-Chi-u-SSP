import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, showError, type ApiResponse, type MutationCallbacks } from "../api";
import { GET_PEOPLE } from "../people/people.api";
import type { ChangePasswordPayload, IMe, LoginPayload, RegisterPayload, UpdateAvatarPayload, UpdateMePayload } from "./auth.type";

export const GET_ME = "auth/me";

const authUri = {
  login: "/auth/login",
  register: "/auth/register",
  logout: "/auth/logout",
  me: "/auth/me",
  changePassword: "/auth/change-password",
  updateMe: "/me",
  updateAvatar: "/me/avatar",
};

export const authApis = {
  login: (payload: LoginPayload) => api.post<ApiResponse<IMe>>(authUri.login, payload),
  register: (payload: RegisterPayload) => api.post<ApiResponse<IMe>>(authUri.register, payload),
  logout: () => api.post<ApiResponse<null>>(authUri.logout),
  me: () => api.get<ApiResponse<IMe>>(authUri.me),
  changePassword: (payload: ChangePasswordPayload) => api.post<ApiResponse<IMe>>(authUri.changePassword, payload),
  updateMe: (payload: UpdateMePayload) => api.put<ApiResponse<IMe>>(authUri.updateMe, payload),
  updateAvatar: (payload: UpdateAvatarPayload) => api.put<ApiResponse<IMe>>(authUri.updateAvatar, payload),
};

// -- Hooks --

export function useGetMe() {
  return useQuery({ queryKey: [GET_ME], queryFn: authApis.me, select: (r) => r.data.data, staleTime: 60_000 });
}

export function useLogin(cb?: MutationCallbacks<IMe>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApis.login,
    onSuccess: (res) => {
      qc.clear();
      qc.setQueryData([GET_ME], res);
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

/** Tự đăng ký → đăng nhập luôn */
export function useRegister(cb?: MutationCallbacks<IMe>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApis.register,
    onSuccess: (res) => {
      qc.clear();
      qc.setQueryData([GET_ME], res);
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

export function useLogout(cb?: MutationCallbacks) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApis.logout,
    onSuccess: () => {
      qc.clear();
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}

export function useChangePassword(cb?: MutationCallbacks<IMe>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApis.changePassword,
    onSuccess: (res) => {
      qc.setQueryData([GET_ME], res);
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

export function useUpdateMe(cb?: MutationCallbacks<IMe>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApis.updateMe,
    onSuccess: (res) => {
      qc.setQueryData([GET_ME], res);
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

/** Đổi avatar nhân vật → cập nhật mục Tôi + avatar ở mọi màn */
export function useUpdateAvatar(cb?: MutationCallbacks<IMe>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApis.updateAvatar,
    onSuccess: (res) => {
      qc.setQueryData([GET_ME], res);
      qc.invalidateQueries({ queryKey: [GET_PEOPLE] });
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}
