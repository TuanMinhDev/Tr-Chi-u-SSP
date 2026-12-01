import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isJoinCodeShape } from "@/lib/joinCode";
import { api, showError, type ApiResponse, type MutationCallbacks } from "../api";
import { GET_ADMIN_ROOMS, GET_ROOM, GET_ROOMS } from "./rooms.api";
import type { IPendingRoom, IRoomCodeCheck, IRoomFeeInfo, IRoomFeeQuote, MemberCreateRoomPayload } from "./rooms.type";

/** Thành viên tự tạo phòng + phí mở phòng; admin đặt phí và xác nhận phòng mới */
export const GET_ROOM_FEE_QUOTE = "rooms/fee";
export const GET_ROOM_FEE = "rooms/fee/detail";
export const GET_PENDING_ROOMS = "admin/rooms/pending";
export const GET_ADMIN_ROOM_FEE = "admin/room-fee";

const uri = {
  create: "/rooms",
  quote: "/rooms/fee",
  codeCheck: "/rooms/code-check",
  fee: (id: number) => `/rooms/${id}/fee`,
  pending: "/admin/rooms/pending",
  approve: (id: number) => `/admin/rooms/${id}/approve`,
  adminFee: "/admin/room-fee",
};

export const roomFeeApis = {
  create: (payload: MemberCreateRoomPayload) => api.post<ApiResponse<{ id: number; approved: boolean }>>(uri.create, payload),
  quote: () => api.get<ApiResponse<IRoomFeeQuote>>(uri.quote),
  codeCheck: (code: string) => api.get<ApiResponse<IRoomCodeCheck>>(uri.codeCheck, { params: { code } }),
  fee: (id: number) => api.get<ApiResponse<IRoomFeeInfo>>(uri.fee(id)),
  claim: (id: number) => api.post<ApiResponse<IRoomFeeInfo>>(uri.fee(id)),
  pending: () => api.get<ApiResponse<IPendingRoom[]>>(uri.pending),
  approve: (id: number) => api.post<ApiResponse<null>>(uri.approve(id)),
  adminFee: () => api.get<ApiResponse<IRoomFeeQuote>>(uri.adminFee),
  setAdminFee: (amount: number) => api.put<ApiResponse<IRoomFeeQuote>>(uri.adminFee, { amount }),
  /** Đổi tài khoản nhận phí mở phòng */
  setFeeAccount: (account: { bankBin: string; accountNo: string; accountName: string }) =>
    api.put<ApiResponse<IRoomFeeQuote>>(`${uri.adminFee}/account`, account),
};

function useInvalidate() {
  const qc = useQueryClient();
  return () =>
    Promise.all([GET_ROOMS, GET_ROOM, GET_ADMIN_ROOMS, GET_ROOM_FEE, GET_PENDING_ROOMS].map((key) => qc.invalidateQueries({ queryKey: [key] })));
}

export function useRoomFeeQuote(enabled = true) {
  return useQuery({ queryKey: [GET_ROOM_FEE_QUOTE], queryFn: roomFeeApis.quote, select: (r) => r.data.data, enabled });
}

/** Thành viên gõ mã phòng lúc tự tạo phòng: mã còn trống không */
export function useMemberCheckRoomCode(code: string) {
  return useQuery({
    queryKey: ["rooms/code-check", code],
    queryFn: () => roomFeeApis.codeCheck(code),
    select: (r) => r.data.data,
    enabled: isJoinCodeShape(code),
    retry: false,
    staleTime: 0,
  });
}

export function useCreateMyRoom(cb?: MutationCallbacks<{ id: number; approved: boolean }>) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: roomFeeApis.create,
    onSuccess: (res) => {
      invalidate();
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

/** Phí mở phòng của phòng đang chờ duyệt (người tạo / admin) */
export function useRoomFee(roomId: number, enabled: boolean) {
  return useQuery({ queryKey: [GET_ROOM_FEE, roomId], queryFn: () => roomFeeApis.fee(roomId), select: (r) => r.data.data, enabled });
}

export function useClaimRoomFee(cb?: MutationCallbacks) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: roomFeeApis.claim,
    onSuccess: () => {
      invalidate();
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}

export function usePendingRooms(enabled: boolean) {
  return useQuery({ queryKey: [GET_PENDING_ROOMS], queryFn: roomFeeApis.pending, select: (r) => r.data.data, enabled, refetchInterval: 30_000 });
}

export function useApproveRoom(cb?: MutationCallbacks) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: roomFeeApis.approve,
    onSuccess: () => {
      invalidate();
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}

export function useAdminRoomFee(enabled: boolean) {
  return useQuery({ queryKey: [GET_ADMIN_ROOM_FEE], queryFn: roomFeeApis.adminFee, select: (r) => r.data.data, enabled });
}

export function useSetRoomFeeAccount(cb?: MutationCallbacks) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: roomFeeApis.setFeeAccount,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [GET_ADMIN_ROOM_FEE] });
      qc.invalidateQueries({ queryKey: [GET_ROOM_FEE_QUOTE] });
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}

export function useSetRoomFee(cb?: MutationCallbacks) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: roomFeeApis.setAdminFee,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [GET_ADMIN_ROOM_FEE] });
      qc.invalidateQueries({ queryKey: [GET_ROOM_FEE_QUOTE] });
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}
