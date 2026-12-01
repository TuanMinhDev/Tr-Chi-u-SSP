"use client";

import { ActionIcon, Menu } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconDots, IconPencil, IconUsersPlus } from "@tabler/icons-react";
import type { IRoomDetail } from "@/client/rooms/rooms.type";
import { RoomFormSheet } from "./RoomFormSheet";
import { RoomMembersSheet } from "./RoomMembersSheet";

/** Menu admin của phòng: thêm / bớt người, sửa tên + mã phòng (mã do admin tự nhập) */
export function RoomAdminMenu({ room }: { room: IRoomDetail }) {
  const [editOpened, edit] = useDisclosure(false);
  const [membersOpened, members] = useDisclosure(false);

  return (
    <>
      <Menu position="bottom-end" shadow="md" radius="md" width={220}>
        <Menu.Target>
          <ActionIcon variant="light" size="lg" radius="xl" aria-label="Quản lý phòng">
            <IconDots size={20} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item leftSection={<IconUsersPlus size={16} />} onClick={members.open}>
            Thêm / bớt thành viên
          </Menu.Item>
          <Menu.Item leftSection={<IconPencil size={16} />} onClick={edit.open}>
            Sửa tên, mã phòng
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <RoomFormSheet opened={editOpened} onClose={edit.close} room={room} />
      <RoomMembersSheet opened={membersOpened} onClose={members.close} roomId={room.id} kind={room.kind} memberIds={room.members.filter((m) => !m.isAdmin).map((m) => m.id)} />
    </>
  );
}
