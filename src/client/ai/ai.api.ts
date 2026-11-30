import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, showError, type ApiResponse, type MutationCallbacks } from "../api";
import type { CreateAiKeyPayload, IAiKey, IAiKeyTest, IAiSettings, UpdateAiKeyPayload } from "./ai.type";

export const GET_AI_KEYS = "admin/ai/keys";
export const GET_AI_SETTINGS = "admin/ai/settings";

const aiUri = {
  keys: "/admin/ai/keys",
  key: (id: number) => `/admin/ai/keys/${id}`,
  test: (id: number) => `/admin/ai/keys/${id}/test`,
  reorder: "/admin/ai/keys/reorder",
  settings: "/admin/ai/settings",
};

export const aiApis = {
  keys: () => api.get<ApiResponse<IAiKey[]>>(aiUri.keys),
  create: (payload: CreateAiKeyPayload) => api.post<ApiResponse<IAiKey>>(aiUri.keys, payload),
  update: ({ id, ...payload }: UpdateAiKeyPayload) => api.patch<ApiResponse<null>>(aiUri.key(id), payload),
  remove: (id: number) => api.delete<ApiResponse<null>>(aiUri.key(id)),
  test: (id: number) => api.post<ApiResponse<IAiKeyTest>>(aiUri.test(id)),
  reorder: (ids: number[]) => api.put<ApiResponse<null>>(aiUri.reorder, { ids }),
  settings: () => api.get<ApiResponse<IAiSettings>>(aiUri.settings),
  saveSettings: (payload: Partial<IAiSettings>) => api.put<ApiResponse<IAiSettings>>(aiUri.settings, payload),
};

// -- Hooks --

export function useGetAiKeys() {
  return useQuery({ queryKey: [GET_AI_KEYS], queryFn: aiApis.keys, select: (r) => r.data.data });
}

export function useGetAiSettings() {
  return useQuery({ queryKey: [GET_AI_SETTINGS], queryFn: aiApis.settings, select: (r) => r.data.data });
}

/** Mọi thao tác trên key đều làm mới danh sách key */
function useKeyMutation<TVars, TData>(
  mutationFn: (vars: TVars) => Promise<{ data: ApiResponse<TData> }>,
  cb?: MutationCallbacks<TData>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [GET_AI_KEYS] });
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

export const useCreateAiKey = (cb?: MutationCallbacks<IAiKey>) => useKeyMutation(aiApis.create, cb);
export const useUpdateAiKey = (cb?: MutationCallbacks<null>) => useKeyMutation(aiApis.update, cb);
export const useDeleteAiKey = (cb?: MutationCallbacks<null>) => useKeyMutation(aiApis.remove, cb);
export const useTestAiKey = (cb?: MutationCallbacks<IAiKeyTest>) => useKeyMutation(aiApis.test, cb);
export const useReorderAiKeys = (cb?: MutationCallbacks<null>) => useKeyMutation(aiApis.reorder, cb);

export function useSaveAiSettings(cb?: MutationCallbacks<IAiSettings>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: aiApis.saveSettings,
    onSuccess: (res) => {
      qc.setQueryData([GET_AI_SETTINGS], res);
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}
