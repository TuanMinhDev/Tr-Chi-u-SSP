"use client";

import { Box, Button, Card, Divider, Group, Stack, Text } from "@mantine/core";
import { IconChevronRight, IconQrcode, IconReceipt } from "@tabler/icons-react";
import Link from "next/link";
import { Fragment, useState } from "react";
import type { IPayTo, IToPay } from "@/client/payments/payments.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { Flash } from "@/components/Flash";
import { formatDate } from "@/lib/date";
import { formatVnd, sum } from "@/lib/money";
import { ShareStatusBadge } from "../bill/StatusBadge";
import { PayAllSheet } from "./PayAllSheet";

/**
 * Các khoản tôi cần trả, gom theo người nhận: một thẻ chung (tổng + từng hoá đơn),
 * bấm "Thanh toán" là một mã QR tổng cho mọi hoá đơn còn nợ người đó.
 */
export function ToPayList({ items, payTo }: { items: IToPay[]; payTo: IPayTo[] }) {
  const [paying, setPaying] = useState<number | null>(null);
  const groups = payTo
    .map((group) => {
      const list = items.filter((i) => i.payer.id === group.payer.id);
      return { group, list, total: sum(list.map((i) => i.amount)) };
    })
    .filter((g) => g.list.length > 0)
    .sort((a, b) => b.group.total - a.group.total || b.total - a.total);
  const open = groups.find((g) => g.group.payer.id === paying);

  return (
    <Stack gap="sm" className="tc-stagger">
      {groups.map(({ group, list, total }) => {
        const many = list.length > 1;
        return (
          <Card key={group.payer.id} padding="sm">
            <Group justify="space-between" wrap="nowrap" gap="sm">
              <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                <UserAvatar userId={group.payer.id} name={group.payer.displayName} />
                <div style={{ minWidth: 0 }}>
                  <Text fw={700} lineClamp={1}>
                    Trả {group.payer.displayName}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {list.length} hoá đơn
                  </Text>
                </div>
              </Group>
              <Stack gap={0} align="flex-end">
                <Text fw={800} size="lg" c="red.7" className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
                  {formatVnd(total)}
                </Text>
                {many && (
                  <Text size="xs" c="dimmed">
                    tổng cần trả
                  </Text>
                )}
              </Stack>
            </Group>

            <Stack gap={0} mt={6}>
              {list.map((item) => (
                <Fragment key={item.shareId}>
                  <Divider color="var(--app-border)" my={8} />
                  <Flash value={`${item.status}:${item.amount}`} style={{ padding: "4px 6px", margin: "-4px -6px" }}>
                    <Group justify="space-between" wrap="nowrap" gap="sm" align="flex-start">
                      <Box
                        component={Link}
                        href={`/bills/${item.billId}`}
                        aria-label={`Mở hoá đơn ${item.billTitle}`}
                        style={{ display: "flex", gap: 8, alignItems: "flex-start", minWidth: 0, flex: 1, color: "inherit", textDecoration: "none" }}
                      >
                        <IconReceipt size={18} style={{ flex: "none", marginTop: 2, color: "var(--mantine-color-dimmed)" }} />
                        <div style={{ minWidth: 0 }}>
                          <Group gap={2} wrap="nowrap">
                            <Text size="sm" fw={600} lineClamp={1}>
                              {item.billTitle}
                            </Text>
                            <IconChevronRight size={14} style={{ flex: "none", color: "var(--mantine-color-dimmed)" }} />
                          </Group>
                          <Group gap={6} mt={2}>
                            <Text size="xs" c="dimmed">
                              {formatDate(item.billDate)}
                            </Text>
                            <ShareStatusBadge status={item.status} />
                          </Group>
                        </div>
                      </Box>
                      {many && (
                        <Text size="sm" fw={700} className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
                          {formatVnd(item.amount)}
                        </Text>
                      )}
                    </Group>
                  </Flash>
                </Fragment>
              ))}
            </Stack>

            {group.total > 0 && (
              <Button mt="md" fullWidth leftSection={<IconQrcode size={18} />} onClick={() => setPaying(group.payer.id)}>
                Thanh toán {formatVnd(group.total)}
              </Button>
            )}
            {group.total > 0 && group.total < total && (
              <Text size="xs" c="dimmed" ta="center" mt={6}>
                Chỉ gồm hoá đơn chưa báo chuyển — hoá đơn đã báo đang chờ {group.payer.displayName} duyệt
              </Text>
            )}
          </Card>
        );
      })}
      {open && <PayAllSheet opened={paying !== null} onClose={() => setPaying(null)} group={open.group} items={open.list} />}
    </Stack>
  );
}
