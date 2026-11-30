"use client";

import { ActionIcon } from "@mantine/core";
import { IconShare } from "@tabler/icons-react";
import { showSuccess } from "@/client/api";
import type { IBillDetail } from "@/client/bills/bills.type";
import { copyText } from "@/lib/copyText";
import { formatDate } from "@/lib/date";
import { formatVnd } from "@/lib/money";

/** Nội dung gửi vào nhóm Zalo / Messenger */
function shareText(bill: IBillDetail, url: string): string {
  const lines = bill.shares
    .filter((s) => s.userId !== bill.payer.id && s.amount > 0)
    .map((s) => `• ${s.displayName}: ${formatVnd(s.amount)}${s.status === "CONFIRMED" ? " ✅" : ""}`);
  const bank = bill.payer.bank;
  return [
    `🍵 ${bill.title} — ${formatDate(bill.billDate)}`,
    `Tổng ${formatVnd(bill.total)} · ${bill.payer.displayName} đã trả quán`,
    "",
    ...lines,
    "",
    bank ? `CK: ${bank.shortName} ${bank.accountNo} (${bank.accountName})` : "",
    `Quét QR trả tiền: ${url}`,
  ]
    .filter((line, i, arr) => line !== "" || arr[i - 1] !== "")
    .join("\n");
}

/** Chia sẻ bảng chia tiền: điện thoại mở bảng chia sẻ (Zalo, Messenger…), máy tính thì chép vào clipboard */
export function ShareButton({ bill }: { bill: IBillDetail }) {
  const onShare = async () => {
    const url = `${window.location.origin}/bills/${bill.id}`;
    const text = shareText(bill, url);
    if (navigator.share) {
      try {
        await navigator.share({ title: bill.title, text });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    copyText(text);
    showSuccess("Đã chép — dán vào nhóm Zalo nhé");
  };

  return (
    <ActionIcon variant="light" size="lg" radius="xl" onClick={onShare} aria-label="Chia sẻ vào nhóm">
      <IconShare size={20} />
    </ActionIcon>
  );
}
