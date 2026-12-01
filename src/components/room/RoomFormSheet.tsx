"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, Group, Loader, SegmentedControl, Stack, Text } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { IconAlertTriangle, IconCircleCheck, IconKey } from "@tabler/icons-react";
import { useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { showError, showSuccess, type ApiError } from "@/client/api";
import { useCreateMyRoom, useMemberCheckRoomCode, useRoomFeeQuote } from "@/client/rooms/roomFee.api";
import { useCheckRoomCode, useCreateRoom, useUpdateRoom } from "@/client/rooms/rooms.api";
import { Field } from "@/components/form/Field";
import { ResponsiveSheet } from "@/components/ResponsiveSheet";
import { ROOM_KIND_LABEL, type RoomKind } from "@/lib/draw";
import { isJoinCodeShape, JOIN_CODE_MAX, JOIN_CODE_MIN, normalizeJoinCode } from "@/lib/joinCode";
import { formatVnd } from "@/lib/money";
import { feeVsTea, teaCups } from "@/lib/teaFee";
import { joinCodeSchema } from "@/server/validators/rooms";

const schema = z.object({
  name: z.string().trim().min(1, "Nhập tên phòng").max(100),
  joinCode: joinCodeSchema,
});
type Values = z.input<typeof schema>;

type Room = { id: number; name: string; joinCode: string | null };

interface Props {
  opened: boolean;
  onClose: () => void;
  /** null = tạo phòng mới */
  room: Room | null;
  onCreated?: (id: number) => void;
  /** Thành viên tự tạo phòng (có thể phải trả phí mở phòng); không có = admin */
  member?: boolean;
  /** Loại phòng chọn sẵn (vd bấm ô "Bốc thăm" ở Trang chủ) */
  initialKind?: RoomKind;
}

/** Tạo phòng (admin, hoặc thành viên tự tạo) hoặc admin sửa phòng: loại + tên + mã phòng tự nhập (không trùng) */
export function RoomFormSheet({ opened, onClose, room, onCreated, member = false, initialKind = "BILL" }: Props) {
  return (
    <ResponsiveSheet opened={opened} onClose={onClose} title={room ? "Sửa phòng" : "Tạo phòng mới"}>
      <RoomForm key={opened ? (room?.id ?? `new-${initialKind}`) : "closed"} room={room} onDone={onClose} onCreated={onCreated} member={member} initialKind={initialKind} />
    </ResponsiveSheet>
  );
}

function RoomForm({
  room,
  onDone,
  onCreated,
  member,
  initialKind,
}: {
  room: Room | null;
  onDone: () => void;
  onCreated?: (id: number) => void;
  member: boolean;
  initialKind: RoomKind;
}) {
  const [kind, setKind] = useState<RoomKind>(initialKind);
  const quote = useRoomFeeQuote(member && !room);
  const fee = quote.data?.amount ?? 0;
  const methods = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: room?.name ?? "", joinCode: room?.joinCode ?? "" },
  });
  const code = normalizeJoinCode(useWatch({ control: methods.control, name: "joinCode" }) ?? "");
  const [debounced] = useDebouncedValue(code, 300);
  const adminCheck = useCheckRoomCode(member ? "" : debounced, room?.id);
  const memberCheck = useMemberCheckRoomCode(member ? debounced : "");
  const check = member ? memberCheck : adminCheck;
  const result = check.data?.joinCode === code ? check.data : undefined;

  // Mã trùng (server báo 409) → hiện lỗi ngay dưới ô mã phòng
  const onError = (error: ApiError) => {
    if (error.code === "ROOM_CODE_TAKEN") methods.setError("joinCode", { message: error.message });
    else showError(error);
  };
  const create = useCreateRoom({
    onSuccess: ({ id }) => {
      showSuccess("Đã tạo phòng — gửi mã phòng cho mọi người nhé");
      onDone();
      onCreated?.(id);
    },
    onError,
  });
  const createMine = useCreateMyRoom({
    onSuccess: ({ id, approved }) => {
      showSuccess(approved ? "Đã tạo phòng — gửi mã phòng cho mọi người nhé" : "Đã tạo phòng — quét mã mời app ly trà sữa là phòng mở nhé");
      onDone();
      onCreated?.(id);
    },
    onError,
  });
  const update = useUpdateRoom({
    onSuccess: () => {
      showSuccess("Đã lưu");
      onDone();
    },
    onError,
  });

  const submit = methods.handleSubmit(({ name, joinCode }) => {
    if (result && !result.available) {
      methods.setError("joinCode", { message: `Mã ${joinCode} đã có ${result.roomName} dùng — nhập mã khác` });
      return;
    }
    if (room) update.mutate({ id: room.id, name, joinCode });
    else if (member) createMine.mutate({ kind, name, joinCode });
    else create.mutate({ name, joinCode, kind });
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={submit}>
        <Stack gap="md">
          {!room && (
            <Stack gap={6}>
              <Text size="sm" fw={600}>
                Loại phòng
              </Text>
              <SegmentedControl
                fullWidth
                value={kind}
                onChange={(v) => setKind(v as RoomKind)}
                data={(["BILL", "DRAW"] as const).map((k) => ({ value: k, label: ROOM_KIND_LABEL[k] }))}
              />
              <Text size="xs" c="dimmed">
                {kind === "BILL" ? "Chụp hoá đơn, chia tiền, quét mã trả nhau." : "Soạn bộ bài, mỗi người bốc lần lượt trên máy mình."}
              </Text>
            </Stack>
          )}
          <Field type="text" name="name" label="Tên phòng" placeholder={kind === "DRAW" ? "Bốc thăm quà Noel, Tất niên phòng KD…" : "Phòng Kỹ thuật, Hội trà sữa tầng 3…"} autoFocus={!room} />
          <Field
            type="text"
            name="joinCode"
            label="Mã phòng"
            placeholder="VD: KYTHUAT, TANG3"
            autoComplete="off"
            description={<CodeStatus code={code} pending={code !== debounced || check.isFetching} result={result} />}
            leftSection={<IconKey size={18} />}
            transform={normalizeJoinCode}
          />
          {member && !room && fee > 0 && (
            <Alert color="brand" radius="lg" title={`Phí mở phòng ${formatVnd(fee)}, ${feeVsTea(fee)}`}>
              Trả một lần cho cả phòng, coi như mời người làm app {teaCups(fee)} để có thêm động lực làm trò mới. Tạo xong quét mã QR để trả, admin nhận được là
              phòng mở.
              {kind === "DRAW" && " Trong lúc chờ vẫn soạn bộ bài được."}
            </Alert>
          )}
          <Button type="submit" loading={create.isPending || createMine.isPending || update.isPending} disabled={result?.available === false}>
            {room ? "Lưu" : member && fee > 0 ? `Tạo phòng · ${formatVnd(fee)}` : "Tạo phòng"}
          </Button>
        </Stack>
      </form>
    </FormProvider>
  );
}

