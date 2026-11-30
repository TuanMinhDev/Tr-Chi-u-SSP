import {
  IconAlertTriangle,
  IconArrowBackUp,
  IconBuildingBank,
  IconCamera,
  IconCash,
  IconCircleCheck,
  IconClockCheck,
  IconGavel,
  IconPencil,
  IconPencilCog,
  IconSend,
  type Icon,
} from "@tabler/icons-react";
import type { IHistoryBillEntry, IHistoryEntry, IHistoryPayEntry } from "@/client/history/history.type";
import { formatVnd } from "@/lib/money";

type Person = { id: number; displayName: string } | null;

export interface EntryView {
  icon: Icon;
  color: string;
  /** Câu chính: "Lan chụp hoá đơn" */
  title: string;
  /** Số tiền bên phải (không có thì thôi) */
  amount: number | null;
  /** Gạch ngang số tiền (vd báo chưa nhận được khoản đã báo chuyển) */
  amountStruck?: boolean;
  /** Nhãn nhỏ: "Có ảnh bill", "Tiền mặt", "Nháp"… */
  badge?: { label: string; color: string };
}

/** Tên người, người xem thì gọi "Bạn" / "bạn" */
function namer(meId: number) {
  return {
    subject: (p: Person) => (!p ? "Hệ thống" : p.id === meId ? "Bạn" : p.displayName),
    object: (p: Person) => (!p ? "hệ thống" : p.id === meId ? "bạn" : p.displayName),
  };
}

function billView(e: IHistoryBillEntry, meId: number): EntryView {
  const { subject } = namer(meId);
  if (e.type === "SENT") {
    const debtors = e.shares.filter((s) => s.userId !== e.bill.payer.id).length;
    return {
      icon: IconSend,
      color: "blue",
      title: `Chốt & gửi hoá đơn cho ${debtors} người`,
      amount: e.total,
    };
  }
  const scanned = e.imageCount > 0;
  return {
    icon: scanned ? IconCamera : IconPencil,
    color: "brand",
    title: scanned ? `${subject(e.actor)} chụp hoá đơn` : `${subject(e.actor)} tạo hoá đơn nhập tay`,
    amount: e.total > 0 ? e.total : null,
    badge: e.draft ? { label: "Nháp", color: "gray" } : undefined,
  };
}

function payView(e: IHistoryPayEntry, meId: number): EntryView {
  const { subject, object } = namer(meId);
  const actor = subject(e.actor);
  const payer = object(e.bill.payer);
  const debtor = object(e.debtor);
  const amount = e.amount;
  switch (e.type) {
    case "CLAIM":
      return { icon: IconBuildingBank, color: "brand", title: `${actor} chuyển khoản cho ${payer}`, amount, badge: { label: "Có ảnh bill", color: "brand" } };
    case "CLAIM_NO_PROOF":
      return { icon: IconBuildingBank, color: "brand", title: `${actor} chuyển khoản cho ${payer}`, amount, badge: { label: "Quên chụp bill", color: "yellow" } };
    case "CLAIM_CASH":
      return { icon: IconCash, color: "brand", title: `${actor} trả tiền mặt cho ${payer}`, amount, badge: { label: "Tiền mặt", color: "lime" } };
    case "CONFIRM":
      return { icon: IconCircleCheck, color: "teal", title: `${actor} xác nhận đã nhận tiền của ${debtor}`, amount };
    case "RECEIVE_CASH":
      return { icon: IconCash, color: "teal", title: `${actor} nhận tiền mặt từ ${debtor}`, amount, badge: { label: "Tiền mặt", color: "lime" } };
    case "AUTO_CONFIRM":
      return { icon: IconClockCheck, color: "teal", title: `Tự duyệt tiền ${debtor} trả ${payer}`, amount };
    case "REJECT":
      return { icon: IconAlertTriangle, color: "grape", title: `${actor} báo chưa nhận được tiền của ${debtor}`, amount, amountStruck: true };
    case "REFUND_SENT":
      return { icon: IconArrowBackUp, color: "teal", title: `${actor} hoàn tiền thừa cho ${debtor}`, amount };
    case "ADMIN_RESOLVE":
      return { icon: IconGavel, color: "orange", title: `Admin ${object(e.actor)} xử lý khoản của ${debtor}`, amount, badge: { label: "Đã nhận tổng", color: "orange" } };
    case "BILL_REVISED":
      return { icon: IconPencilCog, color: "orange", title: `Admin ${object(e.actor)} sửa phần của ${debtor}`, amount, badge: { label: "Phần mới", color: "orange" } };
  }
}

export function entryView(e: IHistoryEntry, meId: number): EntryView {
  return e.source === "bill" ? billView(e, meId) : payView(e, meId);
}

/** Người trả quán + phần từng người lúc chốt: "Lan trả quán · Hùng 45.000đ · Mai 50.000đ" */
export function sentBreakdown(e: IHistoryBillEntry, meId: number): string {
  const { subject, object } = namer(meId);
  const parts = e.shares
    .filter((s) => s.userId !== e.bill.payer.id)
    .map((s) => `${object({ id: s.userId, displayName: s.displayName })} ${formatVnd(s.amount)}`);
  return [`${subject(e.bill.payer)} trả quán`, ...parts].join(" · ");
}

/** Thống kê một ngày: "2 hoá đơn · 5 lần trả tiền" */
export function daySummary(entries: IHistoryEntry[]): string {
  const bills = entries.filter((e) => e.source === "bill" && e.type === "SCAN").length;
  // Trả gộp nhiều hoá đơn chỉ tính là một lần trả
  const payments = new Set(
    entries
      .filter((e) => e.source === "share" && (e.type === "CLAIM" || e.type === "CLAIM_NO_PROOF" || e.type === "CLAIM_CASH" || e.type === "RECEIVE_CASH"))
      .map((e) => (e.source === "share" && e.batch ? e.batch.id : e.key)),
  ).size;
  const parts = [bills > 0 && `${bills} hoá đơn`, payments > 0 && `${payments} lần trả tiền`].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : `${entries.length} hoạt động`;
}
