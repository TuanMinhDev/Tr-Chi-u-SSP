"use client";

import { Button, Group, Modal, Stack, Text, Textarea } from "@mantine/core";
import { IconDeviceFloppy } from "@tabler/icons-react";
import { useState } from "react";
import type { IBillDetail } from "@/client/bills/bills.type";
import { formatVnd } from "@/lib/money";
import { useSplitPreview } from "./useSplitPreview";

interface Props {
  bill: IBillDetail;
  opened: boolean;
  loading: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

/** Admin sửa hoá đơn đã gửi: xem ai bị đổi số tiền, ghi lý do rồi lưu */
export function ReviseConfirmModal({ bill, opened, loading, onClose, onConfirm }: Props) {
  const [reason, setReason] = useState("");
  const { result } = useSplitPreview();
  const before = new Map(bill.shares.map((s) => [s.userId, s]));
  const nameOf = (id: number) => bill.people.find((m) => m.id === id)?.displayName ?? before.get(id)?.displayName ?? `#${id}`;

  const after = new Map(result?.shares.map((s) => [s.userId, s.amount]));
  const ids = [...new Set([...before.keys(), ...after.keys()])];
  const changes = ids
    .map((id) => ({
      id,
      old: before.get(id)?.amount ?? 0,
      next: after.get(id) ?? 0,
      paid: before.get(id)?.paidAmount ?? 0,
      /** Đang báo chuyển chờ duyệt: duyệt xong mới tính còn nợ / hoàn lại */
      claim: before.get(id)?.status === "CLAIMED" ? (before.get(id)?.claimAmount ?? 0) : null,
    }))
    .filter((c) => c.old !== c.next);

  return (
    <Modal opened={opened} onClose={onClose} title="Lưu thay đổi hoá đơn đã gửi?" size="md">
      <Stack gap="md">
        {changes.length === 0 ? (
          <Text size="sm">Không ai bị đổi số tiền.</Text>
        ) : (
          <Stack gap={6}>
            {changes.map((c) => {
              const left = c.next - c.paid;
              return (
                <Text key={c.id} size="sm">
                  <b>{nameOf(c.id)}</b>: {formatVnd(c.old)} → <b>{formatVnd(c.next)}</b>
                  <Text span c="dimmed">
                    {" "}
                    (
                    {c.claim !== null
                      ? `đang chờ duyệt báo chuyển ${formatVnd(c.claim)} — duyệt xong app tự tính còn nợ / hoàn lại`
                      : left > 0
                        ? `còn nợ ${formatVnd(left)}`
                        : left < 0
                          ? `hoàn lại ${formatVnd(-left)}`
                          : "đã đủ"}
                    )
                  </Text>
                </Text>
              );
            })}
          </Stack>
        )}
        <Textarea
          label="Lý do sửa"
          placeholder="VD: Lan chọn nhầm combo của Hùng"
          value={reason}
          onChange={(e) => setReason(e.currentTarget.value)}
          autosize
          minRows={2}
          required
        />
        <Group grow>
          <Button variant="default" onClick={onClose}>
            Xem lại
          </Button>
          <Button leftSection={<IconDeviceFloppy size={18} />} loading={loading} disabled={reason.trim().length < 3} onClick={() => onConfirm(reason.trim())}>
            Lưu & báo mọi người
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
