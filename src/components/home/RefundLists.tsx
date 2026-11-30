"use client";

import { Button, Card, Group, Image, Stack, Text } from "@mantine/core";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import Link from "next/link";
import { showSuccess } from "@/client/api";
import { useShareAction } from "@/client/payments/payments.api";
import type { IRefundToGet, IRefundToSend } from "@/client/payments/payments.type";
import { formatVnd } from "@/lib/money";

/** Tôi là người trả quán, có người trả thừa → quét QR hoàn lại rồi bấm "Đã hoàn" */
export function RefundsToSend({ items }: { items: IRefundToSend[] }) {
  const action = useShareAction({ onSuccess: () => showSuccess("Đã ghi nhận hoàn tiền") });
  return (
    <Stack gap="sm" className="tc-stagger">
      {items.map((r) => (
        <Card key={r.shareId} padding="sm">
          <Group justify="space-between" wrap="nowrap" align="flex-start">
            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
              {r.qrUrl ? <Image src={r.qrUrl} alt="QR hoàn tiền" w={64} h={64} fit="contain" /> : <UserAvatar userId={r.user.id} name={r.user.displayName} />}
              <div style={{ minWidth: 0 }}>
                <Text size="sm" fw={600}>
                  Hoàn {r.user.displayName}
                </Text>
                <Text component={Link} href={`/bills/${r.billId}`} size="xs" c="dimmed" lineClamp={1}>
                  {r.billTitle}
                </Text>
              </div>
            </Group>
            <Stack gap={6} align="flex-end">
              <Text fw={800} c="blue.8" className="tabular-nums">
                {formatVnd(r.amount)}
              </Text>
              <Button size="compact-sm" color="blue" loading={action.isPending && action.variables?.id === r.shareId} onClick={() => action.mutate({ id: r.shareId, action: "refund" })}>
                Đã hoàn
              </Button>
            </Stack>
          </Group>
        </Card>
      ))}
    </Stack>
  );
}

/** Tôi trả thừa → chờ người trả quán hoàn lại */
export function RefundsToGet({ items }: { items: IRefundToGet[] }) {
  return (
    <Stack gap="sm" className="tc-stagger">
      {items.map((r) => (
        <Card key={r.shareId} component={Link} href={`/bills/${r.billId}`} padding="sm" className="tc-press" style={{ textDecoration: "none" }}>
          <Group justify="space-between" wrap="nowrap">
            <div style={{ minWidth: 0 }}>
              <Text size="sm" fw={600}>
                {r.payer} hoàn lại cho bạn
              </Text>
              <Text size="xs" c="dimmed" lineClamp={1}>
                {r.billTitle}
              </Text>
            </div>
            <Text fw={800} c="blue.8" className="tabular-nums">
              {formatVnd(r.amount)}
            </Text>
          </Group>
        </Card>
      ))}
    </Stack>
  );
}
