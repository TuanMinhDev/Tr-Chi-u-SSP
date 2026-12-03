import { z } from "zod";
import { isValidIsoDate } from "@/lib/date";

const MAX_MONEY = 1_000_000_000;
const money = z.number().int("Số tiền phải là số nguyên").min(0, "Số tiền không được âm").max(MAX_MONEY);
const userId = z.number().int().positive();
const portions = z.number().int().min(1, "Tối thiểu 1 phần").max(99, "Tối đa 99 phần");

const itemSchema = z.object({
  name: z.string().trim().min(1, "Nhập tên món").max(150, "Tên món quá dài"),
  quantity: z.number().int().min(1, "Số lượng tối thiểu 1").max(999),
  unitPrice: money,
  amount: money,
  /** Giá gạch cả dòng trên đơn (0 = không có) — chỉ để hiện, không dùng để chia */
  listPrice: money.default(0),
  /** Giá món thực (giá nhỏ) cả dòng, trước ship / ưu đãi chung (0 = không rõ) — chỉ để hiện */
  salePrice: money.default(0),
  /** Số phần chia được: "Combo 2 ly" = 2 */
  portions: portions.default(1),
  /** Tên người trên đơn hàng nhóm Grab (để nhắc ghép với thành viên) */
  personName: z.string().trim().max(100).nullable().default(null),
  /** Ai lấy món này, mấy phần (chia theo món). Để trống = cả nhóm */
  eaters: z.array(z.object({ userId, portions })).max(100).default([]),
});

const extraSchema = z.object({
  name: z.string().trim().min(1, "Nhập tên phụ phí / giảm giá").max(100),
  /** Dương: VAT, phí dịch vụ, ship. Âm: giảm giá, voucher */
  amount: z.number().int("Số tiền phải là số nguyên").min(-MAX_MONEY).max(MAX_MONEY),
});

/** Một chuyến xe (Grab Bike/Car): ảnh hoá đơn xe + số tiền, chia đều cho người đi chuyến đó */
const rideSchema = z.object({
  name: z.string().trim().min(1, "Nhập tên chuyến xe").max(100),
  amount: money.min(1, "Nhập tiền xe"),
  /** Ảnh hoá đơn xe đã tải lên (bắt buộc chụp) */
  imageId: z.number().int().positive("Chụp ảnh hoá đơn xe"),
  /** Ai đi chuyến này. Để trống = cả nhóm */
  riderIds: z.array(userId).max(100).default([]),
});

/** Toàn bộ nội dung hoá đơn — lưu nháp, chốt & gửi, admin sửa đều dùng chung */
export const billPayloadSchema = z.object({
  title: z.string().trim().min(1, "Nhập tên quán").max(150, "Tên quán quá dài"),
  billDate: z.string().refine(isValidIsoDate, "Ngày không hợp lệ"),
  payerId: z.number({ error: "Chọn người đã trả tiền cho quán" }).int().positive("Chọn người đã trả tiền cho quán"),
  splitMode: z.enum(["EQUAL", "ITEMS"]),
  printedTotal: money,
  participantIds: z.array(userId).min(1, "Chọn ít nhất 1 người tham gia").max(100),
  /** Chia đều: ai trả nhiều hơn 1 phần (vd trả hộ bạn không dùng app = 2). Không có trong danh sách = 1 phần */
  participantParts: z.array(z.object({ userId, parts: portions })).max(100).default([]),
  items: z.array(itemSchema).max(200),
  /** Phụ phí / giảm giá — màn chia không còn mục này (AI chia sẵn vào từng món); giữ cho hoá đơn cũ */
  extras: z.array(extraSchema).max(50).default([]),
  /** Tiền xe đi tới quán — mỗi chuyến chia cho người đi chuyến đó */
  rides: z.array(rideSchema).max(10).default([]),
});

/** Admin sửa hoá đơn đã gửi: nội dung mới + lý do (ghi vào lịch sử, báo cho người bị đổi tiền) */
export const reviseBillSchema = z.object({
  payload: billPayloadSchema,
  reason: z.string().trim().min(3, "Ghi lý do sửa").max(300),
});

export type BillPayload = z.infer<typeof billPayloadSchema>;
