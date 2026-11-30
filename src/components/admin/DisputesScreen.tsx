"use client";

import { Button, Card, Group, Stack, Text } from "@mantine/core";
import { IconMoodHappy } from "@tabler/icons-react";
import Link from "next/link";
import { useGetDisputes } from "@/client/payments/payments.api";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatVnd } from "@/lib/money";

/** Admin: các khoản người trả quán báo "chưa nhận được" — mở hoá đơn để xem bill CK và xử lý */
export function DisputesScreen() {
  const disputes = useGetDisputes();
  return (
    <Stack gap="md">
      <PageHeader title="Mâu thuẫn" subtitle="Khoản bị báo chưa nhận được tiền" backHref="/profile" />
      <QueryState query={disputes}>
        {(list) =>
          list.length === 0 ? (
            <EmptyState icon={<IconMoodHappy size={28} />} title="Không có mâu thuẫn nào" description="Mọi người đang trả tiền sòng phẳng 👌" />
          ) : (
            <Stack gap="sm" className="tc-stagger">
              {list.map((d) => (
                <Card key={d.shareId} padding="sm">
                  <Stack gap={6}>
                    <Group justify="space-between" wrap="nowrap" align="flex-start">
                      <div style={{ minWidth: 0 }}>
                        <Text fw={600}>
                          {d.payer} chưa nhận tiền của {d.debtor}
                        </Text>
                        <Text size="xs" c="dimmed" lineClamp={1}>
                          {d.billTitle} · {formatDate(d.billDate)} · {d.roomName}
                        </Text>
                      </div>
                      <Text fw={800} className="tabular-nums" style={{ whiteSpace: "nowrap" }}>
                        {formatVnd(d.amount - d.paidAmount)}
                      </Text>
                    </Group>
                    {d.reason && (
                      <Text size="sm" c="grape.8">
                        “{d.reason}”
                      </Text>
                    )}
                    <Group justify="space-between">
                      <Text size="xs" c="dimmed">
                        {d.rejectedAt ? formatDateTime(d.rejectedAt) : ""}
                      </Text>
                      <Button component={Link} href={`/bills/${d.billId}`} size="xs" color="orange">
                        Xem & xử lý
                      </Button>
                    </Group>
                  </Stack>
                </Card>
              ))}
            </Stack>
          )
        }
      </QueryState>
    </Stack>
  );
}
