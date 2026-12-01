"use client";

import { Button, Group, ScrollArea, Stack } from "@mantine/core";
import { IconUsersGroup } from "@tabler/icons-react";
import { useState } from "react";
import { useGetMe } from "@/client/auth/auth.api";
import { useGetRooms } from "@/client/rooms/rooms.api";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { JoinRoomCard } from "@/components/room/JoinRoomCard";
import { RoomWheel } from "./RoomWheel";

/**
 * Vòng quay ý kiến: cả phòng cùng nhập ý kiến (kèm "Họ tên (biệt danh)"), ai cũng quay được,
 * máy khác thấy ý kiến mới / vòng đang quay gần như ngay. Admin không ở phòng nào → chọn phòng.
 */
export function WheelScreen() {
  const me = useGetMe().data;
  const isAdmin = me?.role === "ADMIN";
  const rooms = useGetRooms();
  const [roomId, setRoomId] = useState<number | null>(null);

  return (
    <Stack gap="md">
      <PageHeader title="Vòng quay" subtitle="Cả phòng góp ý, quay là ai cũng thấy" backHref="/rooms" />
      <QueryState query={rooms}>
        {(all) => {
          // Vòng quay "uống gì" thuộc phòng chia tiền
          const list = all.filter((r) => r.kind === "BILL");
          if (list.length === 0) {
            return isAdmin ? (
              <EmptyState icon={<IconUsersGroup size={28} />} title="Chưa có phòng nào" description="Tạo phòng ở tab Phòng rồi quay cùng mọi người." />
            ) : (
              <JoinRoomCard />
            );
          }
          const current = list.find((r) => r.id === roomId) ?? list[0];
          return (
            <Stack gap="md">
              {list.length > 1 && (
                <ScrollArea type="never" offsetScrollbars={false}>
                  <Group gap={8} wrap="nowrap">
                    {list.map((r) => (
                      <Button
                        key={r.id}
                        size="sm"
                        radius="xl"
                        variant={r.id === current.id ? "filled" : "default"}
                        onClick={() => setRoomId(r.id)}
                        aria-pressed={r.id === current.id}
                        style={{ flex: "none" }}
                      >
                        {r.name}
                      </Button>
                    ))}
                  </Group>
                </ScrollArea>
              )}
              {me && <RoomWheel key={current.id} roomId={current.id} meId={me.id} isAdmin={isAdmin} />}
            </Stack>
          );
        }}
      </QueryState>
    </Stack>
  );
}
