"use client";

import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Group,
  Menu,
  Stack,
  Text,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconCrown,
  IconDots,
  IconInfoCircle,
  IconReceipt,
  IconUserMinus,
  IconUsersPlus,
} from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";
import { showSuccess } from "@/client/api";
import { useKickMember, useSetRoomOwner } from "@/client/rooms/rooms.api";
import type { IRoom } from "@/client/rooms/rooms.type";
import { AvatarFace } from "@/components/avatar/AvatarFace";
import { BankLogo } from "@/components/BankLogo";
import { DrinkIcon } from "@/components/drink/DrinkIcon";
import { EmptySeatsIllustration } from "@/components/illustrations/Illustrations";
import { Section } from "@/components/Section";
import { ROOM_KIND_LABEL } from "@/lib/draw";
import { RoomAdminMenu } from "./RoomAdminMenu";
import { GroupShortcuts } from "./GroupShortcuts";
import { RoomCodeCard } from "./RoomCodeCard";
import { RoomFeeCard } from "./RoomFeeCard";
import { RoomMembersSheet } from "./RoomMembersSheet";
import classes from "./Room.module.css";
import { roomSeats } from "./roomSeats";
import { TeaTableScene } from "./TeaTableScene";

type Member = IRoom["members"][number];

/** Một phòng: cảnh bàn trà hoạt hình (chạm người để xem), mã phòng, ai ở trong phòng (chủ phòng mời người ra, admin phong chủ phòng) */
export function RoomView({
  room,
  meId,
  isAdmin,
}: {
  room: IRoom;
  meId: number;
  isAdmin: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [membersOpened, membersSheet] = useDisclosure(false);
  const favorite = (id: number) => (room.favorites as Record<number, string>)[id] ?? null;
  // Mình ngồi đầu bàn cho dễ thấy; quá 2 bàn thì chừa ghế cuối cho ô "+N"
  const { seats } = roomSeats(room, meId);
  const ordered = [...room.members].sort((a, b) => Number(b.id === meId) - Number(a.id === meId));
  const picked = room.members.find((m) => m.id === selected) ?? null;
  const owner = room.members.find((m) => m.isOwner) ?? null;
  const kick = useKickMember({ onSuccess: ({ name }) => showSuccess(`Đã mời ${name} ra khỏi phòng`) });
  const setOwner = useSetRoomOwner({ onSuccess: ({ name }) => showSuccess(`Đã phong ${name} làm chủ phòng`) });
  // Chủ phòng / admin mời người khác ra (không mời chính mình); chỉ admin phong chủ phòng
  const canKick = (m: Member) => (isAdmin || room.isOwner) && m.id !== meId && !m.isAdmin;
  const canAppoint = (m: Member) => isAdmin && !m.isOwner && !m.isAdmin;
  const confirmKick = (m: Member) => {
    const keep = room.kind === "DRAW" ? "Lá họ đã bốc vẫn còn trong lịch sử." : "Họ vẫn xem được hoá đơn cũ đã tham gia.";
    if (window.confirm(`Mời ${m.displayName} ra khỏi phòng "${room.name}"? ${keep}`)) kick.mutate({ roomId: room.id, userId: m.id });
  };
  const confirmAppoint = (m: Member) => {
    const before = owner ? ` ${owner.displayName} sẽ thành thành viên thường.` : "";
    if (window.confirm(`Phong ${m.displayName} làm chủ phòng "${room.name}"?${before}`)) setOwner.mutate({ roomId: room.id, userId: m.id });
  };

  return (
    <div className={classes.layout}>
      <Card p={0} style={{ overflow: "hidden" }}>
        <Group
          justify="space-between"
          align="flex-start"
          p="md"
          pb="xs"
          wrap="nowrap"
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text fw={800} fz={18} lh={1.25} lineClamp={2}>
              {room.name}
            </Text>
            {room.description && (
              <Text size="sm" c="dimmed" lineClamp={1} mt={4}>
                {room.description}
              </Text>
            )}
            {owner ? (
              <Text size="sm" c="dimmed" mt={2}>
                Chủ phòng: {owner.id === meId ? "Bạn" : owner.displayName}
              </Text>
            ) : (
              isAdmin &&
              room.members.length > 0 && (
                <Text size="xs" c="orange.8" mt={4}>
                  Chưa có chủ phòng — bấm ⋯ cạnh một người để phong
                </Text>
              )
            )}
          </div>
          <Group gap={4} wrap="nowrap">
            <Badge variant="light" color={room.kind === "DRAW" ? "orange" : "brand"}>
              {ROOM_KIND_LABEL[room.kind]}
            </Badge>
            {isAdmin && <RoomAdminMenu room={room} />}
          </Group>
        </Group>
        {room.members.length === 0 ? (
          <Stack gap={4} align="center" ta="center" px="md" pb="md">
            <EmptySeatsIllustration />
            <Text fw={700}>Chưa có ai trong phòng</Text>
            <Text size="sm" c="dimmed" maw={320}>
              Gửi mã phòng bên dưới cho mọi người nhập lúc đăng ký, hoặc bấm
              “Thêm người vào phòng”.
            </Text>
          </Stack>
        ) : (
          <TeaTableScene
            seats={seats}
            extra={room.members.length - seats.length}
            selectedId={selected}
            onSelect={setSelected}
            cards={room.kind === "DRAW" ? "each" : undefined}
          />
        )}
        {room.members.length > 0 && (
          <Group
            gap="sm"
            p="md"
            wrap="nowrap"
            mih={72}
            style={{ borderTop: "1px solid var(--app-border)" }}
            aria-live="polite"
          >
            {picked ? (
              <>
                <AvatarFace look={picked.avatar} size={48} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Group gap={6}>
                    <Text fw={700}>{picked.displayName}</Text>
                    {picked.id === meId && (
                      <Badge size="xs" color="gray">
                        Bạn
                      </Badge>
                    )}
                    {picked.isAdmin && <Badge size="xs">Admin</Badge>}
                    {picked.isOwner && (
                      <Badge size="xs" color="orange" leftSection={<IconCrown size={10} />}>
                        Chủ phòng
                      </Badge>
                    )}
                  </Group>
                  <Text size="xs" c="dimmed" lineClamp={1}>
                    {picked.fullName}
                  </Text>
                  {picked.hasBank ? (
                    <Group gap={6} mt={2}>
                      <BankLogo bin={picked.bankBin} size={18} />
                      <Text size="xs" c="dimmed">
                        Đã có tài khoản nhận tiền
                      </Text>
                    </Group>
                  ) : (
                    <Text size="xs" c="orange.8" fw={600}>
                      Chưa có tài khoản ngân hàng
                    </Text>
                  )}
                </div>
                {favorite(picked.id) && (
                  <Stack gap={2} align="center" maw={84} ta="center">
                    <DrinkIcon name={favorite(picked.id)!} />
                    <Text size="10px" c="dimmed" lh={1.2}>
                      Hay gọi {favorite(picked.id)}
                    </Text>
                  </Stack>
                )}
              </>
            ) : (
              <Group gap={6} c="dimmed">
                <IconInfoCircle size={16} />
                <Text size="sm">Chạm vào một người để xem thông tin</Text>
              </Group>
            )}
          </Group>
        )}
      </Card>

      {/* Máy tính rộng: cột phải (điện thoại: nối tiếp bên dưới) */}
      <Stack gap="md">
        {!room.approved && <RoomFeeCard roomId={room.id} isOwner={room.isOwner} kind={room.kind} />}

        <GroupShortcuts draw={room.kind === "DRAW" ? { roomId: room.id } : undefined} />

        <RoomCodeCard code={room.joinCode} roomName={room.name} />

        {ordered.length > 0 && (
          <Section title="Ai ở trong phòng" action={`${room.members.length} người`}>
            <div className="tc-list">
              {ordered.map((m) => (
                  <div key={m.id} className="tc-row">
                    <AvatarFace look={m.avatar} size={38} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Group gap={6}>
                        <Text fw={600}>{m.displayName}</Text>
                        {m.id === meId && (
                          <Badge size="xs" color="gray">
                            Bạn
                          </Badge>
                        )}
                        {m.isAdmin && <Badge size="xs">Admin</Badge>}
                        {m.isOwner && (
                          <Badge size="xs" color="orange" leftSection={<IconCrown size={10} />}>
                            Chủ phòng
                          </Badge>
                        )}
                      </Group>
                      <Text size="xs" c="dimmed" lineClamp={1}>
                        {m.fullName}
                      </Text>
                    </div>
                    {m.hasBank ? (
                      <BankLogo bin={m.bankBin} size={22} />
                    ) : (
                      <Badge color="orange" variant="light" size="sm">
                        Chưa có TK NH
                      </Badge>
                    )}
                    {(canKick(m) || canAppoint(m)) && (
                      <Menu position="bottom-end" shadow="md" radius="md">
                        <Menu.Target>
                          <ActionIcon variant="subtle" color="gray" radius="xl" size="lg" aria-label={`Thao tác với ${m.displayName}`}>
                            <IconDots size={18} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          {canAppoint(m) && (
                            <Menu.Item leftSection={<IconCrown size={16} />} onClick={() => confirmAppoint(m)}>
                              Phong làm chủ phòng
                            </Menu.Item>
                          )}
                          {canKick(m) && (
                            <Menu.Item color="red" leftSection={<IconUserMinus size={16} />} onClick={() => confirmKick(m)}>
                              Mời ra khỏi phòng
                            </Menu.Item>
                          )}
                        </Menu.Dropdown>
                      </Menu>
                    )}
                  </div>
              ))}
            </div>
          </Section>
        )}

        {isAdmin && (
          <Button
            variant="light"
            leftSection={<IconUsersPlus size={18} />}
            onClick={membersSheet.open}
          >
            Thêm người vào phòng
          </Button>
        )}
        {isAdmin && room.kind === "BILL" && (
          <Button component={Link} href={`/rooms/${room.id}`} variant="subtle" color="gray" leftSection={<IconReceipt size={18} />}>
            Sửa phòng & xem hoá đơn của phòng
          </Button>
        )}

        {isAdmin && (
          <RoomMembersSheet
            opened={membersOpened}
            onClose={membersSheet.close}
            roomId={room.id}
            kind={room.kind}
            memberIds={room.members.filter((m) => !m.isAdmin).map((m) => m.id)}
          />
        )}
      </Stack>
    </div>
  );
}
