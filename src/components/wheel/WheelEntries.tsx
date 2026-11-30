"use client";

import { ActionIcon, Button, Card, Divider, Group, Popover, Stack, Text, TextInput } from "@mantine/core";
import { IconPlus, IconRotateClockwise2, IconX } from "@tabler/icons-react";
import { Fragment, useRef, useState } from "react";
import { useAddWheelEntry, useNewWheelRound, useRemoveWheelEntry } from "@/client/wheel/wheel.api";
import type { IWheel } from "@/client/wheel/wheel.type";
import { UserAvatar } from "@/components/avatar/UserAvatar";
import { formatTime } from "@/lib/history";
import { personLabel, WHEEL_MAX_ENTRIES, WHEEL_MAX_PER_PERSON, WHEEL_TEXT_MAX } from "@/lib/wheel";

interface Props {
  wheel: IWheel;
  meId: number;
  isAdmin: boolean;
  /** Vòng đang quay → chưa cho làm vòng mới */
  spinning: boolean;
}

/** "Vòng mới": hỏi lại trước khi xoá hết ý kiến khỏi vòng */
function NewRoundButton({ roomId, disabled }: { roomId: number; disabled: boolean }) {
  const [opened, setOpened] = useState(false);
  const newRound = useNewWheelRound({ onSuccess: () => setOpened(false) });
  return (
    <Popover opened={opened} onChange={setOpened} position="bottom-end" withArrow shadow="md" width={260}>
      <Popover.Target>
        <Button
          size="compact-sm"
          variant="subtle"
          leftSection={<IconRotateClockwise2 size={16} />}
          onClick={() => setOpened((o) => !o)}
          disabled={disabled}
        >
          Vòng mới
        </Button>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="xs">
          <Text size="sm">Xoá hết ý kiến trên vòng để quay chuyện khác? Lịch sử quay vẫn giữ ở "Các vòng trước".</Text>
          <Group justify="flex-end" gap="xs">
            <Button size="xs" variant="default" onClick={() => setOpened(false)}>
              Thôi
            </Button>
            <Button size="xs" onClick={() => newRound.mutate(roomId)} loading={newRound.isPending}>
              Làm vòng mới
            </Button>
          </Group>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}

/** Mọi người nhập ý kiến lên vòng; mỗi ý kiến hiện "Họ tên (biệt danh)" người nhập */
export function WheelEntries({ wheel, meId, isAdmin, spinning }: Props) {
  const [draft, setDraft] = useState("");
  const add = useAddWheelEntry({ onSuccess: () => setDraft("") });
  const remove = useRemoveWheelEntry();
  // Ý kiến có sẵn lúc mở trang thì thôi, ý kiến mới đến (của ai cũng vậy) thì nảy lên cho dễ thấy
  const firstSeen = useRef(Math.max(0, ...wheel.entries.map((e) => e.id)));
  const { entries } = wheel;
  const mine = entries.filter((e) => e.user.id === meId).length;
  const full = entries.length >= WHEEL_MAX_ENTRIES;
  const myLimit = mine >= WHEEL_MAX_PER_PERSON;
  const blocked = wheel.archived || full || myLimit;

  return (
    <Card>
      <Stack gap="sm">
        <Group justify="space-between" wrap="nowrap">
          <Text fw={700}>
            Ý kiến trên vòng{" "}
            <Text span c="dimmed" fw={500}>
              ({entries.length}/{WHEEL_MAX_ENTRIES})
            </Text>
          </Text>
          {(entries.length > 0 || wheel.spins.length > 0) && <NewRoundButton roomId={wheel.roomId} disabled={spinning || wheel.archived} />}
        </Group>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) add.mutate({ roomId: wheel.roomId, text: draft });
          }}
        >
          <Group gap="xs" wrap="nowrap" align="flex-start">
            <TextInput
              aria-label="Ý kiến của bạn"
              placeholder="Nhập ý kiến của bạn"
              value={draft}
              onChange={(e) => setDraft(e.currentTarget.value)}
              maxLength={WHEEL_TEXT_MAX}
              disabled={blocked}
              style={{ flex: 1 }}
              styles={{ input: { fontSize: 16 } }}
            />
            <Button type="submit" leftSection={<IconPlus size={16} />} loading={add.isPending} disabled={blocked || !draft.trim()}>
              Thêm
            </Button>
          </Group>
        </form>
        {(full || myLimit) && (
          <Text size="xs" c="dimmed">
            {full ? `Vòng đã đủ ${WHEEL_MAX_ENTRIES} ý kiến.` : `Bạn đã có ${WHEEL_MAX_PER_PERSON} ý kiến — bỏ bớt để thêm cái khác.`}
          </Text>
        )}

        {entries.length === 0 ? (
          <Text size="sm" c="dimmed" ta="center" py="sm">
            Chưa có ý kiến nào — thêm ý kiến của bạn, ai trong phòng cũng thấy ngay.
          </Text>
        ) : (
          <Stack gap={0}>
            {[...entries].reverse().map((e, i) => (
              <Fragment key={e.id}>
                {i > 0 && <Divider />}
                <Group wrap="nowrap" gap="sm" py={8} className={e.id > firstSeen.current ? "tc-pop" : undefined}>
                  <UserAvatar userId={e.user.id} name={e.user.displayName} size={34} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Text fw={600} style={{ overflowWrap: "anywhere" }}>
                      {e.text}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {personLabel(e.user)} · {formatTime(e.createdAt)}
                    </Text>
                  </div>
                  {(e.user.id === meId || isAdmin) && !wheel.archived && (
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      aria-label={`Bỏ ý kiến ${e.text}`}
                      onClick={() => remove.mutate({ roomId: wheel.roomId, entryId: e.id })}
                      loading={remove.isPending && remove.variables?.entryId === e.id}
                    >
                      <IconX size={16} />
                    </ActionIcon>
                  )}
                </Group>
              </Fragment>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}
