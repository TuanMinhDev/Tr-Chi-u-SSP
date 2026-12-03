"use client";

import { Alert, Badge, Card, Divider, Group, Stack, Text } from "@mantine/core";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useFormContext, useWatch } from "react-hook-form";
import type { BillFormValues, IRoomMemberOfBill } from "@/client/bills/bills.type";
import { formatVnd } from "@/lib/money";
import { useSplitPreview } from "./useSplitPreview";

/**
 * Xem trước mỗi người trả bao nhiêu — cập nhật ngay khi sửa món / người.
 * Chia đều: số tiền từng người đã hiện cạnh nút số phần ở mục Món → chỉ còn tổng chia + người trả quán nhận lại bao nhiêu.
 */
export function SplitPreview({ members }: { members: IRoomMemberOfBill[] }) {
  const { result, error, printedTotal, payerId, rideTotal } = useSplitPreview();
  const nameOf = (id: number) => members.find((m) => m.id === id)?.displayName ?? `#${id}`;
  const { control } = useFormContext<BillFormValues>();
  const splitMode = useWatch({ control, name: "splitMode" });
  const equal = splitMode === "EQUAL";

  if (error || !result) {
    return (
      <Alert color="gray" radius="lg" title="Chưa chia được">
        {error}
      </Alert>
    );
  }

  // Tổng in trên hoá đơn là của quán → so với tổng các món, không tính tiền xe
  const billLines = result.grandTotal - rideTotal;
  const mismatch = printedTotal > 0 && printedTotal !== billLines;

  return (
    <Card>
      <Stack gap="sm">
        {equal ? (
          <Group justify="space-between">
            <Text fw={700}>Tổng chia</Text>
            <Text fw={800} size="lg" className="tabular-nums">
              {formatVnd(result.grandTotal)}
            </Text>
          </Group>
        ) : (
          <Group justify="space-between" align="flex-end">
            <Text fw={700}>Mỗi người trả</Text>
            <div style={{ textAlign: "right" }}>
              <Text size="xs" c="dimmed">
                Tổng chia
              </Text>
              <Text fw={800} size="lg" className="tabular-nums">
                {formatVnd(result.grandTotal)}
              </Text>
            </div>
          </Group>
        )}

        {mismatch && (
          <Alert color="yellow" radius="md" p="sm" icon={<IconAlertTriangle size={18} />}>
            <Text size="sm">
              Tổng các món ({formatVnd(billLines)}) lệch tổng trên hoá đơn ({formatVnd(printedTotal)}) —{" "}
              {formatVnd(Math.abs(billLines - printedTotal))}. Kiểm tra lại món hoặc phụ phí nhé.
            </Text>
          </Alert>
        )}

        {!equal && (
          <Stack gap={0}>
            {result.shares.map((share, index) => {
              const isPayer = share.userId === payerId;
              const extras = Math.round(share.extrasAmount);
              return (
                <div key={share.userId}>
                  {index > 0 && <Divider color="var(--app-border)" />}
                  <Group justify="space-between" wrap="nowrap" py={10}>
                    <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                      <UserAvatar userId={share.userId} name={nameOf(share.userId)} size={36} />
                      <div style={{ minWidth: 0 }}>
                        <Text fw={600} lineClamp={1}>
                          {nameOf(share.userId)}
                        </Text>
                        <Text size="xs" c="dimmed" className="tabular-nums">
                          {isPayer && (
                            <Badge size="xs" color="brand" mr={6} style={{ verticalAlign: 1 }}>
                              Trả quán
                            </Badge>
                          )}
                          Món {formatVnd(Math.round(share.itemsAmount))}
                          {extras !== 0 && ` · ${extras > 0 ? "+" : "−"}${formatVnd(Math.abs(extras))}`}
                        </Text>
                      </div>
                    </Group>
                    <Text fw={800} size="lg" className="tabular-nums" c={isPayer ? "dimmed" : undefined} style={{ whiteSpace: "nowrap" }}>
                      {formatVnd(share.amount)}
                    </Text>
                  </Group>
                </div>
              );
            })}
          </Stack>
        )}

        <Text size="sm" c="dimmed" ta="center">
          {nameOf(payerId)} sẽ nhận lại <b>{formatVnd(result.toCollect)}</b> · đúng đến từng đồng
        </Text>
      </Stack>
    </Card>
  );
}
