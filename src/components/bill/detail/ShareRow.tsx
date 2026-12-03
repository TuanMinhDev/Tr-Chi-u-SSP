"use client";

import { Anchor, Button, Collapse, Group, Image, Stack, Text } from "@mantine/core";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { useDisclosure } from "@mantine/hooks";
import { IconCash, IconGavel } from "@tabler/icons-react";
import type { IBillDetail, IBillShare } from "@/client/bills/bills.type";
import type { ShareAction } from "@/client/payments/payments.type";
import { useFlashOnChange } from "@/components/Flash";
import { formatVnd } from "@/lib/money";
import { ShareStatusBadge } from "../StatusBadge";
import { ProofImage } from "./ProofImage";
import { ShareTimeline } from "./ShareTimeline";

interface Props {
  bill: IBillDetail;
  share: IBillShare;
  busy: boolean;
  onAction: (action: ShareAction) => void;
  onReject: () => void;
  onResolve: () => void;
}

/** Một người: số tiền, đã trả, trạng thái + nút cho người trả quán / admin + lịch sử */
export function ShareRow({ bill, share, busy, onAction, onReject, onResolve }: Props) {
  const [historyOpened, history] = useDisclosure(false);
  const flashRef = useFlashOnChange<HTMLDivElement>(`${share.status}:${share.paidAmount}:${share.claimAmount}`);
  const isPayerShare = share.userId === bill.payer.id;
  const canReview = (bill.isPayer || bill.isAdmin) && bill.status !== "DRAFT" && !isPayerShare;
  const lastClaim =
    share.status === "CLAIMED"
      ? [...share.events].reverse().find((e) => e.type === "CLAIM" || e.type === "CLAIM_NO_PROOF" || e.type === "CLAIM_CASH")
      : undefined;

  return (
    <div ref={flashRef} style={{ padding: "10px 8px", margin: "0 -8px", borderRadius: 10 }}>
      <Group justify="space-between" wrap="nowrap" align="flex-start">
        <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
          <UserAvatar userId={share.userId} name={share.displayName} size={36} />
          <div style={{ minWidth: 0 }}>
            <Text fw={600} lineClamp={1}>
              {share.displayName}
              {bill.splitMode === "EQUAL" && share.parts > 1 && (
                <Text span size="sm" c="brand.7" fw={700}>
                  {" "}
                  · {share.parts} phần
                </Text>
              )}
            </Text>
            {isPayerShare ? (
              <Text size="xs" c="brand.7" fw={600}>
                Đã trả quán
              </Text>
            ) : (
              <ShareStatusBadge status={share.status} size="xs" />
            )}
          </div>
        </Group>
        <Stack gap={0} align="flex-end">
          <Text fw={700} className="tabular-nums" c={isPayerShare ? "dimmed" : undefined}>
            {formatVnd(share.amount)}
          </Text>
          {!isPayerShare && share.paidAmount > 0 && share.outstanding !== 0 && (
            <Text size="xs" c="dimmed" className="tabular-nums">
              đã trả {formatVnd(share.paidAmount)}
            </Text>
          )}
        </Stack>
      </Group>

      {canReview && share.status === "CLAIMED" && (
        <Stack gap={6} mt={8}>
          <Group gap="xs" wrap="nowrap">
            {lastClaim?.hasImage && <ProofImage eventId={lastClaim.id} size={48} />}
            <Text size="sm" c="dimmed">
              {lastClaim?.type === "CLAIM_CASH" ? "💵 Báo đã trả tiền mặt " : "Báo đã chuyển "}
              <b>{formatVnd(share.claimAmount ?? 0)}</b>
              {lastClaim?.type === "CLAIM_NO_PROOF" ? " (quên chụp bill)" : lastClaim?.hasImage ? " — bấm ảnh để xem bill" : ""}
            </Text>
          </Group>
          <Group gap={6} justify="flex-end">
            <Button size="compact-sm" variant="subtle" color="grape" onClick={onReject}>
              Chưa nhận được
            </Button>
            <Button size="compact-sm" color="teal" loading={busy} onClick={() => onAction("confirm")}>
              Đã nhận
            </Button>
          </Group>
        </Stack>
      )}

      {canReview && (share.status === "PENDING" || share.status === "DISPUTED") && share.outstanding > 0 && (
        <Group mt={8} gap={6} justify="flex-end">
          <Button size="compact-sm" variant="default" leftSection={<IconCash size={14} />} loading={busy} onClick={() => onAction("cash")}>
            Nhận tiền mặt
          </Button>
          <Button size="compact-sm" variant="light" color="teal" loading={busy} onClick={() => onAction("confirm")}>
            Đã nhận CK {formatVnd(share.outstanding)}
          </Button>
        </Group>
      )}

      {canReview && share.status === "REFUND" && (
        <Group mt={8} gap="sm" wrap="nowrap" justify="space-between">
          {share.refundQrUrl && <Image src={share.refundQrUrl} alt="QR hoàn tiền" w={72} h={72} fit="contain" />}
          <Stack gap={4} align="flex-end">
            <Text size="xs" c="blue.8">
              Cần hoàn lại {formatVnd(-share.outstanding)} cho {share.displayName}
            </Text>
            <Button size="compact-sm" color="blue" loading={busy} onClick={() => onAction("refund")}>
              Đã hoàn
            </Button>
          </Stack>
        </Group>
      )}

      <Group gap="md" mt={6}>
        {share.events.length > 0 && (
          <Anchor size="xs" component="button" type="button" onClick={history.toggle}>
            {historyOpened ? "Ẩn lịch sử" : `Lịch sử (${share.events.length})`}
          </Anchor>
        )}
        {bill.isAdmin && !isPayerShare && bill.status !== "DRAFT" && (
          <Anchor size="xs" component="button" type="button" c="orange.8" onClick={onResolve}>
            <IconGavel size={12} style={{ verticalAlign: -1 }} /> Admin xử lý
          </Anchor>
        )}
      </Group>
      <Collapse expanded={historyOpened}>
        <ShareTimeline events={share.events} />
      </Collapse>
    </div>
  );
}
