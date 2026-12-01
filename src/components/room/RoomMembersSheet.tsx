"use client";

import { Button, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { showSuccess } from "@/client/api";
import { useSetRoomMembers } from "@/client/rooms/rooms.api";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";
import { MemberPicker } from "./MemberPicker";

interface Props {
  opened: boolean;
  onClose: () => void;
  roomId: number;
  kind: "BILL" | "DRAW";
  memberIds: number[];
}

/** Admin thêm / bớt thành viên phòng */
export function RoomMembersSheet({ opened, onClose, roomId, kind, memberIds }: Props) {
  return (
    <ResponsiveSheet opened={opened} onClose={onClose} title="Thành viên phòng">
      <MembersForm key={opened ? "open" : "closed"} roomId={roomId} kind={kind} initial={memberIds} onDone={onClose} />
    </ResponsiveSheet>
  );
}

function MembersForm({ roomId, kind, initial, onDone }: { roomId: number; kind: "BILL" | "DRAW"; initial: number[]; onDone: () => void }) {
  const [ids, setIds] = useState(initial);
  const save = useSetRoomMembers({
    onSuccess: () => {
      showSuccess("Đã cập nhật thành viên");
      onDone();
    },
  });
  return (
    <Stack gap="md">
      <MemberPicker value={ids} onChange={setIds} roomId={roomId} kind={kind} />
      <Text size="xs" c="dimmed">
        Người bị bỏ khỏi phòng vẫn xem được các hoá đơn cũ mình đã tham gia.
      </Text>
      <Button loading={save.isPending} onClick={() => save.mutate({ id: roomId, memberIds: ids })}>
        Lưu
      </Button>
    </Stack>
  );
}
