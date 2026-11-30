import type { listDisputes } from "@/server/services/disputes";
import type { paymentSummary } from "@/server/services/payments";

export type IPaymentSummary = Awaited<ReturnType<typeof paymentSummary>>;
export type IToPay = IPaymentSummary["toPay"][number];
export type IToReceive = IPaymentSummary["toReceive"][number];
/** Trả gộp cho một người: các khoản còn trả được + tổng + mã QR tổng */
export type IPayTo = IPaymentSummary["payTo"][number];
export type IRefundToSend = IPaymentSummary["refundsToSend"][number];
export type IRefundToGet = IPaymentSummary["refundsToGet"][number];
export type IDispute = Awaited<ReturnType<typeof listDisputes>>[number];

/** Người trả quán: "Đã nhận" / "Nhận tiền mặt" (trực tiếp) / "Đã hoàn tiền thừa" */
export type ShareAction = "confirm" | "cash" | "refund";

/** Cách người nợ trả: chuyển khoản kèm ảnh bill · chuyển khoản quên chụp bill · tiền mặt */
export type ClaimMethod = "proof" | "noProof" | "cash";
export type ClaimPayload = { id: number; amount: number; method: ClaimMethod; image: File | null };
export type ClaimManyPayload = { shareIds: number[]; method: ClaimMethod; image: File | null };
export type RejectPayload = { id: number; reason: string };
export type ResolvePayload = { id: number; paidAmount: number; reason: string; image: File | null };
