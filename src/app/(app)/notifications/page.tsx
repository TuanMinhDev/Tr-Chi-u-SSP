"use client";

import { Button, Card, Group, Stack, Text, UnstyledButton } from "@mantine/core";
import { IconBellOff } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useGetNotifications, useMarkRead } from "@/client/notifications/notifications.api";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { formatDateTime } from "@/lib/date";

export default function NotificationsPage() {
  const router = useRouter();
  const list = useGetNotifications();
  const markRead = useMarkRead();
  const unread = list.data?.unread ?? 0;

  return (
    <Stack gap="md">
      <PageHeader
        title="Thông báo"
        backHref="/"
        actions={
          unread > 0 && (
            <Button size="xs" variant="subtle" loading={markRead.isPending && markRead.variables === undefined} onClick={() => markRead.mutate(undefined)}>
              Đọc hết
            </Button>
          )
        }
      />
      <QueryState query={list}>
        {({ items }) =>
          items.length === 0 ? (
            <EmptyState icon={<IconBellOff size={28} />} title="Chưa có thông báo" description="Khi có người chốt hoá đơn hoặc chuyển tiền cho bạn, thông báo sẽ hiện ở đây." />
          ) : (
            <Stack gap="xs" className="tc-stagger">
              {items.map((n) => (
                <Card
                  key={n.id}
                  padding="sm"
                  className="tc-press"
                  bg={n.read ? undefined : "brand.0"}
                  style={{ borderColor: n.read ? undefined : "var(--mantine-color-brand-2)" }}
                >
                  <UnstyledButton
                    w="100%"
                    onClick={() => {
                      if (!n.read) markRead.mutate(n.id);
                      if (n.billId) router.push(`/bills/${n.billId}`);
                    }}
                  >
                    <Group gap="sm" wrap="nowrap" align="flex-start">
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          marginTop: 7,
                          borderRadius: "50%",
                          flexShrink: 0,
                          background: n.read ? "transparent" : "var(--mantine-color-brand-6)",
                        }}
                      />
                      <div>
                        <Text size="sm" fw={n.read ? 400 : 600}>
                          {n.message}
                        </Text>
                        <Text size="xs" c="dimmed" mt={2}>
                          {formatDateTime(n.createdAt)}
                        </Text>
                      </div>
                    </Group>
                  </UnstyledButton>
                </Card>
              ))}
            </Stack>
          )
        }
      </QueryState>
    </Stack>
  );
}
