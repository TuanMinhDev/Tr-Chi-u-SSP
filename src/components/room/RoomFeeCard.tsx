"use client";

import { Alert, Button, Card, Group, Image, Stack, Text } from "@mantine/core";
import { IconClockHour4 } from "@tabler/icons-react";
import { useClaimRoomFee, useRoomFee } from "@/client/rooms/roomFee.api";
import type { RoomKind } from "@/lib/draw";
import { formatVnd } from "@/lib/money";
import { teaCups } from "@/lib/teaFee";

/**
 * Phòng thành viên tự tạo đang chờ duyệt: người tạo quét mã "mời người làm app một ly trà sữa" (phí mở phòng)
 * rồi bấm "Tôi đã chuyển", admin xác nhận đã nhận thì phòng mở. Người khác chỉ thấy dòng "đang chờ mở".
 */
export function RoomFeeCard({ roomId, isOwner, kind }: { roomId: number; isOwner: boolean; kind: RoomKind }) {
  const fee = useRoomFee(roomId, isOwner);
  const claim = useClaimRoomFee();

  if (!isOwner || !fee.data) {
    return (
      <Alert color="yellow" radius="lg" icon={<IconClockHour4 size={18} />} title="Phòng đang chờ mở">
        Chủ phòng trả phí mở phòng xong, admin xác nhận là phòng mở cho mọi người vào.
        {kind === "DRAW" && " Trong lúc chờ, chủ phòng soạn bộ bài trước được."}
      </Alert>
    );
  }
  const f = fee.data;
  return (
    <Card style={{ borderColor: "var(--mantine-color-brand-2)" }} bg="brand.0">
      <Stack gap="sm">
        <div>
          <Text fw={800}>Mời người làm app {teaCups(f.amount)} nhé</Text>
          <Text size="sm" c="dimmed">
            {formatVnd(f.amount)}, trả một lần cho cả phòng — tiền này giúp app chạy ổn định và có thêm trò mới. Quét mã rồi bấm “Tôi đã chuyển” là xong.
          </Text>
        </div>
        {f.qrUrl && f.recipient ? (
          <Group wrap="nowrap" align="center">
            <Image src={f.qrUrl} alt={`Mã VietQR chuyển ${formatVnd(f.amount)} vào ${f.recipient.shortName} ${f.recipient.accountNo}`} w={128} h={128} radius="md" fit="contain" bg="white" />
            <Stack gap={2} style={{ minWidth: 0 }}>
              <Text size="sm" fw={700}>
                {f.recipient.shortName} · {f.recipient.accountNo}
              </Text>
              {f.recipient.accountName && <Text size="sm">{f.recipient.accountName}</Text>}
              <Text size="xs" c="dimmed">
                Nội dung: {f.note}
              </Text>
            </Stack>
          </Group>
        ) : (
          <Text size="sm" c="orange.8">
            Admin chưa khai báo tài khoản nhận phí — nhắn admin trước khi chuyển nhé.
          </Text>
        )}
        {f.claimed ? (
          <Text size="sm" fw={600} c="teal.8">
            Cảm ơn bạn đã mời trà sữa! Admin kiểm tra xong là phòng mở, app sẽ báo cho bạn.
          </Text>
        ) : (
          <Button loading={claim.isPending} onClick={() => claim.mutate(roomId)}>
            Tôi đã chuyển
          </Button>
        )}
      </Stack>
    </Card>
  );
}
