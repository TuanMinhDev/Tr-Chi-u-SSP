"use client";

import { Alert, Button, Text } from "@mantine/core";
import { IconCircleCheck, IconClockHour4, IconMoodConfused, IconReceiptRefund, IconSend } from "@tabler/icons-react";
import { useState } from "react";
import type { IBillDetail } from "@/client/bills/bills.type";
import type { ClaimMethod } from "@/client/payments/payments.type";
import { Confetti } from "@/components/Confetti";
import { useFlashOnChange } from "@/components/Flash";
import { formatDateTime } from "@/lib/date";
import { formatVnd } from "@/lib/money";
import { ClaimSheet } from "./ClaimSheet";
import classes from "./Pay.module.css";
import { VietQrCard } from "./VietQrCard";

type MyShare = NonNullable<IBillDetail["myShare"]>;

/**
 * Phần của tôi: còn nợ bao nhiêu + QR + "Tôi đã chuyển khoản" (gửi bill) / "Tôi quên chụp bill" / "Trả tiền mặt".
 * Người nhận bấm "Đã nhận" ở máy họ → thẻ đổi sang "Xong rồi!" + pháo giấy ngay trên máy tôi.
 */
export function MyShareCard({ share, payer, parts = 1 }: { share: MyShare; payer: IBillDetail["payer"]; /** Chia đều: trả mấy phần */ parts?: number }) {
  const [claimMode, setClaimMode] = useState<ClaimMethod | null>(null);
  const canPay = (share.status === "PENDING" || share.status === "DISPUTED") && share.outstanding > 0;
  const lastClaim = [...share.events].reverse().find((e) => e.type === "CLAIM" || e.type === "CLAIM_NO_PROOF" || e.type === "CLAIM_CASH");
  const claimedCash = share.status === "CLAIMED" && lastClaim?.type === "CLAIM_CASH";
  const flashRef = useFlashOnChange<HTMLElement>(share.status, "ring");

  // Vừa được xác nhận trong lúc đang mở trang (máy người nhận bấm "Đã nhận") → bắn pháo giấy
  const [seenStatus, setSeenStatus] = useState(share.status);
  const [party, setParty] = useState(0);
  if (seenStatus !== share.status) {
    setSeenStatus(share.status);
    if (share.status === "CONFIRMED") setParty((n) => n + 1);
  }

  return (
    <section ref={flashRef} className={classes.payCard} data-quiet={canPay ? undefined : true} aria-label="Phần của bạn">
      {party > 0 && <Confetti key={party} active />}
        <div>
          <span className={classes.payLabel}>
            {parts > 1 ? `Phần của bạn (${parts} phần)` : "Phần của bạn"}
            {canPay && ` · chuyển cho ${payer.displayName}`}
          </span>
          <span className={classes.payAmount} style={share.status === "CONFIRMED" ? { color: "var(--app-teal)" } : undefined}>
            {formatVnd(canPay ? share.outstanding : share.amount)}
          </span>
          {share.paidAmount > 0 && share.outstanding !== 0 && (
            <Text size="sm" c="dimmed">
              Phải trả {formatVnd(share.amount)} · đã trả {formatVnd(share.paidAmount)}
            </Text>
          )}
        </div>

        {share.status === "DISPUTED" && (
          <Alert color="grape" radius="md" icon={<IconMoodConfused size={20} />} title={`${payer.displayName} chưa nhận được tiền`}>
            {share.lastRejectNote ? `“${share.lastRejectNote}”. ` : ""}Kiểm tra lại rồi gửi lại bill, hoặc nhờ admin xử lý.
          </Alert>
        )}

        {canPay && (
          <>
            {share.qrUrl && payer.bank ? (
              <VietQrCard qrUrl={share.qrUrl} bank={payer.bank} amount={share.outstanding} note={share.note} />
            ) : (
              <Alert color="yellow" radius="md">
                {payer.displayName} chưa khai báo tài khoản ngân hàng — hỏi trực tiếp nhé.
              </Alert>
            )}
            <div className={classes.payActions}>
              <Button size="md" leftSection={<IconSend size={18} />} onClick={() => setClaimMode("proof")}>
                Tôi đã chuyển khoản
              </Button>
              <Button size="md" variant="default" onClick={() => setClaimMode("noProof")}>
                Quên chụp bill
              </Button>
              <Button size="md" variant="default" onClick={() => setClaimMode("cash")}>
                Tiền mặt
              </Button>
            </div>
          </>
        )}

        {share.status === "CLAIMED" && (
          <Alert
            color="yellow"
            radius="md"
            icon={<IconClockHour4 size={20} />}
            title={`${claimedCash ? "Đã báo trả tiền mặt" : "Đã báo chuyển"} ${formatVnd(share.claimAmount ?? 0)}`}
          >
            Chờ {payer.displayName} duyệt.
            {share.autoConfirmAt && ` Không ai bấm thì tự duyệt lúc ${formatDateTime(share.autoConfirmAt)}.`}
          </Alert>
        )}

        {share.status === "REFUND" && (
          <Alert color="blue" radius="md" icon={<IconReceiptRefund size={20} />} title={`Bạn được hoàn ${formatVnd(-share.outstanding)}`}>
            Bạn đã trả thừa — {payer.displayName} sẽ chuyển lại cho bạn.
          </Alert>
        )}

        {share.status === "CONFIRMED" && (
          <Alert color="teal" radius="md" icon={<IconCircleCheck size={20} className="tc-pop" />} title="Xong rồi!">
            {payer.displayName} đã nhận đủ tiền của bạn.
          </Alert>
        )}

      <ClaimSheet
        opened={claimMode !== null}
        onClose={() => setClaimMode(null)}
        shareId={share.id}
        outstanding={share.outstanding}
        payerName={payer.displayName}
        method={claimMode ?? "proof"}
      />
    </section>
  );
}
