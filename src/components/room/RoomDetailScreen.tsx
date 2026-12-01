"use client";

import { Alert, Button, Card, Group, SimpleGrid, Stack, Text } from "@mantine/core";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { IconArchive, IconCamera, IconCards, IconReceipt } from "@tabler/icons-react";
import Link from "next/link";
import { useGetMe } from "@/client/auth/auth.api";
import { useGetBills } from "@/client/bills/bills.api";
import { useGetRoom } from "@/client/rooms/rooms.api";
import { BillCard } from "@/components/bill/BillCard";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { CardSkeleton, QueryState } from "@/components/QueryState";
import { Section } from "@/components/Section";
import { RoomAdminMenu } from "./RoomAdminMenu";

export function RoomDetailScreen({ id }: { id: number }) {
  const room = useGetRoom(id);
  const bills = useGetBills(id);
  const isAdmin = useGetMe().data?.role === "ADMIN";

  return (
    <QueryState query={room} loader={<CardSkeleton count={3} height={110} />}>
      {(data) => {
        // Phòng bốc thăm không có hoá đơn: nút chính là vào bàn bốc
        const draw = data.kind === "DRAW";
        return (
          <Stack gap="md">
            <PageHeader
              title={data.name}
              subtitle={data.description ?? `${data.members.length} thành viên`}
              backHref="/rooms"
              actions={isAdmin && <RoomAdminMenu room={data} />}
            />

            {data.archived ? (
              <Alert color="gray" radius="lg" icon={<IconArchive size={18} />}>
                Phòng đã lưu trữ — không {draw ? "bốc bài" : "tạo hoá đơn mới"} được.
              </Alert>
            ) : draw ? (
              <Button component={Link} href={`/draw?room=${data.id}`} size="lg" leftSection={<IconCards size={22} />}>
                Vào bàn bốc
              </Button>
            ) : (
              <Button component={Link} href={`/bills/new?roomId=${data.id}`} size="lg" leftSection={<IconCamera size={22} />}>
                Chụp hoá đơn ở phòng này
              </Button>
            )}

            <Card>
              <Text fw={700} mb="sm">
                Thành viên <Text span c="dimmed" fw={500}>({data.members.length})</Text>
              </Text>
              <SimpleGrid cols={{ base: 2, xs: 3 }} spacing="sm" verticalSpacing="sm">
                {data.members.map((m) => (
                  <Group key={m.id} gap={8} wrap="nowrap">
                    <UserAvatar look={m.avatar} name={m.displayName} size={32} />
                    <div style={{ minWidth: 0 }}>
                      <Text size="sm" fw={500} lineClamp={1}>
                        {m.displayName}
                      </Text>
                      {!m.hasBank && (
                        <Text size="xs" c="orange.7">
                          Chưa có TK NH
                        </Text>
                      )}
                    </div>
                  </Group>
                ))}
              </SimpleGrid>
            </Card>

            {!draw && (
              <Section title="Hoá đơn">
                <QueryState query={bills}>
                  {(list) =>
                    list.length === 0 ? (
                      <EmptyState icon={<IconReceipt size={28} />} title="Chưa có hoá đơn" description="Hoá đơn của phòng sẽ hiện ở đây." />
                    ) : (
                      <Stack gap="sm" className="tc-stagger">
                        {list.map((bill) => (
                          <BillCard key={bill.id} bill={bill} showRoom={false} />
                        ))}
                      </Stack>
                    )
                  }
                </QueryState>
              </Section>
            )}
          </Stack>
        );
      }}
    </QueryState>
  );
}
