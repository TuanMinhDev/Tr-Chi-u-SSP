import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isJoinCodeShape } from "@/lib/joinCode";
import { api, showError, type ApiResponse, type MutationCallbacks } from "../api";
import type {
  CreateRoomPayload,
  IAdminRoom,
  IRoomCodeCheck,
  IRoomLookup,
  IRoom,
  IRoomDetail,
  SetRoomMembersPayload,
  UpdateRoomPayload,
} from "./rooms.type";

export const GET_ROOMS = "rooms";
export const GET_ROOM = "rooms/detail";
export const GET_ADMIN_ROOMS = "admin/rooms";

const roomsUri = {
  list: "/rooms",
  detail: (id: number) => `/rooms/${id}`,
  adminList: "/admin/rooms",
  adminDetail: (id: number) => `/admin/rooms/${id}`,
  adminMembers: (id: number) => `/admin/rooms/${id}/members`,
  adminCodeCheck: "/admin/rooms/code-check",
  join: "/rooms/join",
  lookup: "/rooms/lookup",
};

export const roomsApis = {
  list: () => api.get<ApiResponse<IRoom[]>>(roomsUri.list),
  detail: (id: number) => api.get<ApiResponse<IRoomDetail>>(roomsUri.detail(id)),
  adminList: () => api.get<ApiResponse<IAdminRoom[]>>(roomsUri.adminList),
  create: (payload: CreateRoomPayload) => api.post<ApiResponse<{ id: number }>>(roomsUri.adminList, payload),
  update: ({ id, ...payload }: UpdateRoomPayload) => api.patch<ApiResponse<null>>(roomsUri.adminDetail(id), payload),
  setMembers: ({ id, memberIds }: SetRoomMembersPayload) =>
    api.put<ApiResponse<null>>(roomsUri.adminMembers(id), { memberIds }),
  checkCode: (code: string, roomId?: number) =>
    api.get<ApiResponse<IRoomCodeCheck>>(roomsUri.adminCodeCheck, { params: { code, roomId } }),
  join: (code: string) => api.post<ApiResponse<{ roomId: number; name: string }>>(roomsUri.join, { code }),
  lookup: (code: string) => api.get<ApiResponse<IRoomLookup>>(roomsUri.lookup, { params: { code } }),
};

// -- Hooks --

export function useGetRooms() {
  return useQuery({ queryKey: [GET_ROOMS], queryFn: roomsApis.list, select: (r) => r.data.data });
}

export function useGetRoom(id: number) {
  return useQuery({ queryKey: [GET_ROOM, id], queryFn: () => roomsApis.detail(id), select: (r) => r.data.data });
}

export function useGetAdminRooms(enabled = true) {
  return useQuery({ queryKey: [GET_ADMIN_ROOMS], queryFn: roomsApis.adminList, select: (r) => r.data.data, enabled });
}

function useInvalidateRooms() {
  const qc = useQueryClient();
  return () =>
    Promise.all([GET_ROOMS, GET_ROOM, GET_ADMIN_ROOMS].map((key) => qc.invalidateQueries({ queryKey: [key] })));
}

export function useCreateRoom(cb?: MutationCallbacks<{ id: number }>) {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: roomsApis.create,
    onSuccess: (res) => {
      invalidate();
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

export function useUpdateRoom(cb?: MutationCallbacks) {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: roomsApis.update,
    onSuccess: () => {
      invalidate();
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}

export function useSetRoomMembers(cb?: MutationCallbacks) {
  const invalidate = useInvalidateRooms();
  return useMutation({
    mutationFn: roomsApis.setMembers,
    onSuccess: () => {
      invalidate();
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}

/** Xem trước mã phòng (lúc đăng ký, chưa đăng nhập): mã đúng dạng mới hỏi server */
export function useLookupRoom(code: string) {
  return useQuery({
    queryKey: ["rooms/lookup", code],
    queryFn: () => roomsApis.lookup(code),
    select: (r) => r.data.data,
    enabled: isJoinCodeShape(code),
    retry: false,
    staleTime: 60_000,
  });
}

/** Vào phòng bằng mã (người chưa ở phòng nào) */
export function useJoinRoom(cb?: MutationCallbacks<{ roomId: number; name: string }>) {
  const invalidate = useInvalidateRooms();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: roomsApis.join,
    onSuccess: (res) => {
      invalidate();
      qc.invalidateQueries();
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

/** Admin gõ mã phòng trong form: mã đã có phòng nào dùng chưa (roomId = phòng đang sửa) */
export function useCheckRoomCode(code: string, roomId?: number) {
  return useQuery({
    queryKey: ["admin/rooms/code-check", code, roomId ?? null],
    queryFn: () => roomsApis.checkCode(code, roomId),
    select: (r) => r.data.data,
    enabled: isJoinCodeShape(code),
    retry: false,
    staleTime: 0,
  });
}
