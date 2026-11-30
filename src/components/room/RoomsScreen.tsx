"use client";

import { Button, Group, ScrollArea, Stack } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus, IconUsersGroup } from "@tabler/icons-react";
import { useState } from "react";
import { useGetMe } from "@/client/auth/auth.api";
import { useGetRooms } from "@/client/rooms/rooms.api";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { JoinRoomCard } from "./JoinRoomCard";
import { RoomFormSheet } from "./RoomFormSheet";
import { RoomView } from "./RoomView";

/**
 * Tab Phòng. Thành viên: thấy ngay phòng của mình (mỗi người một phòng).
 * Admin: không ở phòng nào, thấy mọi phòng, tạo phòng (tên + mã), chuyển qua lại giữa các phòng.
 */
export function RoomsScreen() {
  const me = useGetMe().data;
  const isAdmin = me?.role === "ADMIN";
  const rooms = useGetRooms();
  const [roomId, setRoomId] = useState<number | null>(null);
  const [createOpened, create] = useDisclosure(false);

  return (
    <Stack gap="md">
      <PageHeader
        title="Phòng"
        actions={
          isAdmin && (
            <Button size="sm" leftSection={<IconPlus size={16} />} onClick={create.open}>
              Tạo phòng
            </Button>
          )
        }
      />
      <QueryState query={rooms}>
        {(list) => {
          if (list.length === 0) {
            return isAdmin ? (
              <EmptyState
                icon={<IconUsersGroup size={28} />}
                title="Chưa có phòng nào"
                description="Tạo phòng với tên và mã phòng, rồi gửi mã cho mọi người nhập lúc đăng ký."
                action={<Button onClick={create.open}>Tạo phòng</Button>}
              />
            ) : (
              <JoinRoomCard />
            );
          }
          const current = list.find((r) => r.id === roomId) ?? list[0];
          return (
            <Stack gap="md" className="tc-page">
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
                        {r.name} · {r.members.length}
                      </Button>
                    ))}
                  </Group>
                </ScrollArea>
              )}
              <RoomView room={current} meId={me?.id ?? 0} isAdmin={isAdmin} />
            </Stack>
          );
        }}
      </QueryState>
      {isAdmin && <RoomFormSheet opened={createOpened} onClose={create.close} room={null} onCreated={setRoomId} />}
    </Stack>
  );
}
