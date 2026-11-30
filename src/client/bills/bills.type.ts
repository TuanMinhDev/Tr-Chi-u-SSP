import type { z } from "zod";
import type { toBillDetail, toBillSummary } from "@/server/services/billView";
import type { billPayloadSchema } from "@/server/validators/bills";

export type IBillSummary = ReturnType<typeof toBillSummary>;
export type IBillDetail = ReturnType<typeof toBillDetail>;
export type IBillShare = IBillDetail["shares"][number];
export type IShareEvent = IBillShare["events"][number];
export type IBillStatus = IBillDetail["status"];
export type IShareStatus = IBillShare["status"];
/** Người chọn được trong màn sửa hoá đơn (`left`: đã rời phòng / bị khoá nhưng đã có trong hoá đơn) */
export type IRoomMemberOfBill = IBillDetail["people"][number];

/** Nội dung hoá đơn gửi lên khi lưu nháp / chốt & gửi / admin sửa */
export type BillPayload = z.input<typeof billPayloadSchema>;
export type BillFormValues = z.input<typeof billPayloadSchema>;

export type SaveBillPayload = { id: number; payload: BillPayload };
export type ReviseBillPayload = SaveBillPayload & { reason: string };

/** Kết quả chụp hoá đơn xe: ảnh đã lưu + AI đọc tên dịch vụ, số tiền (error khi AI đọc hỏng) */
export type IRideScan = { imageId: number; name: string; amount: number; error: string | null };
export type IBillRide = IBillDetail["rides"][number];
