import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, showError, type ApiResponse, type MutationCallbacks } from "../api";
import { GET_PAYMENT_SUMMARY } from "../payments/payments.api";
import { GET_ROOMS } from "../rooms/rooms.api";
import type { IBillDetail, IBillSummary, IRideScan, ReviseBillPayload, SaveBillPayload } from "./bills.type";
import { compressImage } from "../imageCompress";

export const GET_BILLS = "bills";
export const GET_BILL = "bills/detail";

const billsUri = {
  list: "/bills",
  detail: (id: number) => `/bills/${id}`,
  send: (id: number) => `/bills/${id}/send`,
  revise: (id: number) => `/bills/${id}/revise`,
  rides: (id: number) => `/bills/${id}/rides`,
};

/** Link ảnh thứ `index` của hoá đơn (dùng trực tiếp trong <img>) */
export const billImageUrl = (id: number, index: number) => `/api/bills/${id}/images/${index}`;

/** Link ảnh đính kèm trong lịch sử khoản (bill chuyển khoản / ảnh admin) */
export const shareEventImageUrl = (eventId: number) => `/api/share-events/${eventId}/image`;

export const billsApis = {
  list: (roomId?: number) => api.get<ApiResponse<IBillSummary[]>>(billsUri.list, { params: { roomId } }),
  detail: (id: number) => api.get<ApiResponse<IBillDetail>>(billsUri.detail(id)),
  createManual: (roomId: number) => api.post<ApiResponse<{ id: number }>>(billsUri.list, { roomId }),
  save: ({ id, payload }: SaveBillPayload) => api.put<ApiResponse<IBillDetail>>(billsUri.detail(id), payload),
  send: ({ id, payload }: SaveBillPayload) => api.post<ApiResponse<IBillDetail>>(billsUri.send(id), payload),
  remove: (id: number) => api.delete<ApiResponse<null>>(billsUri.detail(id)),
  addRide: async ({ id, image }: { id: number; image: File }) => {
    const form = new FormData();
    form.append("image", await compressImage(image));
    return api.post<ApiResponse<IRideScan>>(billsUri.rides(id), form, { timeout: 90_000 });
  },
  revise: ({ id, payload, reason }: ReviseBillPayload) =>
    api.post<ApiResponse<IBillDetail>>(billsUri.revise(id), { payload, reason }),
};

// -- Hooks --

export function useGetBills(roomId?: number) {
  return useQuery({
    queryKey: [GET_BILLS, roomId ?? "all"],
    queryFn: () => billsApis.list(roomId),
    select: (r) => r.data.data,
  });
}

export function useGetBill(id: number) {
  return useQuery({ queryKey: [GET_BILL, id], queryFn: () => billsApis.detail(id), select: (r) => r.data.data });
}

function useInvalidateBills() {
  const qc = useQueryClient();
  return () =>
    Promise.all([GET_BILLS, GET_BILL, GET_PAYMENT_SUMMARY, GET_ROOMS].map((key) => qc.invalidateQueries({ queryKey: [key] })));
}

export function useCreateManualBill(cb?: MutationCallbacks<{ id: number }>) {
  const invalidate = useInvalidateBills();
  return useMutation({
    mutationFn: billsApis.createManual,
    onSuccess: (res) => {
      invalidate();
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

export function useSaveBill(cb?: MutationCallbacks<IBillDetail>) {
  const invalidate = useInvalidateBills();
  return useMutation({
    mutationFn: billsApis.save,
    onSuccess: (res) => {
      invalidate();
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

export function useSendBill(cb?: MutationCallbacks<IBillDetail>) {
  const invalidate = useInvalidateBills();
  return useMutation({
    mutationFn: billsApis.send,
    onSuccess: (res) => {
      invalidate();
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

/** Admin sửa hoá đơn đã gửi → tính lại tiền + nợ */
export function useReviseBill(cb?: MutationCallbacks<IBillDetail>) {
  const invalidate = useInvalidateBills();
  return useMutation({
    mutationFn: billsApis.revise,
    onSuccess: (res) => {
      invalidate();
      cb?.onSuccess?.(res.data.data);
    },
    onError: cb?.onError ?? showError,
  });
}

export function useDeleteBill(cb?: MutationCallbacks) {
  const invalidate = useInvalidateBills();
  return useMutation({
    mutationFn: billsApis.remove,
    onSuccess: () => {
      invalidate();
      cb?.onSuccess?.();
    },
    onError: cb?.onError ?? showError,
  });
}

/** Chụp hoá đơn xe: tải ảnh lên, AI đọc số tiền → thêm chuyến xe vào form (chưa lưu) */
export function useAddRide(cb?: MutationCallbacks<IRideScan>) {
  return useMutation({
    mutationFn: billsApis.addRide,
    onSuccess: (res) => cb?.onSuccess?.(res.data.data),
    onError: cb?.onError ?? showError,
  });
}
