"use client";

import { notifications } from "@mantine/notifications";
import { IconBell } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { GET_BILL, GET_BILLS } from "@/client/bills/bills.api";
import { GET_HISTORY, GET_HISTORY_SUMMARY } from "@/client/history/history.api";
import { useLivePulse } from "@/client/live/live.api";
import type { ILiveNotice } from "@/client/live/live.type";
import { GET_NOTIFICATIONS } from "@/client/notifications/notifications.api";
import { GET_DISPUTES, GET_PAYMENT_SUMMARY } from "@/client/payments/payments.api";
import { GET_ROOM, GET_ROOMS } from "@/client/rooms/rooms.api";

/** Dữ liệu đổi theo thanh toán / hoá đơn — có gì mới thì tải lại (chỉ màn đang mở tải ngay, màn khác tải khi mở) */
const LIVE_KEYS = [GET_PAYMENT_SUMMARY, GET_BILL, GET_BILLS, GET_ROOMS, GET_ROOM, GET_NOTIFICATIONS, GET_HISTORY, GET_HISTORY_SUMMARY, GET_DISPUTES];

type Router = ReturnType<typeof useRouter>;

/** Thông báo mới bật lên ngay (vd "Minh đã nhận 45.000đ…"); bấm vào là mở hoá đơn */
function showNotice(notice: ILiveNotice, router: Router) {
  const id = `live-${notice.id}`;
  notifications.show({
    id,
    message: notice.message,
    icon: <IconBell size={18} />,
    color: "brand",
    autoClose: 8000,
    style: notice.billId ? { cursor: "pointer" } : undefined,
    onClick: (e) => {
      // Bấm nút X để tắt thì không mở hoá đơn
      if (!notice.billId || (e.target as HTMLElement).closest("button")) return;
      notifications.hide(id);
      router.push(`/bills/${notice.billId}`);
    },
  });
}

/**
 * Cập nhật trực tiếp cho mọi màn: ai báo đã trả, ai được xác nhận "Đã nhận", hoá đơn mới / sửa / xong.
 * Nhịp đổi → tải lại dữ liệu liên quan + bật thông báo mới. Không hiện gì trên màn.
 */
export function LiveSync() {
  const pulse = useLivePulse().data;
  const qc = useQueryClient();
  const router = useRouter();
  const seen = useRef<{ stamp: string; noticeId: number } | null>(null);

  useEffect(() => {
    if (!pulse) return;
    const last = seen.current;
    seen.current = { stamp: pulse.stamp, noticeId: Math.max(last?.noticeId ?? 0, pulse.latest[0]?.id ?? 0) };
    // Lần đầu mở app: chỉ ghi mốc, không bật lại thông báo cũ
    if (!last || last.stamp === pulse.stamp) return;
    for (const key of LIVE_KEYS) qc.invalidateQueries({ queryKey: [key] });
    const fresh = pulse.latest.filter((n) => n.id > last.noticeId).reverse();
    for (const notice of fresh) showNotice(notice, router);
  }, [pulse, qc, router]);

  return null;
}
