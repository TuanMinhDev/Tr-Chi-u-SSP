"use client";

import {
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Stack,
  Text,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconInfoCircle,
  IconReceipt,
  IconUsersPlus,
} from "@tabler/icons-react";
import Link from "next/link";
import { Fragment, useState } from "react";
import type { IRoom } from "@/client/rooms/rooms.type";
import { AvatarFace } from "@/components/avatar/AvatarFace";
import { BankLogo } from "@/components/BankLogo";
import { DrinkIcon } from "@/components/drink/DrinkIcon";
import { EmptySeatsIllustration } from "@/components/illustrations/Illustrations";
import { Section } from "@/components/Section";
import { drinkKind } from "@/lib/drinkKind";
import { RoomAdminMenu } from "./RoomAdminMenu";
import { RoomCodeCard } from "./RoomCodeCard";
import { RoomMembersSheet } from "./RoomMembersSheet";
import { MAX_SEATS, TeaTableScene, type Seat } from "./TeaTableScene";

/** Một phòng: cảnh bàn trà hoạt hình (chạm người để xem), mã phòng, ai ở trong phòng */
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
  const favorite = (id: number) => room.favorites[id] ?? null;

  // Mình ngồi đầu bàn cho dễ thấy
  const ordered = [...room.members].sort(
    (a, b) => Number(b.id === meId) - Number(a.id === meId),
  );
  // Quá 2 bàn thì chừa ghế cuối cho ô "+N"
  const shown = ordered.length > MAX_SEATS ? MAX_SEATS - 1 : MAX_SEATS;
  const seats: Seat[] = ordered.slice(0, shown).map((m) => ({
    id: m.id,
    name: m.displayName,
    look: m.avatar,
    drink: favorite(m.id) ? drinkKind(favorite(m.id)!) : "tea",
    isAdmin: m.isAdmin,
    hasBank: m.hasBank,
    isMe: m.id === meId,
  }));
  const picked = room.members.find((m) => m.id === selected) ?? null;

  return (
    <Stack gap="md">
      <Card p={0} style={{ overflow: "hidden" }}>
        <Group
          justify="space-between"
          align="flex-start"
          p="md"
          pb="xs"
          wrap="nowrap"
        >
          <div style={{ minWidth: 0 }}>
            <Text fw={700} size="lg" lineClamp={1}>
              {room.name}
            </Text>
            {room.description && (
              <Text size="sm" c="dimmed" lineClamp={1}>
                {room.description}
              </Text>
            )}
          </div>
          <Group gap={6} wrap="nowrap">
            <Badge variant="light">{room.members.length} người</Badge>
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

      <RoomCodeCard code={room.joinCode} roomName={room.name} />

      {ordered.length > 0 && (
        <Section title="Ai ở trong phòng">
          <Card py={4}>
            {ordered.map((m, i) => (
              <Fragment key={m.id}>
                {i > 0 && <Divider color="var(--app-border)" />}
                <Group gap="sm" py={10} wrap="nowrap">
                  <AvatarFace look={m.avatar} size={40} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Group gap={6}>
                      <Text fw={600}>{m.displayName}</Text>
                      {m.id === meId && (
                        <Badge size="xs" color="gray">
                          Bạn
                        </Badge>
                      )}
                      {m.isAdmin && <Badge size="xs">Admin</Badge>}
                    </Group>
                    <Text size="xs" c="dimmed" lineClamp={1}>
                      {m.fullName}
                    </Text>
                  </div>
                  {m.hasBank ? (
                    <BankLogo bin={m.bankBin} size={24} />
                  ) : (
                    <Badge color="orange" variant="light" size="sm">
                      Chưa có TK NH
                    </Badge>
                  )}
                </Group>
              </Fragment>
            ))}
          </Card>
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
      <Button
        component={Link}
        href={`/rooms/${room.id}`}
        variant="subtle"
        color="gray"
        leftSection={<IconReceipt size={18} />}
      >
        Xem hoá đơn của phòng
      </Button>

      {isAdmin && (
        <RoomMembersSheet
          opened={membersOpened}
          onClose={membersSheet.close}
          roomId={room.id}
          memberIds={room.members.filter((m) => !m.isAdmin).map((m) => m.id)}
        />
      )}
    </Stack>
  );
}