/** Dòng nhỏ dưới ô mã phòng: luật đặt mã → đang kiểm → dùng được / đã có phòng dùng */
function CodeStatus({
  code,
  pending,
  result,
}: {
  code: string;
  pending: boolean;
  result?: { available: boolean; roomName: string | null };
}) {
  if (code.length > JOIN_CODE_MAX) {
    return (
      <Group gap={6} c="red.7" component="span" wrap="nowrap">
        <IconAlertTriangle size={14} style={{ flex: "none" }} />
        <Text span size="xs" fw={600}>
          Mã dài quá — tối đa {JOIN_CODE_MAX} ký tự (đang {code.length})
        </Text>
      </Group>
    );
  }
  if (!isJoinCodeShape(code)) {
    return `Tự đặt ${JOIN_CODE_MIN}–${JOIN_CODE_MAX} ký tự chữ / số (không dấu). Người mới nhập mã này lúc đăng ký là vào thẳng phòng.`;
  }
  if (pending || !result) {
    return (
      <Group gap={6} component="span">
        <Loader size={12} />
        <span>Đang kiểm tra mã…</span>
      </Group>
    );
  }
  if (!result.available) {
    return (
      <Group gap={6} c="red.7" component="span" wrap="nowrap">
        <IconAlertTriangle size={14} style={{ flex: "none" }} />
        <Text span size="xs" fw={600}>
          Mã đã có {result.roomName} dùng — nhập mã khác
        </Text>
      </Group>
    );
  }
  return (
    <Group gap={6} c="teal.8" component="span">
      <IconCircleCheck size={14} />
      <Text span size="xs" fw={600}>
        Mã dùng được
      </Text>
    </Group>
  );
}
