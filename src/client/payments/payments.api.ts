import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, showError, type ApiResponse, type MutationCallbacks } from "../api";
import type {
  ClaimManyPayload,
  ClaimPayload,
  IDispute,
  IPaymentSummary,
  RejectPayload,
  ResolvePayload,
  ShareAction,
} from "./payments.type";
import { compressImage } from "../imageCompress";

export const GET_PAYMENT_SUMMARY = "payments/summary";
export const GET_DISPUTES = "admin/disputes";

const paymentsUri = {
  summary: "/payments/summary",
  share: (id: number, action: ShareAction | "claim" | "reject") => `/shares/${id}/${action}`,
  disputes: "/admin/disputes",
  resolve: (id: number) => `/admin/shares/${id}/resolve`,
};

export const paymentsApis = {
  summary: () => api.get<ApiResponse<IPaymentSummary>>(paymentsUri.summary),
  shareAction: ({ id, action }: { id: number; action: ShareAction }) =>
    api.post<ApiResponse<null>>(paymentsUri.share(id, action)),
  claim: async ({ id, amount, method, image }: ClaimPayload) => {
    const form = new FormData();
    form.append("amount", String(amount));
    form.append("method", method);
    if (image && method === "proof") form.append("image", await compressImage(image));
    return api.post<ApiResponse<null>>(paymentsUri.share(id, "claim"), form, { timeout: 60_000 });
  },
  claimMany: async ({ shareIds, method, image }: ClaimManyPayload) => {
    const form = new FormData();
    form.append("shareIds", shareIds.join(","));
    form.append("method", method);
    if (image && method === "proof") form.append("image", await compressImage(image));
    return api.post<ApiResponse<{ count: number; total: number }>>("/shares/claim-many", form, { timeout: 60_000 });
  },
  reject: ({ id, reason }: RejectPayload) => api.post<ApiResponse<null>>(paymentsUri.share(id, "reject"), { reason }),
  /** Người trả quán nhắc một người còn nợ */
  remind: ({ userId }: { userId: number; name: string }) => api.post<ApiResponse<{ remindedAt: string }>>("/payments/remind", { userId }),
  disputes: () => api.get<ApiResponse<IDispute[]>>(paymentsUri.disputes),
  resolve: async ({ id, paidAmount, reason, image }: ResolvePayload) => {
    const form = new FormData();
    form.append("paidAmount", String(paidAmount));
    form.append("reason", reason);
    if (image) form.append("image", await compressImage(image));
    return api.post<ApiResponse<null>>(paymentsUri.resolve(id), form, { timeout: 60_000 });
  },
};

// -- Hooks --

export function useGetPaymentSummary() {
  return useQuery({
    queryKey: [GET_PAYMENT_SUMMARY],
    queryFn: paymentsApis.summary,
    select: (r) => r.data.data,
    refetchInterval: 60_000,
  });
}

export function useGetDisputes() {
  return useQuery({ queryKey: [GET_DISPUTES], queryFn: paymentsApis.disputes, select: (r) => r.data.data });
}

/** Mọi thao tác trên khoản đều ảnh hưởng trang chủ, hoá đơn, thông báo → làm mới hết */
function useShareMutation<TVars>(mutationFn: (vars: TVars) => Promise<unknown>, cb?: MutationCallbacks<TVars>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (_res, vars) => {
      qc.invalidateQueries();
      cb?.onSuccess?.(vars);
    },
    onError: cb?.onError ?? showError,
  });
}

/** "Đã nhận" / "Nhận tiền mặt" / "Đã hoàn tiền thừa" */
export const useShareAction = (cb?: MutationCallbacks<{ id: number; action: ShareAction }>) =>
  useShareMutation(paymentsApis.shareAction, cb);
/** "Tôi đã chuyển khoản" (kèm ảnh) / "Tôi quên chụp bill" / "Trả tiền mặt" */
export const useClaimShare = (cb?: MutationCallbacks<ClaimPayload>) => useShareMutation(paymentsApis.claim, cb);
/** Trả gộp mọi khoản đang nợ cùng một người (một lần chuyển khoản tổng) */
export const useClaimMany = (cb?: MutationCallbacks<ClaimManyPayload>) => useShareMutation(paymentsApis.claimMany, cb);
/** "Nhắc" một người còn nợ mình (12 giờ một lần) */
export const useRemindDebtor = (cb?: MutationCallbacks<{ userId: number; name: string }>) => useShareMutation(paymentsApis.remind, cb);
/** "Chưa nhận được" */
export const useRejectShare = (cb?: MutationCallbacks<RejectPayload>) => useShareMutation(paymentsApis.reject, cb);
/** Admin xử lý: số tiền thực nhận + lý do + ảnh */
export const useResolveShare = (cb?: MutationCallbacks<ResolvePayload>) => useShareMutation(paymentsApis.resolve, cb);
