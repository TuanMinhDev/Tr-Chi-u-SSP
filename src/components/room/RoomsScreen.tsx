"use client";

import { Button, Group, Stack, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconCards, IconKey, IconPlus, IconReceipt, IconUsersGroup } from "@tabler/icons-react";
import { useState } from "react";
import { useGetMe } from "@/client/auth/auth.api";
import { useGetRooms } from "@/client/rooms/rooms.api";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { QueryState } from "@/components/QueryState";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";
import { PendingRooms, RoomFeeSetting } from "./AdminRoomTools";
import { JoinRoomCard } from "./JoinRoomCard";
import { RoomFormSheet } from "./RoomFormSheet";
import { RoomView } from "./RoomView";

/**
 * Tab Nhóm. Thành viên: phòng của mình (tối đa 1 phòng chia tiền + 1 phòng bốc thăm, chuyển bằng nút trên đầu),
 * tự tạo phòng (có thể có phí) hoặc nhập mã vào thêm phòng.
 * Admin: không ở phòng nào, thấy mọi phòng, tạo phòng, duyệt phòng thành viên tạo, đặt phí mở phòng.
 */
export function RoomsScreen({ roomParam = null }: { roomParam?: number | null }) {
  const me = useGetMe().data;
  const isAdmin = me?.role === "ADMIN";
  const rooms = useGetRooms();
  // ?room=12 (bấm tên phòng ở menu trái máy tính) chọn sẵn phòng đó
  const [roomId, setRoomId] = useState<number | null>(roomParam);
  const [createOpened, create] = useDisclosure(false);
  const [joinOpened, joinSheet] = useDisclosure(false);

  return (
    <Stack gap="md">
      <PageHeader
        title="Nhóm"
        actions={
          isAdmin && (
            <Button size="sm" leftSection={<IconPlus size={16} />} onClick={create.open}>
              Tạo phòng
            </Button>
          )
        }
      />
      {isAdmin && <PendingRooms />}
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
              <Stack gap="md">
                <JoinRoomCard />
                <Button variant="light" leftSection={<IconPlus size={18} />} onClick={create.open}>
                  Tự tạo phòng mới
                </Button>
              </Stack>
            );
          }
          const current = list.find((r) => r.id === roomId) ?? list[0];
          return (
            <Stack gap="md" className="tc-page">
              {list.length > 1 && (
                <div className="tc-chips" role="group" aria-label="Chọn phòng">
                  {list.map((r) => (
                    <button key={r.id} type="button" className="tc-chip" aria-pressed={r.id === current.id} onClick={() => setRoomId(r.id)}>
                      {r.kind === "DRAW" ? <IconCards size={15} /> : <IconReceipt size={15} />}
                      {r.name} · {r.members.length}
                    </button>
                  ))}
                </div>
              )}
              <RoomView room={current} meId={me?.id ?? 0} isAdmin={isAdmin} />
              {!isAdmin && (
                <Group grow gap="xs">
                  <Button variant="default" leftSection={<IconKey size={18} />} onClick={joinSheet.open}>
                    Nhập mã phòng
                  </Button>
                  <Button variant="light" leftSection={<IconPlus size={18} />} onClick={create.open}>
                    Tạo phòng mới
                  </Button>
                </Group>
              )}
            </Stack>
          );
        }}
      </QueryState>
      {isAdmin && <RoomFeeSetting />}
      <RoomFormSheet opened={createOpened} onClose={create.close} room={null} onCreated={setRoomId} member={!isAdmin} />
      <ResponsiveSheet opened={joinOpened} onClose={joinSheet.close} title="Vào phòng bằng mã">
        <Text size="sm" c="dimmed" mb="sm">
          Mỗi người ở tối đa một phòng chia tiền và một phòng bốc thăm.
        </Text>
        <JoinRoomCard formOnly onJoined={joinSheet.close} />
      </ResponsiveSheet>
    </Stack>
  );
}
