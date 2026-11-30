"use client";

import { Card, Divider, Group, Progress, Stack, Text } from "@mantine/core";
import { Fragment, useState } from "react";
import { showSuccess } from "@/client/api";
import type { IBillDetail, IBillShare } from "@/client/bills/bills.type";
import { useLiveOffline } from "@/client/live/live.api";
import { useShareAction } from "@/client/payments/payments.api";
import { LiveDot } from "@/components/LiveDot";
import { RejectSheet } from "./RejectSheet";
import { ResolveSheet } from "./ResolveSheet";
import { ShareRow } from "./ShareRow";

/**
 * Ai trả bao nhiêu, đã trả chưa — tự cập nhật trực tiếp (ai báo trả / được duyệt là mọi máy thấy ngay).
 * Người trả quán duyệt ngay tại đây; admin xử lý khi có sai sót.
 */
export function ShareList({ bill }: { bill: IBillDetail }) {
  const action = useShareAction({
    onSuccess: ({ action: a }) =>
      showSuccess(a === "refund" ? "Đã ghi nhận hoàn tiền" : a === "cash" ? "Đã ghi nhận tiền mặt" : "Đã xác nhận nhận tiền"),
  });
  const offline = useLiveOffline();
  const [rejecting, setRejecting] = useState<IBillShare | null>(null);
  const [resolving, setResolving] = useState<IBillShare | null>(null);

  const others = bill.shares.filter((s) => s.userId !== bill.payer.id);
  const done = others.filter((s) => s.status === "CONFIRMED").length;

  return (
    <Card>
      <Stack gap="sm">
        <Group justify="space-between">
          <Group gap="sm">
            <Text fw={700}>Mọi người</Text>
            {bill.status === "SENT" && <LiveDot offline={offline} />}
          </Group>
          <Text size="sm" c="dimmed">
            {done}/{others.length} đã xong
          </Text>
        </Group>
        {others.length > 0 && <Progress value={(done / others.length) * 100} color="teal" size="sm" radius="xl" />}

        <Stack gap={0}>
          {bill.shares.map((share, index) => (
            <Fragment key={share.id}>
              {index > 0 && <Divider color="var(--app-border)" />}
              <ShareRow
                bill={bill}
                share={share}
                busy={action.isPending && action.variables?.id === share.id}
                onAction={(a) => action.mutate({ id: share.id, action: a })}
                onReject={() => setRejecting(share)}
                onResolve={() => setResolving(share)}
              />
            </Fragment>
          ))}
        </Stack>
      </Stack>
      <RejectSheet share={rejecting} onClose={() => setRejecting(null)} />
      <ResolveSheet share={resolving} onClose={() => setResolving(null)} />
    </Card>
  );
}
